import { useState } from 'react';

import { Step } from '@/components/step';
import { TimeField, type TimeOfDay } from '@/components/time-field';
import { Card, GhostButton, PrimaryButton, T } from '@/components/ui';
import { canRing } from '@/notifications';
import { useFinish } from '@/onboarding-finish';
import { space, usePalette } from '@/theme';

export default function Reminder() {
  const p = usePalette('still');
  const finish = useFinish();
  const [time, setTime] = useState<TimeOfDay>({ hour: 20, minute: 0 });
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  async function run(on: boolean) {
    setBusy(true);
    const { reminderDenied } = await finish(on ? time : null);
    // On success the app replaces this screen; this only runs if the reminder was refused.
    if (reminderDenied) setDenied(true);
    setBusy(false);
  }

  return (
    <Step
      title="A daily reminder?"
      lead={`Jasmine can remind you at the same time every day. ${canRing ? 'It rings with a short watch beep, which you can change in Settings. ' : ''}The reminder just says “Reminder” and stays hidden on your lock screen.`}
      footer={() => (
        <>
          {denied ? <T p={p} v="callout" c="ink2" style={{ marginBottom: space.xs }}>Notifications are off for Jasmine, so there is no reminder. You can turn them on in your phone&apos;s settings.</T> : null}
          <PrimaryButton p={p} label="Turn on the reminder" disabled={busy} onPress={() => void run(true)} />
          <GhostButton p={p} label="No reminder" onPress={() => void run(false)} />
        </>
      )}>
      <Card p={p}>
        <TimeField p={p} value={time} onChange={setTime} />
      </Card>
    </Step>
  );
}
