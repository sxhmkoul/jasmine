import { useRouter } from 'expo-router';

import { DatePicker } from '@/components/date-picker';
import { Step } from '@/components/step';
import { Card, Choice, PrimaryButton, Press, Stepper, T } from '@/components/ui';
import { diffDays, toYmd } from '@/domain/dates';
import { packStartFromDate, packStartFromNumber } from '@/domain/cycle';
import { useOnboarding } from '@/onboarding';
import { radius, space, usePalette } from '@/theme';
import { View } from 'react-native';

const PRESETS = [
  { label: '21 active pills, 7 days off', active: 21, brk: 7 },
  { label: '24 active pills, 4 days off', active: 24, brk: 4 },
  { label: '28 active pills, no break', active: 28, brk: 0 },
] as const;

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
      style={{ flex: 1, minHeight: 48, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm, backgroundColor: a.packMode === key ? p.chip : p.tile, borderWidth: 1.5, borderColor: a.packMode === key ? p.cta : 'transparent' }}>
      <T p={p} v="label" style={{ textAlign: 'center' }}>{label}</T>
    </Press>
  );

  return (
    <Step
      title="Your pill pack"
      lead="Pick the layout printed on your pack, or set your own."
      footer={() => <PrimaryButton p={p} label="Continue" disabled={day === null} onPress={() => router.push('/reminder')} />}>
      {PRESETS.map((x) => (
        <Choice key={x.label} p={p} label={x.label} selected={a.activeDays === x.active && a.breakDays === x.brk} onPress={() => setLayout(x.active, x.brk)} />
      ))}
      <Card p={p} style={{ gap: space.md }}>
        <T p={p} v="bodyStrong">Or set your own</T>
        <Stepper p={p} label="Active pills" value={a.activeDays} unit="days" min={1} max={84} onChange={(n) => setLayout(n, a.breakDays)} />
        <Stepper p={p} label="Days off" value={a.breakDays} unit="days" min={0} max={14} onChange={(n) => setLayout(a.activeDays, n)} />
      </Card>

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
