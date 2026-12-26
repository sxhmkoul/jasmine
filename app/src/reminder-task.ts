import * as Notifications from 'expo-notifications';
import { AppRegistry, Platform } from 'react-native';

import { handleReminderResponse, syncReminder } from '@/data/reminder';
import { openDb } from '@/db/client';
import { canRing } from '@/notifications';
import { canPopUp } from '@/ring';

const TASK = 'reminder-done';

// The pop-up runs this when it is answered while Jasmine is closed (modules/ring, AnswerService).
if (canPopUp) AppRegistry.registerHeadlessTask('JasmineRing', () => async () => syncReminder(await openDb()));

// Android runs this when Done is tapped on the plain notification while Jasmine is in the background or closed.
if (Platform.OS === 'android' && canRing) {
  // Loaded only here: importing it fails in a build without the native module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const TaskManager = require('expo-task-manager') as typeof import('expo-task-manager');
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(TASK, async ({ data }) => {
    if (data && 'actionIdentifier' in data) await handleReminderResponse(data);
  });
  Notifications.registerTaskAsync(TASK).catch(() => {});
}
