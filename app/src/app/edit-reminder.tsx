import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Step } from '@/components/step';
import { TimeField, type TimeOfDay } from '@/components/time-field';
import { Card, Choice, GhostButton, PrimaryButton, T, TileButton, Toggle } from '@/components/ui';
import { setReminder } from '@/data/reminder';
import { useDb, useProfile } from '@/db/provider';
import { askToRingOnTime, canRing, ringsOnTime, tryReminder, type ReminderSound } from '@/notifications';
import { space, usePalette } from '@/theme';

function parse(t: string | null): TimeOfDay {
  if (!t) return { hour: 20, minute: 0 };
  const [h, m] = t.split(':').map(Number);
  return { hour: h, minute: m };
}

/** Turn the daily reminder on or off and choose its time and sound. */
export default function EditReminder() {
  const db = useDb();
  const router = useRouter();
  const p = usePalette('still');
  const { profile, reloadProfile } = useProfile();
  const [on, setOn] = useState(profile?.reminderTime != null);
  const [time, setTime] = useState<TimeOfDay>(() => parse(profile?.reminderTime ?? null));
  const [sound, setSound] = useState<ReminderSound>(profile?.reminderSound ?? 'beep');
  const [onTime, setOnTime] = useState(true);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { void ringsOnTime().then(setOnTime); }, []);

  async function save() {
    setBusy(true);
    const ok = await setReminder(db, on ? time : null, sound);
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
          <Toggle p={p} label="Remind me every day" value={on} onChange={setOn} />
        </View>
        {on ? <TimeField p={p} value={time} onChange={setTime} /> : null}
      </Card>
      {on && canRing ? (
        <>
          <T p={p} v="headline" accessibilityRole="header">Sound</T>
          <Choice p={p} label="Watch beep" detail="Double beeps for about 7 seconds" selected={sound === 'beep'} onPress={() => setSound('beep')} />
          <Choice p={p} label="Phone's sound" detail="Your usual notification sound" selected={sound === 'phone'} onPress={() => setSound('phone')} />
          <TileButton p={p} label="Try it" accessibilityLabel="Try the reminder sound" onPress={() => void tryReminder(sound).then((ok) => setDenied(!ok))} />
          <T p={p} v="callout" c="ink2">It follows your phone&apos;s notification volume, and stays quiet on silent or Do Not Disturb.</T>
        </>
      ) : null}
      {on && !onTime ? (
        <Card p={p} style={{ gap: space.sm }}>
          <View>
            <T p={p} v="bodyStrong">Ring on time</T>
            <T p={p} v="callout" c="ink2">Your phone may hold the reminder back to save battery. Allow “Alarms &amp; reminders” for Jasmine to ring at the exact minute.</T>
          </View>
          <TileButton p={p} label="Allow" accessibilityLabel="Allow ringing on time" onPress={() => void askToRingOnTime().then(setOnTime)} />
        </Card>
      ) : null}
    </Step>
  );
}
