import { and, desc, eq, isNull } from 'drizzle-orm';

import type { Db } from '@/db/client';
import { contraception, periods, pillPacks, profile } from '@/db/schema';
import type { PillSchedule } from '@/domain/pill';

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
  pill: PillSchedule | null;
  reminderTime: string | null;
  reminderNotificationId: string | null;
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
      reminderTime: a.reminderTime,
      reminderNotificationId: a.reminderNotificationId,
      onboardedAt: new Date(),
    });
    if (a.lastPeriodStart) {
      await tx
        .insert(periods)
        .values({ startDate: a.lastPeriodStart, lengthDays: a.periodLength, source: 'onboarding' })
        .onConflictDoNothing();
    }
    if (a.pill) {
      // One regime at a time: close any open one, then open the new one with its first pack.
      await tx.update(contraception).set({ endDate: a.pill.startDate }).where(and(eq(contraception.method, 'pill'), isNull(contraception.endDate)));
      const inserted = await tx
        .insert(contraception)
        .values({
          method: 'pill',
          activeDays: a.pill.activeDays,
          inactiveDays: a.pill.breakDays,
          reminderTime: a.reminderTime,
          startDate: a.pill.startDate,
        })
        .returning({ id: contraception.id });
      await tx.insert(pillPacks).values({ contraceptionId: inserted[0].id, startDate: a.pill.startDate });
    }
  });
}

/** Period starts, oldest first. */
export async function getPeriodStarts(db: Db): Promise<string[]> {
  const rows = await db.select({ startDate: periods.startDate }).from(periods).orderBy(periods.startDate);
  return rows.map((r) => r.startDate);
}

export async function getLatestPeriod(db: Db) {
  const rows = await db.select().from(periods).orderBy(desc(periods.startDate)).limit(1);
  return rows[0] ?? null;
}

export async function startPeriod(db: Db, date: string, lengthDays: number | null): Promise<void> {
  await db.insert(periods).values({ startDate: date, lengthDays, source: 'logged' }).onConflictDoNothing();
}

export async function undoPeriod(db: Db, date: string): Promise<void> {
  await db.delete(periods).where(eq(periods.startDate, date));
}

/** Every period, oldest first. */
export async function getPeriods(db: Db) {
  return db.select().from(periods).orderBy(periods.startDate);
}
