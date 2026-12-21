import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { saveOnboarding } from '@/data/profile';
import { useDb, useProfile } from '@/db/provider';
import { toYmd } from '@/domain/dates';
import { packStartFromDate, packStartFromNumber } from '@/domain/cycle';
import { scheduleDailyReminder } from '@/notifications';

import { useOnboarding } from './onboarding';

/** Saves the answers and hands over to the app. `reminder` is 'HH:mm' to schedule a daily reminder, or null for none. */
export function useFinish() {
  const db = useDb();
  const router = useRouter();
  const { reloadProfile } = useProfile();

  return useCallback(
    async (reminder: { hour: number; minute: number } | null): Promise<{ reminderDenied: boolean }> => {
      const a = useOnboarding.getState();
      const today = toYmd(new Date());
      let notificationId: string | null = null;
      let reminderDenied = false;
      if (reminder) {
        notificationId = await scheduleDailyReminder(reminder.hour, reminder.minute);
        reminderDenied = notificationId === null;
      }
      const length = a.activeDays + a.breakDays;
      const startDate = !a.trackMethod
        ? null
        : a.packMode === 'date'
          ? a.packStartDate && packStartFromDate(today, a.packStartDate, length)
          : packStartFromNumber(today, a.pillNumber, length);
      await saveOnboarding(db, {
        trackPeriods: a.trackPeriods,
        trackMethod: a.trackMethod,
        tryingToConceive: a.tryingToConceive,
        cycleLength: a.trackPeriods ? a.cycleLength : null,
        periodLength: a.trackPeriods ? a.periodLength : null,
        irregular: a.trackPeriods && a.irregular,
        lastPeriodStart: a.trackPeriods ? a.lastPeriodStart : null,
        pill: a.trackMethod && startDate ? { startDate, activeDays: a.activeDays, breakDays: a.breakDays } : null,
        reminderTime: reminder && notificationId ? `${String(reminder.hour).padStart(2, '0')}:${String(reminder.minute).padStart(2, '0')}` : null,
        reminderNotificationId: notificationId,
      });
      await reloadProfile();
      router.replace('/');
      return { reminderDenied };
    },
    [db, reloadProfile, router],
  );
}
