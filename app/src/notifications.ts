import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL = 'reminders';

/**
 * Schedules one repeating daily local reminder. Nothing is sent over the network.
 * The text is neutral and the lock screen hides it (DESIGN.md, PRODUCT.md "Ethical stance").
 * Asks for permission here and nowhere else; returns null if it is refused.
 */
export async function scheduleDailyReminder(hour: number, minute: number): Promise<string | null> {
  const permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Reminder',
      importance: AndroidImportance.DEFAULT,
      lockscreenVisibility: AndroidNotificationVisibility.SECRET,
    });
  }
  return Notifications.scheduleNotificationAsync({
    content: { title: 'Reminder' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL },
  });
}

export async function cancelReminder(id: string | null | undefined): Promise<void> {
  if (id) await Notifications.cancelScheduledNotificationAsync(id);
}
