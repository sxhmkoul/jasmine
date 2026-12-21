import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { PackLayout } from '@/components/pack-layout';
import { Step } from '@/components/step';
import { GhostButton, PrimaryButton, T } from '@/components/ui';
import { applySchedule, getActivePill, type ActivePill } from '@/data/pill';
import { useDb } from '@/db/provider';
import { space, usePalette } from '@/theme';

/** Change how many active pills and break days the pack has. Logged pills stay on their dates. */
export default function EditLayout() {
  const db = useDb();
  const router = useRouter();
  const p = usePalette('still');
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [active, setActive] = useState(21);
  const [brk, setBrk] = useState(7);

  useEffect(() => {
    void getActivePill(db).then((a) => {
      setPill(a);
      if (a) {
        setActive(a.schedule.activeDays);
        setBrk(a.schedule.breakDays);
      }
    });
  }, [db]);

  if (!pill) return null;
  const unchanged = active === pill.schedule.activeDays && brk === pill.schedule.breakDays;

  async function save() {
    if (!pill) return;
    await applySchedule(db, pill, { ...pill.schedule, activeDays: active, breakDays: brk });
    router.back();
  }

  return (
    <Step
      title="Pack layout"
      lead="The pack keeps its start date. Pills you have logged stay on their dates."
      footer={() => (
        <>
          <PrimaryButton p={p} label="Save" disabled={unchanged} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <PackLayout p={p} active={active} breakDays={brk} onChange={(a, b) => { setActive(a); setBrk(b); }} />
      <T p={p} v="callout" c="ink2" style={{ marginTop: space.xxs }}>Pack length: {active + brk} days.</T>
    </Step>
  );
}
