import { eq } from 'drizzle-orm';
import * as Notifications from 'expo-notifications';

import type { Db } from '@/db/client';
import { contraception, dayLogs, daySymptoms, periods, pillDoses, pillPacks, profile, symptoms } from '@/db/schema';
import type { Country } from '@/domain/pills';
import { setFlower } from '@/flower';
import { ringOff } from '@/ring';

export async function setAppLock(db: Db, on: boolean): Promise<void> {
  await db.update(profile).set({ appLock: on }).where(eq(profile.id, 1));
}

export async function setCountry(db: Db, country: Country): Promise<void> {
  await db.update(profile).set({ country }).where(eq(profile.id, 1));
}

export async function setPeriodLook(db: Db, periodLook: 'drop' | 'rose'): Promise<void> {
  await db.update(profile).set({ periodLook }).where(eq(profile.id, 1));
}

/** Removes everything Jasmine stores, and every scheduled reminder. The app returns to first-run setup. */
export async function deleteEverything(db: Db): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  ringOff();
  setFlower('pink');
  await db.transaction(async (tx) => {
    await tx.delete(pillDoses);
    await tx.delete(pillPacks);
    await tx.delete(contraception);
    await tx.delete(daySymptoms);
    await tx.delete(dayLogs);
    await tx.delete(symptoms);
    await tx.delete(periods);
    await tx.delete(profile);
  });
  // Deleted rows linger in the file's free pages. Rewrite the file so they are really gone.
  await db.$client.execAsync('PRAGMA wal_checkpoint(TRUNCATE)');
  await db.$client.execAsync('VACUUM');
}
