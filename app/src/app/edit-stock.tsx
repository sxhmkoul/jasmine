import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { Step } from '@/components/step';
import { Card, GhostButton, PrimaryButton, Stepper, T } from '@/components/ui';
import { getActivePill, setStock, type ActivePill } from '@/data/pill';
import { syncReminder } from '@/data/reminder';
import { useDb } from '@/db/provider';
import { parseYmd, toYmd } from '@/domain/dates';
import { lowFrom, needMoreBy } from '@/domain/stock';
import { askToNotify } from '@/notifications';
import { usePalette } from '@/theme';

const DATE = { weekday: 'short', month: 'short', day: 'numeric' } as const;

/** Count the unopened packs, so Jasmine can say when another one is needed. */
export default function EditStock() {
  const db = useDb();
  const router = useRouter();
  const p = usePalette('still');
  const today = toYmd(new Date());
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [count, setCount] = useState(0);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    void getActivePill(db).then((a) => {
      setPill(a);
      setCount(a?.left ?? 0);
    });
  }, [db]);

  if (!pill) return null;
  const needBy = needMoreBy(pill.schedule, count, today);
  const remindOn = lowFrom(needBy);
  const say = (ymd: string) => parseYmd(ymd).toLocaleDateString([], DATE);

  async function save(next: number | null) {
    if (!pill) return;
    await setStock(db, pill, next);
    const allowed = next === null || (await askToNotify());
    await syncReminder(db);
    // The count is saved either way. Stay only to say that no reminder will come.
    if (allowed) router.back();
    else setDenied(true);
  }

  return (
    <Step
      title="Packs you have left"
      lead="Count the ones you have not opened. A pack is one strip, even when a box holds three."
      footer={() => (
        <>
          <PrimaryButton p={p} label={denied ? 'Done' : 'Save'} onPress={() => (denied ? router.back() : void save(count))} />
          {denied ? null : <GhostButton p={p} label="Cancel" onPress={() => router.back()} />}
        </>
      )}>
      <Card p={p}>
        <Stepper p={p} label="Unopened packs" value={count} unit="" min={0} max={24} onChange={setCount} disabled={denied} />
      </Card>
      <T p={p} v="bodyStrong" accessibilityLiveRegion="polite">You need another pack by {say(needBy)}.</T>
      <T p={p} v="callout" c="ink2">
        {denied
          ? 'Saved. Notifications are off for Jasmine, so no reminder will come. Today still shows when you are running low.'
          : remindOn > today
            ? `A reminder comes on ${say(remindOn)}. It just says “Reminder”.`
            : 'That is less than a week away.'}
      </T>
      <T p={p} v="callout" c="ink2">Starting a new pack takes one off this count.</T>
      {pill.left !== null && !denied ? <GhostButton p={p} label="Stop counting" onPress={() => void save(null)} /> : null}
    </Step>
  );
}
