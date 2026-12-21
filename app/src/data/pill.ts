import { and, desc, eq, gte, isNull, lte, notInArray } from 'drizzle-orm';

import type { Db } from '@/db/client';
import { contraception, pillDoses, pillPacks } from '@/db/schema';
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

/** Marks a dose. The date is the primary key, so a second tap cannot record it twice. */
export async function markDose(db: Db, pill: ActivePill, date: string, status: 'taken' | 'skipped', at: Date | null): Promise<void> {
  const packId = await ensurePack(db, pill, date);
  await db
    .insert(pillDoses)
    .values({ date, packId, status, takenAt: status === 'taken' ? at : null })
    .onConflictDoNothing();
}

export async function undoDose(db: Db, date: string): Promise<void> {
  await db.delete(pillDoses).where(eq(pillDoses.date, date));
}

/**
 * Moves the pack to a new start date, shifting every later pack with it.
 * Logged doses keep their dates and are regrouped into the packs of the new schedule.
 * Refuses, and changes nothing, if a logged dose would fall before the new start.
 */
export async function setPackStart(db: Db, pill: ActivePill, newStart: string): Promise<'ok' | 'doses-before'> {
  return db.transaction(async (tx) => {
    const doses = await tx
      .select({ date: pillDoses.date })
      .from(pillDoses)
      .innerJoin(pillPacks, eq(pillDoses.packId, pillPacks.id))
      .where(eq(pillPacks.contraceptionId, pill.id));
    if (doses.some((x) => x.date < newStart)) return 'doses-before';

    await tx.update(contraception).set({ startDate: newStart }).where(eq(contraception.id, pill.id));
    const schedule = { ...pill.schedule, startDate: newStart };
    const used: number[] = [];
    for (const { date } of doses) {
      const start = packStartFor(schedule, date) ?? newStart;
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
