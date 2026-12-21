import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { Step } from '@/components/step';
import { TimeField, type TimeOfDay } from '@/components/time-field';
import { Card, GhostButton, PrimaryButton, T } from '@/components/ui';
import { setReminder } from '@/data/settings';
import { useDb, useProfile } from '@/db/provider';
import { space, usePalette } from '@/theme';

function parse(t: string | null): TimeOfDay {
  if (!t) return { hour: 20, minute: 0 };
  const [h, m] = t.split(':').map(Number);
  return { hour: h, minute: m };
}

/** Turn the daily reminder on or off and choose its time. */
export default function EditReminder() {
  const db = useDb();
  const router = useRouter();
  const p = usePalette('still');
  const { profile, reloadProfile } = useProfile();
  const [on, setOn] = useState(profile?.reminderTime != null);
  const [time, setTime] = useState<TimeOfDay>(() => parse(profile?.reminderTime ?? null));
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const ok = await setReminder(db, on ? time : null, profile?.reminderNotificationId ?? null);
    await reloadProfile();
    setBusy(false);
    if (ok) router.back();
    else {
      setOn(false);
      setDenied(true);
    }
  }

  return (
    <Step
      title="Daily reminder"
      lead="The reminder just says “Reminder” and stays hidden on your lock screen."
      footer={() => (
        <>
          {denied ? <T p={p} v="callout" c="ink2" style={{ marginBottom: space.xs }}>Notifications are off for Jasmine, so there is no reminder. You can turn them on in your phone&apos;s settings.</T> : null}
          <PrimaryButton p={p} label="Save" disabled={busy} onPress={() => void save()} />
          <GhostButton p={p} label="Cancel" onPress={() => router.back()} />
        </>
      )}>
      <Card p={p} style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T p={p} v="bodyStrong">Remind me every day</T>
          <Switch value={on} onValueChange={setOn} trackColor={{ true: p.cta, false: p.tile }} accessibilityLabel="Remind me every day" />
        </View>
        {on ? <TimeField p={p} value={time} onChange={setTime} /> : null}
      </Card>
    </Step>
  );
}
