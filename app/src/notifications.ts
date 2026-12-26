import { requireOptionalNativeModule } from 'expo';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Platform } from 'react-native';

export type ReminderSound = 'beep' | 'phone';

/**
 * The watch beep and the Done button ship in the same native build as the task manager. Without it (an older
 * development build) the reminder stays plain. An Android channel keeps the sound it was created with, so the
 * beep channel must never be created by a build that lacks the sound file.
 */
export const canRing = Platform.OS !== 'web' && requireOptionalNativeModule('ExpoTaskManager') !== null;

export const DONE = 'done';
const PILL_CATEGORY = 'pill_due';
const BEEP_FILE = 'watch_beep.wav';
const CHANNELS: Record<ReminderSound, string> = { beep: 'reminder_beep', phone: 'reminders' };

// Without this, a reminder that arrives while Jasmine is open is silent and hidden.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Asks for permission. Called only when the person turns a reminder on or tries its sound. */
export async function askToNotify(): Promise<boolean> {
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function mayNotify(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Whether Android lets the reminder ring at the exact minute. Otherwise it can be held back to save battery. */
export async function ringsOnTime(): Promise<boolean> {
  if (Platform.OS !== 'android' || !canRing) return true;
  return (await Notifications.getExactAlarmPermissionsAsync()).granted;
}

/** Opens Android's "Alarms & reminders" setting and resolves when the person comes back. */
export async function askToRingOnTime(): Promise<boolean> {
  return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
}

async function prepareChannel(sound: ReminderSound): Promise<string> {
  const id = CHANNELS[sound];
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(id, {
      name: sound === 'beep' ? 'Reminder (watch beep)' : 'Reminder',
      importance: sound === 'beep' ? AndroidImportance.HIGH : AndroidImportance.DEFAULT,
      lockscreenVisibility: AndroidNotificationVisibility.SECRET,
      ...(sound === 'beep' ? { sound: BEEP_FILE } : null),
    });
  }
  return id;
}

const soundFor = (sound: ReminderSound) => (sound === 'beep' ? BEEP_FILE : 'default');

/**
 * Schedules one repeating daily local reminder. Nothing is sent over the network.
 * The text is neutral and the lock screen hides it (DESIGN.md, PRODUCT.md "Ethical stance").
 * `key` describes the settings it was made with, so a later start can tell whether it is still right.
 */
export async function scheduleDailyReminder(r: { hour: number; minute: number; sound: ReminderSound; pill: boolean; key: string }): Promise<string> {
  const sound = canRing ? r.sound : 'phone';
  const channelId = await prepareChannel(sound);
  const button = r.pill && canRing;
  if (button) {
    await Notifications.setNotificationCategoryAsync(PILL_CATEGORY, [
      // iOS does not deliver the tap to a closed app unless the button opens it. Android runs reminder-task.ts instead.
      { identifier: DONE, buttonTitle: 'Done', options: { opensAppToForeground: Platform.OS === 'ios' } },
    ]);
  }
  return Notifications.scheduleNotificationAsync({
    content: { title: 'Reminder', sound: soundFor(sound), data: { key: r.key }, ...(button ? { categoryIdentifier: PILL_CATEGORY } : null) },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute, channelId },
  });
}

/** Schedules one reminder for a single moment, with the phone's own sound: the same neutral text, and no button. */
export async function scheduleOnce(r: { at: Date; key: string }): Promise<string> {
  const channelId = await prepareChannel('phone');
  return Notifications.scheduleNotificationAsync({
    content: { title: 'Reminder', sound: soundFor('phone'), data: { key: r.key } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId },
  });
}

/** Shows the reminder once, now, so the person can hear it. */
export async function tryReminder(sound: ReminderSound): Promise<boolean> {
  if (!(await askToNotify())) return false;
  const channelId = await prepareChannel(sound);
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Reminder', sound: soundFor(sound) },
    trigger: Platform.OS === 'android' ? { channelId } : null,
  });
  return true;
}

export async function cancelReminder(id: string | null | undefined): Promise<void> {
  if (id) await Notifications.cancelScheduledNotificationAsync(id);
}

/** The key of a scheduled reminder, or null if the phone no longer has it. */
export async function scheduledKey(id: string | null): Promise<unknown> {
  if (!id) return null;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.find((n) => n.identifier === id)?.content.data?.key ?? null;
}
