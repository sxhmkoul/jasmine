import { useRouter } from 'expo-router';

import { DatePicker } from '@/components/date-picker';
import { Step } from '@/components/step';
import { PackLayout } from '@/components/pack-layout';
import { Card, PrimaryButton, Press, Stepper, T } from '@/components/ui';
import { diffDays, toYmd } from '@/domain/dates';
import { packStartFromDate, packStartFromNumber } from '@/domain/cycle';
import { useOnboarding } from '@/onboarding';
import { space, usePalette } from '@/theme';
import { View } from 'react-native';

export default function Method() {
  const router = useRouter();
  const p = usePalette('still');
  const a = useOnboarding();
  const today = toYmd(new Date());
  const total = a.activeDays + a.breakDays;

  const start = a.packMode === 'date' ? (a.packStartDate ? packStartFromDate(today, a.packStartDate, total) : null) : packStartFromNumber(today, a.pillNumber, total);
  const day = start ? diffDays(start, today) + 1 : null;
  const summary = day === null ? 'Choose the date to continue.' : day > a.activeDays ? `Today is break day ${day - a.activeDays}. No pill today.` : `Today is pill ${day} of ${a.activeDays}.`;

  function setLayout(active: number, brk: number) {
    a.set({ activeDays: active, breakDays: brk, pillNumber: Math.min(a.pillNumber, active + brk) });
  }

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
      title="Your pill pack"
      lead="Pick the layout printed on your pack, or set your own."
      footer={() => <PrimaryButton p={p} label="Continue" disabled={day === null} onPress={() => router.push('/reminder')} />}>
      <PackLayout p={p} active={a.activeDays} breakDays={a.breakDays} onChange={setLayout} />

      <T p={p} v="headline" style={{ marginTop: space.xs }}>Where are you in this pack?</T>
      <View style={{ flexDirection: 'row', gap: space.xs }} accessibilityRole="radiogroup">
        {mode('date', 'The date I started it')}
        {mode('number', 'Today’s pill number')}
      </View>

      {a.packMode === 'date' ? (
        <>
          <T p={p} v="callout" c="ink2">Choose the day you took the first pill of this pack.</T>
          <DatePicker p={p} value={a.packStartDate} max={today} onChange={(d) => a.set({ packStartDate: d })} />
        </>
      ) : (
        <>
          <T p={p} v="callout" c="ink2">Count from the first pill in the pack. Pills after number {a.activeDays} are your break.</T>
          <Card p={p}>
            <Stepper p={p} label="Pill number" value={a.pillNumber} unit={`of ${total}`} min={1} max={total} onChange={(n) => a.set({ pillNumber: n })} />
          </Card>
        </>
      )}
      <T p={p} v="bodyStrong" accessibilityLiveRegion="polite">{summary}</T>
      <T p={p} v="callout" c="ink2">Patch, ring, injection, implant and IUD are coming.</T>
    </Step>
  );
}
