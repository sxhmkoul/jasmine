import { useRouter } from 'expo-router';
import { useState } from 'react';

import { DatePicker } from '@/components/date-picker';
import { PackLayout } from '@/components/pack-layout';
import { Step } from '@/components/step';
import { GhostButton, PrimaryButton, T } from '@/components/ui';
import { startPill } from '@/data/pill';
import { syncReminder } from '@/data/reminder';
import { useDb } from '@/db/provider';
import { packStartFromDate } from '@/domain/cycle';
import { diffDays, toYmd } from '@/domain/dates';
import { space, usePalette } from '@/theme';

/** Start tracking the pill after setup: the pack layout and the date she started the current pack. */
export default function StartPill() {
  const db = useDb();
  const router = useRouter();
  const p = usePalette('still');
  const today = toYmd(new Date());
  const [active, setActive] = useState(21);
  const [brk, setBrk] = useState(7);
  const [date, setDate] = useState<string | null>(null);

  const start = date ? packStartFromDate(today, date, active + brk) : null;
  const day = start ? diffDays(start, today) + 1 : null;
  const summary = day === null ? 'Choose the date to continue.' : day > active ? `Today is break day ${day - active}. No pill today.` : `Today is pill ${day} of ${active}.`;

  async function save() {
    if (!start) return;
    await startPill(db, { startDate: start, activeDays: active, breakDays: brk });
    await syncReminder(db);
    router.back();
  }

  return (
    <Step
      title="Set up the pill"
      lead="Pick the layout printed on your pack, then the day you took the first pill of the pack you are on."
      footer={() => (
        <>
          <PrimaryButton p={p} label="Start tracking" disabled={day === null} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <PackLayout p={p} active={active} breakDays={brk} onChange={(a, b) => { setActive(a); setBrk(b); }} />
      <T p={p} v="headline" style={{ marginTop: space.xs }}>When did you start this pack?</T>
      <DatePicker p={p} value={date} max={today} onChange={setDate} />
      <T p={p} v="bodyStrong" accessibilityLiveRegion="polite">{summary}</T>
    </Step>
  );
}
