import { asc, desc, eq, gt } from 'drizzle-orm';

import type { Db } from '@/db/client';
import { openPill, type NewPill } from '@/data/pill';
import { periods, profile } from '@/db/schema';
import type { GapAnswer } from '@/domain/cycle';
import type { Country } from '@/domain/pills';

export type Profile = typeof profile.$inferSelect;

export async function getProfile(db: Db): Promise<Profile | null> {
  const rows = await db.select().from(profile).where(eq(profile.id, 1)).limit(1);
  return rows[0] ?? null;
}

export type OnboardingAnswers = {
  trackPeriods: boolean;
  trackMethod: boolean;
  tryingToConceive: boolean;
  cycleLength: number | null;
  periodLength: number | null;
  irregular: boolean;
  lastPeriodStart: string | null;
  pill: NewPill | null;
  country: Country | null;
  reminderTime: string | null;
};

/** Saves everything onboarding collected in one transaction, so a half-finished setup leaves nothing behind. */
export async function saveOnboarding(db: Db, a: OnboardingAnswers): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(profile);
    await tx.insert(profile).values({
      id: 1,
      trackPeriods: a.trackPeriods,
      trackMethod: a.trackMethod,
      tryingToConceive: a.tryingToConceive,
      cycleLength: a.cycleLength,
      periodLength: a.periodLength,
      irregular: a.irregular,
      country: a.country,
      reminderTime: a.reminderTime,
      onboardedAt: new Date(),
    });
    if (a.lastPeriodStart) {
      await tx
        .insert(periods)
        .values({ startDate: a.lastPeriodStart, lengthDays: a.periodLength, source: 'onboarding' })
        .onConflictDoNothing();
    }
    if (a.pill) await openPill(tx, { ...a.pill, reminderTime: a.reminderTime });
  });
}

export async function getLatestPeriod(db: Db) {
  const rows = await db.select().from(periods).orderBy(desc(periods.startDate)).limit(1);
  return rows[0] ?? null;
}

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** When a period is added or removed, the next one's gap changes, so what was said about the old gap no longer applies. */
export async function forgetGapAfter(tx: Db | Tx, date: string): Promise<void> {
  const [next] = await tx.select({ startDate: periods.startDate }).from(periods).where(gt(periods.startDate, date)).orderBy(asc(periods.startDate)).limit(1);
  if (next) await tx.update(periods).set({ gapAnswer: null }).where(eq(periods.startDate, next.startDate));
}

export async function startPeriod(db: Db, date: string, lengthDays: number | null): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.insert(periods).values({ startDate: date, lengthDays, source: 'logged' }).onConflictDoNothing();
    await forgetGapAfter(tx, date);
  });
}

export async function undoPeriod(db: Db, date: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(periods).where(eq(periods.startDate, date));
    await forgetGapAfter(tx, date);
  });
}

/** Saves (or clears, with null) the answer about the gap before the period starting on `date`. */
export async function setGapAnswer(db: Db, date: string, answer: GapAnswer | null): Promise<void> {
  await db.update(periods).set({ gapAnswer: answer }).where(eq(periods.startDate, date));
}

/** Every period, oldest first. */
export async function getPeriods(db: Db) {
  return db.select().from(periods).orderBy(periods.startDate);
}
