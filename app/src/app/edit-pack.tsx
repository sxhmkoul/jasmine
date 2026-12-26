import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { DatePicker } from '@/components/date-picker';
import { Step } from '@/components/step';
import { GhostButton, PrimaryButton, T } from '@/components/ui';
import { getActivePill, movePack, removePack, type ActivePill } from '@/data/pill';
import { syncReminder } from '@/data/reminder';
import { useDb } from '@/db/provider';
import { addDays, toYmd } from '@/domain/dates';
import { startSummary } from '@/domain/pill';
import { space, usePalette } from '@/theme';

/** Correct the date the current pack started, or take back a pack that was not started. */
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
      setDate(a?.schedule.packs.at(-1) ?? null);
    });
  }, [db]);

  if (!pill || !date) return null;
  const { packs } = pill.schedule;
  const before = packs.at(-2);

  async function save() {
    if (!pill || !date) return;
    if ((await movePack(db, pill, date)) === 'doses-before') return setBlocked(true);
    await syncReminder(db);
    router.back();
  }

  function confirmRemove() {
    Alert.alert('Take back this pack?', 'Jasmine goes back to the pack before it. Pills marked on days that pack does not cover are removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Take it back',
        style: 'destructive',
        onPress: () => { if (pill) void removePack(db, pill).then(() => syncReminder(db)).then(() => router.back()); },
      },
    ]);
  }

  return (
    <Step
      title="When did this pack start?"
      lead="Choose the day you took the first pill of this pack."
      footer={() => (
        <>
          <PrimaryButton p={p} label="Save" disabled={date === packs.at(-1)} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <DatePicker p={p} value={date} min={before && addDays(before, 1)} max={today} onChange={(d) => { setBlocked(false); setDate(d); }} />
      <T p={p} v="bodyStrong" accessibilityLiveRegion="polite">{startSummary({ ...pill.schedule, packs: [date] }, today)}</T>
      {blocked ? <T p={p} v="callout" c="ink2" style={{ marginTop: space.xxs }}>You have pills logged before that date. Choose an earlier date, or undo those pills first.</T> : null}
      {before ? <GhostButton p={p} label="I haven’t started this pack" tone="danger" onPress={confirmRemove} /> : null}
    </Step>
  );
}
