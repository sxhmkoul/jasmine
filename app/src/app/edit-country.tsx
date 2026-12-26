import { useRouter } from 'expo-router';
import { useState } from 'react';

import { CountryChoice } from '@/components/country-choice';
import { Step } from '@/components/step';
import { GhostButton, PrimaryButton } from '@/components/ui';
import { setCountry } from '@/data/settings';
import { useDb, useProfile } from '@/db/provider';
import { usePalette } from '@/theme';

export default function EditCountry() {
  const db = useDb();
  const router = useRouter();
  const { profile, reloadProfile } = useProfile();
  const p = usePalette('still');
  const saved = profile?.country ?? null;
  const [country, set] = useState(saved);

  async function save() {
    if (!country) return;
    await setCountry(db, country);
    await reloadProfile();
    router.back();
  }

  return (
    <Step
      title="Country"
      lead="Packs and leaflets differ by country. Your answer stays on this phone."
      footer={() => (
        <>
          <PrimaryButton p={p} label="Save" disabled={country === saved} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <CountryChoice p={p} value={country} onChange={set} />
    </Step>
  );
}
