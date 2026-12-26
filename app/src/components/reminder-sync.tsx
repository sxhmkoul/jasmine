import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { handleReminderResponse, syncReminder } from '@/data/reminder';
import { onDoseChange } from '@/data/pill';
import { useDb } from '@/db/provider';
import { onRingAnswer } from '@/ring';

/** Keeps the scheduled reminder right, and saves its answers while the app is running or opened by it. */
export function ReminderSync() {
  const db = useDb();

  useEffect(() => {
    const sync = () => void syncReminder(db).catch(() => {});
    sync();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') sync(); });
    const subs = [onDoseChange(sync), onRingAnswer(sync)];
    return () => {
      sub.remove();
      subs.forEach((off) => off());
    };
  }, [db]);

  useEffect(() => {
    const handle = (r: Notifications.NotificationResponse) => {
      Notifications.clearLastNotificationResponse();
      void handleReminderResponse(r);
    };
    const opened = Notifications.getLastNotificationResponse();
    if (opened) handle(opened);
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    return () => sub.remove();
  }, []);

  return null;
}
