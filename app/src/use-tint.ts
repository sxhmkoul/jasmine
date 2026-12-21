import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { getActivePill } from '@/data/pill';
import { getLatestPeriod } from '@/data/profile';
import { useDb, useProfile } from '@/db/provider';
import { toYmd } from '@/domain/dates';
import { todayPhase } from '@/domain/phase';
import type { Phase } from '@/domain/pill';

/** Today's phase tint, so a tab other than Today shows the same colour. Reloads each time the tab is focused. */
export function useTint(): Phase {
  const db = useDb();
  const { profile } = useProfile();
  const [phase, setPhase] = useState<Phase>('still');
  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const [pill, last] = await Promise.all([getActivePill(db), getLatestPeriod(db)]);
        setPhase(todayPhase({ schedule: pill?.schedule ?? null, lastPeriodStart: last?.startDate ?? null, periodLength: last?.lengthDays ?? profile?.periodLength ?? null, today: toYmd(new Date()) }));
      })();
    }, [db, profile]),
  );
  return phase;
}
