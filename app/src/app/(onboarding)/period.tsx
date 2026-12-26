import { useRouter } from 'expo-router';

import { DatePicker } from '@/components/date-picker';
import { Step } from '@/components/step';
import { Card, Choice, PrimaryButton, Stepper, T } from '@/components/ui';
import { toYmd } from '@/domain/dates';
import { useOnboarding } from '@/onboarding';
import { space, usePalette } from '@/theme';

export default function Period() {
  const router = useRouter();
  const p = usePalette('still');
  const a = useOnboarding();
  const today = toYmd(new Date());
  const unsureStart = a.lastPeriodStart === null;

  return (
    <Step
      title="About your periods"
      lead="Every question is optional. Jasmine uses your answers only on this phone."
      footer={() => <PrimaryButton p={p} label="Continue" onPress={() => router.push(a.trackMethod ? '/country' : '/done')} />}>
      {a.trackMethod ? <T p={p} v="callout" c="ink2">On the pill, your pack sets when a bleed is expected. These answers are history.</T> : null}

      <T p={p} v="headline" style={{ marginTop: space.xs }}>When did your last period start?</T>
      <DatePicker p={p} value={a.lastPeriodStart} max={today} onChange={(d) => a.set({ lastPeriodStart: d })} />
      <Choice p={p} label="I'm not sure" selected={unsureStart} onPress={() => a.set({ lastPeriodStart: unsureStart ? today : null })} />

      <T p={p} v="headline" style={{ marginTop: space.xs }}>How long does it usually last?</T>
      <Card p={p} style={{ gap: space.sm }}>
        <Stepper p={p} label="Bleeding" value={a.periodLength ?? 5} unit="days" min={1} max={10} disabled={a.periodLength === null} onChange={(n) => a.set({ periodLength: n })} />
        <Choice p={p} label="I'm not sure" selected={a.periodLength === null} onPress={() => a.set({ periodLength: a.periodLength === null ? 5 : null })} />
      </Card>

      <T p={p} v="headline" style={{ marginTop: space.xs }}>How long is your usual cycle?</T>
      <T p={p} v="callout" c="ink2">From the first day of one period to the first day of the next.</T>
      <Card p={p} style={{ gap: space.sm }}>
        <Stepper p={p} label="Cycle" value={a.cycleLength ?? 28} unit="days" min={15} max={60} disabled={a.cycleLength === null} onChange={(n) => a.set({ cycleLength: n })} />
        <Choice p={p} label="I'm not sure" selected={a.cycleLength === null} onPress={() => a.set({ cycleLength: a.cycleLength === null ? 28 : null })} />
        <Choice p={p} label="My cycles are irregular" detail="Jasmine will show a wider range for the next period." selected={a.irregular} onPress={() => a.set({ irregular: !a.irregular })} />
      </Card>
    </Step>
  );
}
