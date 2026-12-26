import { useRouter } from 'expo-router';

import { PillKindPicker } from '@/components/pill-kind';
import { Step } from '@/components/step';
import { PrimaryButton, T } from '@/components/ui';
import { useOnboarding } from '@/onboarding';
import { usePalette } from '@/theme';

export default function PillStep() {
  const router = useRouter();
  const p = usePalette('still');
  const a = useOnboarding();
  return (
    <Step
      title="Which pill do you take?"
      footer={() => <PrimaryButton p={p} label="Continue" disabled={a.pill === null} onPress={() => router.push('/method')} />}>
      <PillKindPicker p={p} country={a.country} value={a.pill} onChange={(pill) => a.set({ pill, pillNumber: Math.min(a.pillNumber, pill.activeDays + pill.breakDays) })} />
      <T p={p} v="callout" c="ink2">Patch, ring, injection, implant and IUD are coming.</T>
    </Step>
  );
}
