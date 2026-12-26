import { useRouter } from 'expo-router';
import { useState } from 'react';

import { CountryChoice } from '@/components/country-choice';
import { Step } from '@/components/step';
import { GhostButton, PrimaryButton } from '@/components/ui';
import { guessCountry, type Country } from '@/domain/pills';
import { useOnboarding } from '@/onboarding';
import { usePalette } from '@/theme';

function guess(): Country {
  const phone = Intl.DateTimeFormat().resolvedOptions();
  return guessCountry(phone.locale, phone.timeZone);
}

/** Asked only when a pill is tracked, because nothing else depends on it. */
export default function CountryStep() {
  const router = useRouter();
  const p = usePalette('still');
  const a = useOnboarding();
  const [country, setCountry] = useState(() => a.country ?? guess());

  function next(answer: Country | null) {
    a.set({ country: answer });
    router.push('/pill');
  }

  return (
    <Step
      title="Which country are you in?"
      lead="Packs and leaflets differ by country. Your answer stays on this phone, and you can change it later."
      footer={() => (
        <>
          <PrimaryButton p={p} label="Continue" onPress={() => next(country)} />
          <GhostButton p={p} label="Skip" onPress={() => next(null)} />
        </>
      )}>
      <CountryChoice p={p} value={country} onChange={setCountry} />
    </Step>
  );
}
