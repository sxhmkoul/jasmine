import { useRouter } from 'expo-router';
import { useState } from 'react';

import { PeriodPicture, type PeriodLook } from '@/components/period-mark';
import { Step } from '@/components/step';
import { Choice, Choices, GhostButton, PrimaryButton } from '@/components/ui';
import { setPeriodLook } from '@/data/settings';
import { useDb, useProfile } from '@/db/provider';
import { usePalette } from '@/theme';

const LOOKS: { key: PeriodLook; label: string; detail: string }[] = [
  { key: 'drop', label: 'Drop', detail: 'Clear at a glance.' },
  { key: 'rose', label: 'Rose', detail: 'More discreet if someone sees your screen.' },
];

/** Which picture stands for a period day. The words next to it never change. */
export default function EditPeriodLook() {
  const db = useDb();
  const router = useRouter();
  const { profile, reloadProfile } = useProfile();
  const p = usePalette('still');
  const saved = profile?.periodLook ?? 'drop';
  const [look, setLook] = useState<PeriodLook>(saved);

  async function save() {
    await setPeriodLook(db, look);
    await reloadProfile();
    router.back();
  }

  return (
    <Step
      title="Period picture"
      lead="This marks a period day on the ring, in the calendar and where you log flow."
      footer={() => (
        <>
          <PrimaryButton p={p} label="Save" disabled={look === saved} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <Choices label="Period picture">
        {LOOKS.map((l) => (
          <Choice key={l.key} p={p} role="radio" label={l.label} detail={l.detail} image={<PeriodPicture look={l.key} size={44} />} selected={look === l.key} onPress={() => setLook(l.key)} />
        ))}
      </Choices>
    </Step>
  );
}
