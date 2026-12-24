import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { handleReminderResponse, syncReminder } from '@/data/reminder';
import { useDb } from '@/db/provider';

/** Keeps the scheduled reminder right, and handles its Done button while the app is running or opened by it. */
export function ReminderSync() {
  const db = useDb();

  useEffect(() => {
    const sync = () => void syncReminder(db).catch(() => {});
    sync();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') sync(); });
    return () => sub.remove();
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
