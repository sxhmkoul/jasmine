import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { PillKindPicker, type PillKind } from '@/components/pill-kind';
import { Step } from '@/components/step';
import { GhostButton, PrimaryButton } from '@/components/ui';
import { getActivePill, setPillKind, type ActivePill } from '@/data/pill';
import { syncReminder } from '@/data/reminder';
import { useDb, useProfile } from '@/db/provider';
import { usePalette } from '@/theme';

const kindOf = (a: ActivePill): PillKind => ({ brand: a.brand, activeDays: a.schedule.activeDays, breakDays: a.schedule.breakDays });

/** Change which pill it is, or the layout of its pack. */
export default function EditPill() {
  const db = useDb();
  const router = useRouter();
  const { profile } = useProfile();
  const p = usePalette('still');
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [kind, setKind] = useState<PillKind | null>(null);

  useEffect(() => {
    void getActivePill(db).then((a) => {
      setPill(a);
      if (a) setKind(kindOf(a));
    });
  }, [db]);

  if (!pill || !kind) return null;
  const was = kindOf(pill);
  const unchanged = kind.brand === was.brand && kind.activeDays === was.activeDays && kind.breakDays === was.breakDays;

  async function save() {
    if (!pill || !kind) return;
    await setPillKind(db, pill, kind);
    await syncReminder(db);
    router.back();
  }

  return (
    <Step
      title="Your pill"
      lead="Packs keep their start dates, and pills you have logged stay on their dates."
      footer={() => (
        <>
          <PrimaryButton p={p} label="Save" disabled={unchanged} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <PillKindPicker p={p} country={profile?.country ?? null} value={kind} onChange={setKind} />
    </Step>
  );
}
