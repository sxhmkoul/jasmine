import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { DatePicker } from '@/components/date-picker';
import { Step } from '@/components/step';
import { GhostButton, PrimaryButton } from '@/components/ui';
import { startPeriod } from '@/data/profile';
import { useDb, useProfile } from '@/db/provider';
import { addDays, diffDays, toYmd } from '@/domain/dates';
import { usePalette } from '@/theme';

/** Add a period that was not logged, between the two starts on either side of it. */
export default function AddPeriod() {
  const db = useDb();
  const router = useRouter();
  const p = usePalette('still');
  const { profile } = useProfile();
  const { from, to } = useLocalSearchParams<{ from: string; to: string }>();
  const [date, setDate] = useState<string | null>(null);

  // At least 10 days from both neighbours, the same distance that separates two periods on the day sheet.
  const min = addDays(from, 10);
  const today = toYmd(new Date());
  const latest = addDays(to, -10);
  const max = latest < today ? latest : today;
  const middle = addDays(from, Math.min(profile?.cycleLength ?? 28, diffDays(from, to)));

  async function save() {
    if (!date) return;
    await startPeriod(db, date, profile?.periodLength ?? null);
    router.back();
  }

  return (
    <Step
      title="Add the missed period"
      lead="Pick the day it started. A good guess is fine."
      footer={() => (
        <>
          <PrimaryButton p={p} label="Add period" disabled={!date} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <DatePicker p={p} value={date} min={min} max={max} openOn={middle < max ? middle : max} onChange={setDate} />
    </Step>
  );
}
