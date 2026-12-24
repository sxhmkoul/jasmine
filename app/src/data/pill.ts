import { and, desc, eq, gte, isNull, lte, ne, notInArray } from 'drizzle-orm';

import type { Db } from '@/db/client';
import { contraception, pillDoses, pillPacks, profile } from '@/db/schema';
import { packStartFor, type PillSchedule } from '@/domain/pill';

export type ActivePill = { id: number; schedule: PillSchedule };

/** The current pill regime, or null when none is set up. */
export async function getActivePill(db: Db): Promise<ActivePill | null> {
  const rows = await db
    .select()
    .from(contraception)
    .where(and(eq(contraception.method, 'pill'), isNull(contraception.endDate)))
    .orderBy(desc(contraception.id))
    .limit(1);
  const row = rows[0];
  if (!row || row.activeDays == null) return null;
  return {
    id: row.id,
    schedule: { startDate: row.startDate, activeDays: row.activeDays, breakDays: row.inactiveDays ?? 0 },
  };
}

export type Dose = { date: string; status: 'taken' | 'skipped'; takenAt: Date | null };

export async function getDoses(db: Db, from: string, to: string): Promise<Dose[]> {
  return db
    .select({ date: pillDoses.date, status: pillDoses.status, takenAt: pillDoses.takenAt })
    .from(pillDoses)
    .where(and(gte(pillDoses.date, from), lte(pillDoses.date, to)));
}

/** The date of the first pill recorded in this regime, or null if none is. */
export async function getFirstDose(db: Db, pill: ActivePill): Promise<string | null> {
  const [row] = await db
    .select({ date: pillDoses.date })
    .from(pillDoses)
    .innerJoin(pillPacks, eq(pillDoses.packId, pillPacks.id))
    .where(eq(pillPacks.contraceptionId, pill.id))
    .orderBy(pillDoses.date)
    .limit(1);
  return row?.date ?? null;
}

async function ensurePack(db: Db, pill: ActivePill, date: string): Promise<number> {
  const start = packStartFor(pill.schedule, date);
  if (!start) throw new Error('Cannot record a dose before the pack starts.');
  const existing = await db
    .select({ id: pillPacks.id })
    .from(pillPacks)
    .where(and(eq(pillPacks.contraceptionId, pill.id), eq(pillPacks.startDate, start)))
    .limit(1);
  if (existing[0]) return existing[0].id;
  const inserted = await db
    .insert(pillPacks)
    .values({ contraceptionId: pill.id, startDate: start })
    .returning({ id: pillPacks.id });
  return inserted[0].id;
}

/**
 * Records a day as taken or skipped, replacing the other answer if the day already has one.
 * Repeating the same answer changes nothing, so a second tap keeps the first time.
 */
export async function markDose(db: Db, pill: ActivePill, date: string, status: 'taken' | 'skipped', at: Date | null): Promise<void> {
  const packId = await ensurePack(db, pill, date);
  const takenAt = status === 'taken' ? at : null;
  await db
    .insert(pillDoses)
    .values({ date, packId, status, takenAt })
    .onConflictDoUpdate({ target: pillDoses.date, set: { packId, status, takenAt }, setWhere: ne(pillDoses.status, status) });
}

export async function undoDose(db: Db, date: string): Promise<void> {
  await db.delete(pillDoses).where(eq(pillDoses.date, date));
}

/**
 * Changes the pill schedule (start date, active days, break days) and regroups logged doses into the packs of the new schedule.
 * Refuses, and changes nothing, if a logged dose would fall before the new start.
 */
export async function applySchedule(db: Db, pill: ActivePill, next: PillSchedule): Promise<'ok' | 'doses-before'> {
  return db.transaction(async (tx) => {
    const doses = await tx
      .select({ date: pillDoses.date })
      .from(pillDoses)
      .innerJoin(pillPacks, eq(pillDoses.packId, pillPacks.id))
      .where(eq(pillPacks.contraceptionId, pill.id));
    if (doses.some((x) => x.date < next.startDate)) return 'doses-before';

    await tx
      .update(contraception)
      .set({ startDate: next.startDate, activeDays: next.activeDays, inactiveDays: next.breakDays })
      .where(eq(contraception.id, pill.id));
    const used: number[] = [];
    for (const { date } of doses) {
      const start = packStartFor(next, date) ?? next.startDate;
      const found = await tx
        .select({ id: pillPacks.id })
        .from(pillPacks)
        .where(and(eq(pillPacks.contraceptionId, pill.id), eq(pillPacks.startDate, start)))
        .limit(1);
      const packId = found[0]
        ? found[0].id
        : (await tx.insert(pillPacks).values({ contraceptionId: pill.id, startDate: start }).returning({ id: pillPacks.id }))[0].id;
      await tx.update(pillDoses).set({ packId }).where(eq(pillDoses.date, date));
      used.push(packId);
    }
    // Packs left with no doses are recreated the next time a dose is logged.
    await tx
      .delete(pillPacks)
      .where(used.length ? and(eq(pillPacks.contraceptionId, pill.id), notInArray(pillPacks.id, used)) : eq(pillPacks.contraceptionId, pill.id));
    return 'ok';
  });
}

/** Moves the pack to a new start date, shifting every later pack with it. */
export function setPackStart(db: Db, pill: ActivePill, newStart: string) {
  return applySchedule(db, pill, { ...pill.schedule, startDate: newStart });
}

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/**
 * Opens a pill regime with its first pack, closing any regime still open (one at a time, so history stays intact).
 * Runs inside the caller's transaction.
 */
export async function openPill(tx: Tx, p: { startDate: string; activeDays: number; breakDays: number; reminderTime: string | null }): Promise<void> {
  await tx.update(contraception).set({ endDate: p.startDate }).where(and(eq(contraception.method, 'pill'), isNull(contraception.endDate)));
  const inserted = await tx
    .insert(contraception)
    .values({ method: 'pill', activeDays: p.activeDays, inactiveDays: p.breakDays, reminderTime: p.reminderTime, startDate: p.startDate })
    .returning({ id: contraception.id });
  await tx.insert(pillPacks).values({ contraceptionId: inserted[0].id, startDate: p.startDate });
}

/** Starts tracking the pill from Settings. */
export async function startPill(db: Db, p: { startDate: string; activeDays: number; breakDays: number }): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ reminderTime: profile.reminderTime }).from(profile).where(eq(profile.id, 1)).limit(1);
    await openPill(tx, { ...p, reminderTime: row?.reminderTime ?? null });
    await tx.update(profile).set({ trackMethod: true }).where(eq(profile.id, 1));
  });
}

/** Stops the pill today. Every logged pill and pack stays in the database. */
export async function stopPill(db: Db, pill: ActivePill, today: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(contraception).set({ endDate: today }).where(eq(contraception.id, pill.id));
    await tx.update(profile).set({ trackMethod: false }).where(eq(profile.id, 1));
  });
}

/** Every stretch on the pill, past and present. */
export async function getPillRanges(db: Db, today: string): Promise<{ from: string; to: string }[]> {
  const rows = await db.select({ from: contraception.startDate, to: contraception.endDate }).from(contraception).where(eq(contraception.method, 'pill'));
  return rows.map((r) => ({ from: r.from, to: r.to ?? today }));
}
