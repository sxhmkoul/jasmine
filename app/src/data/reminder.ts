import { eq } from 'drizzle-orm';
import * as Notifications from 'expo-notifications';

import { getActivePill, markDose } from '@/data/pill';
import { getProfile } from '@/data/profile';
import { openDb, type Db } from '@/db/client';
import { profile } from '@/db/schema';
import { toYmd } from '@/domain/dates';
import { isPillDay } from '@/domain/pill';
import { askToNotify, cancelReminder, canRing, DONE, mayNotify, ringsOnTime, scheduleDailyReminder, scheduledKey, type ReminderSound } from '@/notifications';

async function sync(db: Db): Promise<void> {
  const row = await getProfile(db);
  if (!row?.reminderTime || !(await mayNotify())) return;
  const pill = (await getActivePill(db)) !== null;
  const key = [row.reminderTime, row.reminderSound, pill, canRing, await ringsOnTime()].join(' ');
  if ((await scheduledKey(row.reminderNotificationId)) === key) return;

  const [hour, minute] = row.reminderTime.split(':').map(Number);
  await cancelReminder(row.reminderNotificationId);
  const id = await scheduleDailyReminder({ hour, minute, sound: row.reminderSound, pill, key });
  await db.update(profile).set({ reminderNotificationId: id }).where(eq(profile.id, 1));
}

let queue: Promise<void> = Promise.resolve();

/**
 * Makes the phone's scheduled reminder match what is saved, and does nothing when it already does. Runs when the app
 * opens and after a change, one at a time, so two calls cannot leave two reminders behind. Never asks for permission.
 */
export function syncReminder(db: Db): Promise<void> {
  const next = queue.then(() => sync(db));
  queue = next.catch(() => {});
  return next;
}

/**
 * Turns the daily reminder on at a time, or off.
 * Returns false if it was turned on but notifications are refused, in which case no reminder is set.
 */
export async function setReminder(db: Db, time: { hour: number; minute: number } | null, sound: ReminderSound): Promise<boolean> {
  const allowed = time !== null && (await askToNotify());
  if (!time || !allowed) {
    await cancelReminder((await getProfile(db))?.reminderNotificationId);
    await db.update(profile).set({ reminderTime: null, reminderNotificationId: null }).where(eq(profile.id, 1));
    return time === null;
  }
  const reminderTime = `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`;
  await db.update(profile).set({ reminderTime, reminderSound: sound }).where(eq(profile.id, 1));
  await syncReminder(db);
  return true;
}

const listeners = new Set<() => void>();

/** Calls back when the Done button has marked a pill, so an open screen can reload. */
export function onReminderDone(fn: () => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/**
 * The reminder's Done button: marks the pill for the day the reminder rang, even if it is tapped after midnight.
 * On a break day it only clears the reminder. Safe to run twice for one tap, because a day holds one dose.
 */
export async function handleReminderResponse(response: Notifications.NotificationResponse): Promise<void> {
  if (response.actionIdentifier !== DONE) return;
  const db = await openDb();
  const date = toYmd(new Date(response.notification.date));
  const pill = await getActivePill(db);
  if (pill && isPillDay(pill.schedule, date)) await markDose(db, pill, date, 'taken', new Date());
  await Notifications.dismissNotificationAsync(response.notification.request.identifier);
  listeners.forEach((fn) => fn());
}
