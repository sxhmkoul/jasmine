import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { handleReminderResponse } from '@/data/reminder';
import { canRing } from '@/notifications';

const TASK = 'reminder-done';

// Android runs this when Done is tapped while Jasmine is in the background or closed.
if (Platform.OS === 'android' && canRing) {
  // Loaded only here: importing it fails in a build without the native module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const TaskManager = require('expo-task-manager') as typeof import('expo-task-manager');
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(TASK, async ({ data }) => {
    if (data && 'actionIdentifier' in data) await handleReminderResponse(data);
  });
  Notifications.registerTaskAsync(TASK).catch(() => {});
}
