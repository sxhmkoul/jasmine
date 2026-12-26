import { useCallback } from 'react';

import { saveOnboarding } from '@/data/profile';
import { syncReminder } from '@/data/reminder';
import { useDb, useProfile } from '@/db/provider';
import { toYmd } from '@/domain/dates';
import { askToNotify } from '@/notifications';

import { packStart, useOnboarding } from './onboarding';

/** Saves the answers and hands over to the app. `reminder` is 'HH:mm' to schedule a daily reminder, or null for none. */
export function useFinish() {
  const db = useDb();
  const { reloadProfile } = useProfile();

  return useCallback(
    async (reminder: { hour: number; minute: number } | null): Promise<{ reminderDenied: boolean }> => {
      const a = useOnboarding.getState();
      const today = toYmd(new Date());
      const reminderDenied = reminder !== null && !(await askToNotify());
      const startDate = a.trackMethod ? packStart(a, today) : null;
      await saveOnboarding(db, {
        trackPeriods: a.trackPeriods,
        trackMethod: a.trackMethod,
        tryingToConceive: a.tryingToConceive,
        cycleLength: a.trackPeriods ? a.cycleLength : null,
        periodLength: a.trackPeriods ? a.periodLength : null,
        irregular: a.trackPeriods && a.irregular,
        lastPeriodStart: a.trackPeriods ? a.lastPeriodStart : null,
        country: a.trackMethod ? a.country : null,
        pill: a.pill && startDate ? { ...a.pill, startDate } : null,
        reminderTime: reminder && !reminderDenied ? `${String(reminder.hour).padStart(2, '0')}:${String(reminder.minute).padStart(2, '0')}` : null,
      });
      await syncReminder(db);
      await reloadProfile();
      return { reminderDenied };
    },
    [db, reloadProfile],
  );
}
