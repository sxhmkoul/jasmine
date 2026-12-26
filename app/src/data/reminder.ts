import { eq } from 'drizzle-orm';
import * as Notifications from 'expo-notifications';

import { getActivePill, getDoses, markDose, startPack, undoDose, type ActivePill } from '@/data/pill';
import { getProfile, type Profile } from '@/data/profile';
import { openDb, type Db } from '@/db/client';
import { profile } from '@/db/schema';
import { addDays, parseYmd, toYmd } from '@/domain/dates';
import { pillDay } from '@/domain/pill';
import { lastRing, nextRing, ringWords } from '@/domain/reminder';
import { lowFrom, needMoreBy } from '@/domain/stock';
import { askToNotify, cancelReminder, canRing, DONE, mayNotify, ringsOnTime, scheduleDailyReminder, scheduledKey, scheduleOnce, type ReminderSound } from '@/notifications';
import { calmRing, canPopUp, forgetAnswer, ringAnswers, ringOff, setRing } from '@/ring';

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

/**
 * Marks the pill of a day as taken. On a day a new pack is due, that pill is the first of the new pack. On a break day, or
 * without a pill, there is nothing to mark. Safe to run twice for one tap, because a day holds one dose.
 */
async function take(db: Db, date: string, at: Date): Promise<void> {
  const pill = await getActivePill(db);
  const kind = pill && pillDay(pill.schedule, date).kind;
  if (pill && kind === 'active') await markDose(db, pill, date, 'taken', at);
  if (pill && kind === 'due') await startPack(db, pill, date, { at });
}

/** Saves what was answered in the pop-up. An answer is only forgotten by the phone once it is saved. */
async function readAnswers(db: Db): Promise<void> {
  const answers = ringAnswers();
  for (const a of answers) {
    if (a.action === 'done') await take(db, a.day, new Date(a.id));
    if (a.action === 'undo') await undoDose(db, a.day);
    if (a.action === 'skip') {
      const pill = await getActivePill(db);
      if (pill && pillDay(pill.schedule, a.day).kind === 'active') await markDose(db, pill, a.day, 'skipped', null);
    }
    forgetAnswer(a.id);
  }
  if (answers.length) listeners.forEach((fn) => fn());
}

/** The reminder that beeps until the phone is picked up. The phone rings it, and the app tells it which day is next. */
async function syncRing(db: Db, row: Profile, pill: ActivePill | null): Promise<void> {
  const [hour, minute] = row.reminderTime!.split(':').map(Number);
  const time = { hour, minute };
  const now = new Date();
  const last = lastRing(now, time);
  const doses = pill ? await getDoses(db, last, addDays(last, 60)) : [];
  const answered = new Set(doses.map((d) => d.date));
  const next = nextRing(pill?.schedule ?? null, answered, now, time);
  if (answered.has(last)) calmRing();
  setRing({ ...time, next: next.date, minutes: row.ringMinutes, words: ringWords(row.ringShowsPill, pill, next.day) });
}

async function sync(db: Db): Promise<void> {
  await readAnswers(db);
  const row = await getProfile(db);
  if (!row || !(await mayNotify())) return;
  const active = await getActivePill(db);
  await syncStock(db, row, active);
  if (!row.reminderTime) return ringOff();
  if (canPopUp && row.reminderSound === 'beep') {
    if (row.reminderNotificationId !== null) {
      await cancelReminder(row.reminderNotificationId);
      await db.update(profile).set({ reminderNotificationId: null }).where(eq(profile.id, 1));
    }
    return syncRing(db, row, active);
  }
  ringOff();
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
export async function setReminder(db: Db, time: { hour: number; minute: number } | null, r: { sound: ReminderSound; minutes: number; showsPill: boolean }): Promise<boolean> {
  const allowed = time !== null && (await askToNotify());
  if (!time || !allowed) {
    ringOff();
    await cancelReminder((await getProfile(db))?.reminderNotificationId);
    await db.update(profile).set({ reminderTime: null, reminderNotificationId: null }).where(eq(profile.id, 1));
    return time === null;
  }
  const reminderTime = `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`;
  await db.update(profile).set({ reminderTime, reminderSound: r.sound, ringMinutes: r.minutes, ringShowsPill: r.showsPill }).where(eq(profile.id, 1));
  await syncReminder(db);
  return true;
}

const listeners = new Set<() => void>();

/** Calls back when the reminder has been answered, so an open screen can reload. */
export function onReminderDone(fn: () => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** The Done button of the plain notification: marks the pill for the day it rang, even if it is tapped after midnight. */
export async function handleReminderResponse(response: Notifications.NotificationResponse): Promise<void> {
  if (response.actionIdentifier !== DONE) return;
  const db = await openDb();
  await take(db, toYmd(new Date(response.notification.date)), new Date());
  await Notifications.dismissNotificationAsync(response.notification.request.identifier);
  listeners.forEach((fn) => fn());
}
