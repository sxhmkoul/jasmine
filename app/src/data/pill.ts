import { and, asc, desc, eq, gte, inArray, isNull, lt, lte, max, ne } from 'drizzle-orm';

import type { Db } from '@/db/client';
import { contraception, pillDoses, pillPacks, profile } from '@/db/schema';
import { pillDay, type PillSchedule } from '@/domain/pill';
import { packsLeft } from '@/domain/stock';

export type ActivePill = {
  id: number;
  brand: string | null;
  schedule: PillSchedule;
  /** Unopened packs left, or null when they are not counted. */
  left: number | null;
};

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

const listeners = new Set<() => void>();

/** Calls back when a pill is marked or unmarked, because that can change when the reminder should ring. */
export function onDoseChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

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
  const packs = await db
    .select({ id: pillPacks.id, startDate: pillPacks.startDate })
    .from(pillPacks)
    .where(eq(pillPacks.contraceptionId, row.id))
    .orderBy(asc(pillPacks.startDate));
  const counted = row.stockPackId ?? 0;
  return {
    id: row.id,
    brand: row.brand,
    schedule: { packs: packs.length ? packs.map((x) => x.startDate) : [row.startDate], activeDays: row.activeDays, breakDays: row.inactiveDays ?? 0 },
    left: row.stockCount === null ? null : packsLeft(row.stockCount, packs.filter((x) => x.id > counted).length),
  };
}

export type Dose = { date: string; status: 'taken' | 'skipped'; takenAt: Date | null; slot: number | null };

export async function getDoses(db: Db, from: string, to: string): Promise<Dose[]> {
  return db
    .select({ date: pillDoses.date, status: pillDoses.status, takenAt: pillDoses.takenAt, slot: pillDoses.slot })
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

/** The last day before `date` with a pill marked as taken in this regime, or null if there is none. */
export async function getLastTaken(db: Db, pill: ActivePill, date: string): Promise<string | null> {
  const [row] = await db
    .select({ date: max(pillDoses.date) })
    .from(pillDoses)
    .innerJoin(pillPacks, eq(pillDoses.packId, pillPacks.id))
    .where(and(eq(pillPacks.contraceptionId, pill.id), eq(pillDoses.status, 'taken'), lt(pillDoses.date, date)));
  return row?.date ?? null;
}

async function packOn(db: Db | Tx, pillId: number, date: string): Promise<number> {
  const [row] = await db
    .select({ id: pillPacks.id })
    .from(pillPacks)
    .where(and(eq(pillPacks.contraceptionId, pillId), lte(pillPacks.startDate, date)))
    .orderBy(desc(pillPacks.startDate))
    .limit(1);
  if (!row) throw new Error('Cannot record a pill before the first pack starts.');
  return row.id;
}

async function writeDose(db: Db | Tx, pillId: number, date: string, status: 'taken' | 'skipped', at: Date | null, slot: number | null): Promise<void> {
  const packId = await packOn(db, pillId, date);
  const set = { packId, status, takenAt: status === 'taken' ? at : null, slot: status === 'taken' ? slot : null };
  await db.insert(pillDoses).values({ date, ...set }).onConflictDoUpdate({ target: pillDoses.date, set, setWhere: ne(pillDoses.status, status) });
}

/**
 * Records a day as taken or skipped, replacing the other answer if the day already has one.
 * Repeating the same answer changes nothing, so a second tap keeps the first time.
 */
export async function markDose(db: Db, pill: ActivePill, date: string, status: 'taken' | 'skipped', at: Date | null, slot: number | null = null): Promise<void> {
  await writeDose(db, pill.id, date, status, at, slot);
  listeners.forEach((fn) => fn());
}

/** Changes the time a pill was taken, or clears it. */
export async function setDoseTime(db: Db, date: string, at: Date | null): Promise<void> {
  await db.update(pillDoses).set({ takenAt: at }).where(and(eq(pillDoses.date, date), eq(pillDoses.status, 'taken')));
}

/** Moves a pill already marked as taken to another pocket of the pack. */
export async function setPocket(db: Db, date: string, slot: number): Promise<void> {
  await db.update(pillDoses).set({ slot }).where(eq(pillDoses.date, date));
}

export async function undoDose(db: Db, date: string): Promise<void> {
  await db.delete(pillDoses).where(eq(pillDoses.date, date));
  listeners.forEach((fn) => fn());
}

/** Puts every pill of the regime in the pack that was in use that day. A pill that changes pack loses its pocket. */
async function regroup(tx: Tx, pillId: number): Promise<void> {
  const packs = await tx.select().from(pillPacks).where(eq(pillPacks.contraceptionId, pillId)).orderBy(asc(pillPacks.startDate));
  for (const [i, pack] of packs.entries()) {
    const next = packs[i + 1];
    const others = packs.filter((x) => x.id !== pack.id).map((x) => x.id);
    if (!others.length) return;
    await tx
      .update(pillDoses)
      .set({ packId: pack.id, slot: null })
      .where(and(inArray(pillDoses.packId, others), gte(pillDoses.date, pack.startDate), next ? lt(pillDoses.date, next.startDate) : undefined));
  }
}

async function addPack(tx: Tx, pillId: number, date: string): Promise<void> {
  const [same] = await tx.select({ id: pillPacks.id }).from(pillPacks).where(and(eq(pillPacks.contraceptionId, pillId), eq(pillPacks.startDate, date))).limit(1);
  if (same) return;
  await tx.insert(pillPacks).values({ contraceptionId: pillId, startDate: date });
  await regroup(tx, pillId);
}

/**
 * Starts a new pack on the day its first pill is taken. Give `taken` to record that first pill too,
 * with the time if it is known.
 */
export async function startPack(db: Db, pill: ActivePill, date: string, taken?: { at: Date | null }): Promise<void> {
  await db.transaction(async (tx) => {
    await addPack(tx, pill.id, date);
    if (taken) await writeDose(tx, pill.id, date, 'taken', taken.at, null);
  });
}

/** Corrects the day the newest pack was started. Refuses, and changes nothing, if a pill would fall before the first pack. */
export async function movePack(db: Db, pill: ActivePill, to: string): Promise<'ok' | 'doses-before'> {
  const { packs } = pill.schedule;
  const from = packs[packs.length - 1];
  const first = packs.length === 1;
  const firstDose = await getFirstDose(db, pill);
  if (first && firstDose !== null && firstDose < to) return 'doses-before';
  await db.transaction(async (tx) => {
    await tx.update(pillPacks).set({ startDate: to }).where(and(eq(pillPacks.contraceptionId, pill.id), eq(pillPacks.startDate, from)));
    if (first) await tx.update(contraception).set({ startDate: to }).where(eq(contraception.id, pill.id));
    await regroup(tx, pill.id);
  });
  return 'ok';
}

/** Takes back the newest pack, for one that was not started after all. Pills on days the pack before it does not cover go with it. */
export async function removePack(db: Db, pill: ActivePill): Promise<void> {
  const { packs } = pill.schedule;
  if (packs.length < 2) return;
  const gone = packs[packs.length - 1];
  const before: PillSchedule = { ...pill.schedule, packs: packs.slice(0, -1) };
  await db.transaction(async (tx) => {
    const packId = await packOn(tx, pill.id, gone);
    const keepIn = await packOn(tx, pill.id, before.packs[before.packs.length - 1]);
    const doses = await tx.select({ date: pillDoses.date }).from(pillDoses).where(eq(pillDoses.packId, packId));
    const kept = doses.map((x) => x.date).filter((d) => pillDay(before, d).kind === 'active');
    if (kept.length) await tx.update(pillDoses).set({ packId: keepIn, slot: null }).where(inArray(pillDoses.date, kept));
    await tx.delete(pillDoses).where(eq(pillDoses.packId, packId));
    await tx.delete(pillPacks).where(eq(pillPacks.id, packId));
  });
}

/** Changes which pill it is and how many active and break days its pack has. Packs and logged pills stay on their dates. */
export async function setPillKind(db: Db, pill: ActivePill, k: { brand: string | null; activeDays: number; breakDays: number }): Promise<void> {
  await db.update(contraception).set({ brand: k.brand, activeDays: k.activeDays, inactiveDays: k.breakDays }).where(eq(contraception.id, pill.id));
}

/** Saves how many unopened packs there are now, or stops counting with null. */
export async function setStock(db: Db, pill: ActivePill, count: number | null): Promise<void> {
  const [newest] = await db.select({ id: max(pillPacks.id) }).from(pillPacks).where(eq(pillPacks.contraceptionId, pill.id));
  await db.update(contraception).set({ stockCount: count, stockPackId: count === null ? null : (newest?.id ?? 0) }).where(eq(contraception.id, pill.id));
}

export type NewPill = { brand: string | null; activeDays: number; breakDays: number; startDate: string };

/**
 * Opens a pill regime with its first pack, closing any regime still open (one at a time, so history stays intact).
 * Runs inside the caller's transaction.
 */
export async function openPill(tx: Tx, p: NewPill & { reminderTime: string | null }): Promise<void> {
  await tx.update(contraception).set({ endDate: p.startDate }).where(and(eq(contraception.method, 'pill'), isNull(contraception.endDate)));
  const inserted = await tx
    .insert(contraception)
    .values({ method: 'pill', brand: p.brand, activeDays: p.activeDays, inactiveDays: p.breakDays, reminderTime: p.reminderTime, startDate: p.startDate })
    .returning({ id: contraception.id });
  const pack = await tx.insert(pillPacks).values({ contraceptionId: inserted[0].id, startDate: p.startDate }).returning({ id: pillPacks.id });
  // Pills already marked on days this regime covers belong to it, for example when the pill was stopped by mistake.
  await tx.update(pillDoses).set({ packId: pack[0].id, slot: null }).where(gte(pillDoses.date, p.startDate));
}

/** Starts tracking the pill from Settings. */
export async function startPill(db: Db, p: NewPill): Promise<void> {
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
