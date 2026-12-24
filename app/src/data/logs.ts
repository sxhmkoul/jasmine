import { and, eq, gt, gte, inArray, lte, sql } from 'drizzle-orm';

import type { Db } from '@/db/client';
import { getDoses } from '@/data/pill';
import { dayLogs, daySymptoms, periods, symptoms } from '@/db/schema';
import { forgetGapAfter } from '@/data/profile';
import { periodActionForFlow, periodActionForUnflow, type Flow } from '@/domain/cycle';
import { addDays } from '@/domain/dates';

export type Symptom = typeof symptoms.$inferSelect;

const BUILT_IN = [
  { name: 'Steady', category: 'mood' },
  { name: 'Calm', category: 'mood' },
  { name: 'Tired', category: 'mood' },
  { name: 'Low', category: 'mood' },
  { name: 'Irritable', category: 'mood' },
  { name: 'Energised', category: 'mood' },
  { name: 'Cramps', category: 'body' },
  { name: 'Headache', category: 'body' },
  { name: 'Bloating', category: 'body' },
  { name: 'Acne', category: 'body' },
  { name: 'Chest tenderness', category: 'body' },
] as const;

/** Symptoms she can pick, with the built-in list added once. Hidden ones are left out. */
export async function getSymptoms(db: Db): Promise<Symptom[]> {
  await db
    .insert(symptoms)
    .values(BUILT_IN.map((s) => ({ ...s, builtIn: true })))
    .onConflictDoNothing();
  return db.select().from(symptoms).where(eq(symptoms.hidden, false)).orderBy(symptoms.id);
}

export type DayLog = { flow: Flow | null; note: string; symptomIds: number[] };

export async function getDayLog(db: Db, date: string): Promise<DayLog> {
  const [row] = await db.select().from(dayLogs).where(eq(dayLogs.date, date)).limit(1);
  const picked = await db.select({ id: daySymptoms.symptomId }).from(daySymptoms).where(eq(daySymptoms.date, date));
  return { flow: row?.flow ?? null, note: row?.note ?? '', symptomIds: picked.map((x) => x.id) };
}

export type DaySummary = { flow: Flow | null; moods: string[]; symptoms: string[]; note: string };

/** What Today shows on its "Log today" cards. */
export async function getDaySummary(db: Db, date: string): Promise<DaySummary> {
  const log = await getDayLog(db, date);
  const names = await db
    .select({ name: symptoms.name, category: symptoms.category })
    .from(daySymptoms)
    .innerJoin(symptoms, eq(daySymptoms.symptomId, symptoms.id))
    .where(eq(daySymptoms.date, date))
    .orderBy(symptoms.id);
  return {
    flow: log.flow,
    moods: names.filter((n) => n.category === 'mood').map((n) => n.name),
    symptoms: names.filter((n) => n.category !== 'mood').map((n) => n.name),
    note: log.note,
  };
}

/**
 * Saves a day in one transaction. A day with nothing in it is removed.
 * Flow also keeps the list of periods in step: see periodActionForFlow.
 */
export async function saveDayLog(db: Db, date: string, log: DayLog): Promise<void> {
  const note = log.note.trim();
  const empty = log.flow === null && note === '' && log.symptomIds.length === 0;
  await db.transaction(async (tx) => {
    await tx.delete(daySymptoms).where(eq(daySymptoms.date, date));
    if (empty) {
      await tx.delete(dayLogs).where(eq(dayLogs.date, date));
    } else {
      const values = { date, flow: log.flow, note: note === '' ? null : note, updatedAt: new Date() };
      await tx.insert(dayLogs).values(values).onConflictDoUpdate({ target: dayLogs.date, set: values });
      if (log.symptomIds.length) {
        await tx.insert(daySymptoms).values(log.symptomIds.map((symptomId) => ({ date, symptomId })));
      }
    }

    // A period made from flow on this day is undone when the flow is taken back.
    const [here] = await tx.select().from(periods).where(eq(periods.startDate, date)).limit(1);
    const later = await tx
      .select({ date: dayLogs.date })
      .from(dayLogs)
      .where(and(gt(dayLogs.date, date), lte(dayLogs.date, addDays(date, 10)), inArray(dayLogs.flow, ['light', 'medium', 'heavy'])));
    const undo = periodActionForUnflow(here ?? null, date, log.flow, later.map((x) => x.date));
    if (undo?.type === 'remove') {
      await tx.delete(periods).where(eq(periods.startDate, date));
      await forgetGapAfter(tx, date);
    } else if (undo?.type === 'move') {
      const [taken] = await tx.select().from(periods).where(eq(periods.startDate, undo.to)).limit(1);
      if (taken) {
        await tx.delete(periods).where(eq(periods.startDate, date));
        await forgetGapAfter(tx, date);
      }
      else await tx.update(periods).set({ startDate: undo.to, lengthDays: undo.lengthDays }).where(eq(periods.startDate, date));
    }
    if (empty) return;

    const all = await tx.select().from(periods).orderBy(periods.startDate);
    const action = periodActionForFlow(all, date, log.flow);
    if (action?.type === 'start') {
      await tx.insert(periods).values({ startDate: date, lengthDays: null, source: 'flow' }).onConflictDoNothing();
      await forgetGapAfter(tx, date);
    } else if (action?.type === 'extend') {
      await tx.update(periods).set({ lengthDays: action.lengthDays }).where(eq(periods.startDate, action.startDate));
    } else if (action?.type === 'earlier') {
      await tx.update(periods).set({ startDate: date, lengthDays: action.lengthDays }).where(eq(periods.startDate, action.from));
    }
  });
}

/** Adds her own symptom, or brings back a hidden one with the same name. Returns its id, or null if the name is empty. */
export async function addCustomSymptom(db: Db, rawName: string): Promise<number | null> {
  const name = rawName.trim().slice(0, 30);
  if (!name) return null;
  const [existing] = await db.select().from(symptoms).where(sql`lower(${symptoms.name}) = ${name.toLowerCase()}`).limit(1);
  if (existing) {
    if (existing.hidden) await db.update(symptoms).set({ hidden: false }).where(eq(symptoms.id, existing.id));
    return existing.id;
  }
  const [row] = await db.insert(symptoms).values({ name, category: 'other', builtIn: false }).returning({ id: symptoms.id });
  return row.id;
}


/** Every symptom and mood logged since a date, one row per day it was logged. */
export async function getSymptomDays(db: Db, from: string): Promise<{ name: string; date: string }[]> {
  return db
    .select({ name: symptoms.name, date: daySymptoms.date })
    .from(daySymptoms)
    .innerJoin(symptoms, eq(daySymptoms.symptomId, symptoms.id))
    .where(gte(daySymptoms.date, from));
}

/** Doses and bleeding-flow days between two dates, for the calendar. */
export async function getCalendarData(db: Db, from: string, to: string) {
  const doses = await getDoses(db, from, to);
  const bleeding = await db
    .select({ date: dayLogs.date })
    .from(dayLogs)
    .where(and(gte(dayLogs.date, from), lte(dayLogs.date, to), inArray(dayLogs.flow, ['light', 'medium', 'heavy'])));
  return {
    doses: new Map(doses.map((d) => [d.date, d.status] as const)),
    bleedingDays: new Set(bleeding.map((b) => b.date)),
  };
}
