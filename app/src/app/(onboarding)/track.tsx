import { useRouter } from 'expo-router';

import { Step } from '@/components/step';
import { Choice, PrimaryButton, T } from '@/components/ui';
import { useOnboarding } from '@/onboarding';
import { space, usePalette } from '@/theme';

export default function Track() {
  const router = useRouter();
  const p = usePalette('still');
  const a = useOnboarding();
  const none = !a.trackPeriods && !a.trackMethod && !a.tryingToConceive;

  return (
    <Step
      title="What do you want to track?"
      lead="Choose all that apply. You can change this later."
      footer={() => <PrimaryButton p={p} label="Continue" disabled={none} onPress={() => router.push(a.trackPeriods ? '/period' : a.trackMethod ? '/country' : '/done')} />}>
      <Choice p={p} label="Periods and cycle" detail="Log your period and see when the next one may start" selected={a.trackPeriods} onPress={() => a.set({ trackPeriods: !a.trackPeriods })} />
      <Choice p={p} label="A contraceptive method" detail="Right now: the pill, with any pack layout" selected={a.trackMethod} onPress={() => a.set({ trackMethod: !a.trackMethod })} />
      <Choice p={p} label="Trying to conceive" detail="Jasmine will remember this. Fertility tools are coming." selected={a.tryingToConceive} onPress={() => a.set({ tryingToConceive: !a.tryingToConceive })} />
      {a.tryingToConceive && a.trackMethod ? (
        <T p={p} v="callout" c="ink2" style={{ marginTop: space.xxs }}>While you take a hormonal method, Jasmine shows no fertile days.</T>
      ) : null}
    </Step>
  );
}
