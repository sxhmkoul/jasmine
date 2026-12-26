import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { DatePicker } from '@/components/date-picker';
import { Step } from '@/components/step';
import { Card, PrimaryButton, Press, Stepper, T } from '@/components/ui';
import { toYmd } from '@/domain/dates';
import { startSummary } from '@/domain/pill';
import { allTheSame } from '@/domain/pills';
import { packStart, useOnboarding } from '@/onboarding';
import { space, usePalette } from '@/theme';

/** Where she is in the pack she is on. */
export default function Method() {
  const router = useRouter();
  const p = usePalette('still');
  const a = useOnboarding();
  const today = toYmd(new Date());
  if (!a.pill) return null;
  const { activeDays, breakDays } = a.pill;
  const start = packStart(a, today);
  const summary = start ? startSummary({ activeDays, breakDays, packs: [start] }, today) : 'Choose the date to continue.';

  const mode = (key: 'date' | 'number', label: string) => (
    <Press
      onPress={() => a.set({ packMode: key })}
      accessibilityRole="radio"
      accessibilityState={{ selected: a.packMode === key }}
      style={{ flex: 1, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xs, paddingHorizontal: space.sm, backgroundColor: a.packMode === key ? p.chip : p.card, borderWidth: a.packMode === key ? 1.5 : 1, borderColor: a.packMode === key ? p.cta : p.line }}>
      <T p={p} v="label" style={{ textAlign: 'center' }}>{label}</T>
    </Press>
  );

  return (
    <Step
      title="Where are you in this pack?"
      footer={() => <PrimaryButton p={p} label="Continue" disabled={start === null} onPress={() => router.push('/reminder')} />}>
      <View style={{ flexDirection: 'row', gap: space.xs }} accessibilityRole="radiogroup">
        {mode('date', 'Start date')}
        {mode('number', 'Pill number')}
      </View>

      {a.packMode === 'date' ? (
        <>
          <T p={p} v="callout" c="ink2">Choose the day you took the first pill of the pack you are on.{allTheSame(a.pill.brand) ? ' It does not matter which pocket it came from.' : ''}</T>
          <DatePicker p={p} value={a.packStartDate} max={today} onChange={(d) => a.set({ packStartDate: d })} />
        </>
      ) : (
        <>
          <T p={p} v="callout" c="ink2">{breakDays ? `Count the days since you started it. Days after number ${activeDays} are your break.` : 'Count the days since you started it.'}</T>
          <Card p={p}>
            <Stepper p={p} label="Pill number" value={a.pillNumber} unit={`of ${activeDays + breakDays}`} min={1} max={activeDays + breakDays} onChange={(n) => a.set({ pillNumber: n })} />
          </Card>
        </>
      )}
      <T p={p} v="bodyStrong" accessibilityLiveRegion="polite">{summary}</T>
    </Step>
  );
}
