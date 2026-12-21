import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { DatePicker } from '@/components/date-picker';
import { Step } from '@/components/step';
import { GhostButton, PrimaryButton, T } from '@/components/ui';
import { getActivePill, setPackStart, type ActivePill } from '@/data/pill';
import { useDb } from '@/db/provider';
import { addDays, diffDays, toYmd } from '@/domain/dates';
import { packStartFor, pillDay } from '@/domain/pill';
import { space, usePalette } from '@/theme';

/** Change the date the current pack started. */
export default function EditPack() {
  const db = useDb();
  const router = useRouter();
  const p = usePalette('still');
  const today = toYmd(new Date());
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    void getActivePill(db).then((a) => {
      setPill(a);
      if (a) setDate(packStartFor(a.schedule, today));
    });
  }, [db, today]);

  if (!pill || !date) return null;
  const current = packStartFor(pill.schedule, today);
  // Move the whole schedule by the same number of days, so earlier packs stay lined up.
  const newScheduleStart = current ? addDays(pill.schedule.startDate, diffDays(current, date)) : date;
  const preview = pillDay({ ...pill.schedule, startDate: newScheduleStart }, today);
  const summary =
    preview.kind === 'before-start'
      ? 'Choose a date that is not in the future.'
      : preview.kind === 'break'
        ? `Today would be break day ${preview.dayInPhase}. No pill today.`
        : `Today would be pill ${preview.dayInPhase} of ${pill.schedule.activeDays}.`;
  const unchanged = date === current;

  async function save() {
    if (!pill) return;
    const result = await setPackStart(db, pill, newScheduleStart);
    if (result === 'doses-before') setBlocked(true);
    else router.back();
  }

  return (
    <Step
      title="When did this pack start?"
      lead="Choose the day you took the first pill of this pack."
      footer={() => (
        <>
          <PrimaryButton p={p} label="Save" disabled={unchanged || preview.kind === 'before-start'} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <DatePicker p={p} value={date} max={today} onChange={(d) => { setBlocked(false); setDate(d); }} />
      <T p={p} v="bodyStrong" accessibilityLiveRegion="polite">{summary}</T>
      {blocked ? <T p={p} v="callout" c="ink2" style={{ marginTop: space.xxs }}>You have pills logged before that date. Choose an earlier date, or undo those pills first.</T> : null}
    </Step>
  );
}
