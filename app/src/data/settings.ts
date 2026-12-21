import { eq } from 'drizzle-orm';
import * as Notifications from 'expo-notifications';

import type { Db } from '@/db/client';
import { contraception, dayLogs, daySymptoms, periods, pillDoses, pillPacks, profile, symptoms } from '@/db/schema';
import { cancelReminder, scheduleDailyReminder } from '@/notifications';

export async function setAppLock(db: Db, on: boolean): Promise<void> {
  await db.update(profile).set({ appLock: on }).where(eq(profile.id, 1));
}

/**
 * Turns the daily reminder on at a time, or off. Cancels the old one first.
 * Returns false if it was turned on but notifications are refused, in which case no reminder is set.
 */
export async function setReminder(db: Db, time: { hour: number; minute: number } | null, previousId: string | null): Promise<boolean> {
  await cancelReminder(previousId);
  if (!time) {
    await db.update(profile).set({ reminderTime: null, reminderNotificationId: null }).where(eq(profile.id, 1));
    return true;
  }
  const id = await scheduleDailyReminder(time.hour, time.minute);
  await db
    .update(profile)
    .set({
      reminderTime: id ? `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}` : null,
      reminderNotificationId: id,
    })
    .where(eq(profile.id, 1));
  return id !== null;
}

/** Removes everything Jasmine stores, and every scheduled reminder. The app returns to first-run setup. */
export async function deleteEverything(db: Db): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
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
