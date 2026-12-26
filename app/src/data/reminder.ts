import { eq } from 'drizzle-orm';
import * as Notifications from 'expo-notifications';

import { getActivePill, markDose, startPack, type ActivePill } from '@/data/pill';
import { getProfile, type Profile } from '@/data/profile';
import { openDb, type Db } from '@/db/client';
import { profile } from '@/db/schema';
import { parseYmd, toYmd } from '@/domain/dates';
import { pillDay } from '@/domain/pill';
import { lowFrom, needMoreBy } from '@/domain/stock';
import { askToNotify, cancelReminder, canRing, DONE, mayNotify, ringsOnTime, scheduleDailyReminder, scheduledKey, scheduleOnce, type ReminderSound } from '@/notifications';

/** The hour of the day packs are said to be running low: a pharmacy is open, and it is not the usual pill time. */
const STOCK_HOUR = 10;

/** One reminder a week before the day a pack is needed that is not in the drawer yet. Nothing when packs are not counted. */
async function syncStock(db: Db, row: Profile, pill: ActivePill | null): Promise<void> {
  const today = toYmd(new Date());
  const at = pill && pill.left !== null ? parseYmd(lowFrom(needMoreBy(pill.schedule, pill.left, today))) : null;
  at?.setHours(STOCK_HOUR);
  const wanted = at !== null && at > new Date();
  if (!wanted && row.stockNotificationId === null) return;
  const key = wanted ? `stock ${at.toISOString()}` : null;
  if (key !== null && (await scheduledKey(row.stockNotificationId)) === key) return;

  await cancelReminder(row.stockNotificationId);
  const id = key === null ? null : await scheduleOnce({ at: at!, key });
  await db.update(profile).set({ stockNotificationId: id }).where(eq(profile.id, 1));
}

async function sync(db: Db): Promise<void> {
  const row = await getProfile(db);
  if (!row || !(await mayNotify())) return;
  const active = await getActivePill(db);
  await syncStock(db, row, active);
  if (!row.reminderTime) return;
  const pill = active !== null;
  const key = [row.reminderTime, row.reminderSound, pill, canRing, await ringsOnTime()].join(' ');
  if ((await scheduledKey(row.reminderNotificationId)) === key) return;

  const [hour, minute] = row.reminderTime.split(':').map(Number);
  await cancelReminder(row.reminderNotificationId);
  const id = await scheduleDailyReminder({ hour, minute, sound: row.reminderSound, pill, key });
  await db.update(profile).set({ reminderNotificationId: id }).where(eq(profile.id, 1));
}

let queue: Promise<void> = Promise.resolve();

/**
 * Makes the phone's scheduled reminders match what is saved, and does nothing when they already do. Runs when the app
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
 * On a day a new pack is due, that pill is the first of the new pack. On a break day it only clears the reminder. Safe to run twice for one tap, because a day holds one dose.
 */
export async function handleReminderResponse(response: Notifications.NotificationResponse): Promise<void> {
  if (response.actionIdentifier !== DONE) return;
  const db = await openDb();
  const date = toYmd(new Date(response.notification.date));
  const pill = await getActivePill(db);
  const kind = pill && pillDay(pill.schedule, date).kind;
  if (pill && kind === 'active') await markDose(db, pill, date, 'taken', new Date());
  if (pill && kind === 'due') await startPack(db, pill, date, { at: new Date() });
  await Notifications.dismissNotificationAsync(response.notification.request.identifier);
  listeners.forEach((fn) => fn());
}
