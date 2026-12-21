import { useState } from 'react';

import { Step } from '@/components/step';
import { PrimaryButton } from '@/components/ui';
import { useFinish } from '@/onboarding-finish';
import { usePalette } from '@/theme';

/** Reached when she tracks no pill: there is no reminder step, so this step saves. */
export default function Done() {
  const p = usePalette('still');
  const finish = useFinish();
  const [busy, setBusy] = useState(false);
  return (
    <Step title="You're all set" lead="Everything stays on this phone." footer={() => <PrimaryButton p={p} label="Open Jasmine" disabled={busy} onPress={() => { setBusy(true); void finish(null); }} />} />
  );
}
