import { useRouter } from 'expo-router';
import { useState } from 'react';

import { DatePicker } from '@/components/date-picker';
import { PillKindPicker, type PillKind } from '@/components/pill-kind';
import { Step } from '@/components/step';
import { GhostButton, PrimaryButton, T } from '@/components/ui';
import { startPill } from '@/data/pill';
import { syncReminder } from '@/data/reminder';
import { useDb, useProfile } from '@/db/provider';
import { toYmd } from '@/domain/dates';
import { startSummary } from '@/domain/pill';
import { space, usePalette } from '@/theme';

/** Start tracking the pill after setup: which pill, and the date she started the current pack. */
export default function StartPill() {
  const db = useDb();
  const router = useRouter();
  const { profile } = useProfile();
  const p = usePalette('still');
  const today = toYmd(new Date());
  const [kind, setKind] = useState<PillKind | null>(null);
  const [date, setDate] = useState<string | null>(null);

  async function save() {
    if (!kind || !date) return;
    await startPill(db, { ...kind, startDate: date });
    await syncReminder(db);
    router.back();
  }

  return (
    <Step
      title="Set up the pill"
      footer={() => (
        <>
          <PrimaryButton p={p} label="Start tracking" disabled={!kind || !date} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <PillKindPicker p={p} country={profile?.country ?? null} value={kind} onChange={setKind} />
      {kind ? (
        <>
          <T p={p} v="headline" style={{ marginTop: space.xs }}>When did you start this pack?</T>
          <T p={p} v="callout" c="ink2">Choose the day you took the first pill of the pack you are on.</T>
          <DatePicker p={p} value={date} max={today} onChange={setDate} />
          <T p={p} v="bodyStrong" accessibilityLiveRegion="polite">
            {date ? startSummary({ ...kind, packs: [date] }, today) : 'Choose the date to continue.'}
          </T>
        </>
      ) : null}
    </Step>
  );
}
