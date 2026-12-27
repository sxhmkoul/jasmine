import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { RingPermissions } from '@/components/ring-permissions';
import { Step } from '@/components/step';
import { TimeField, type TimeOfDay } from '@/components/time-field';
import { Card, Chip, Choice, Choices, GhostButton, PrimaryButton, T, TileButton, Toggle } from '@/components/ui';
import { getActivePill, type ActivePill } from '@/data/pill';
import { setReminder } from '@/data/reminder';
import { useDb, useProfile } from '@/db/provider';
import { nextRing, RING_MINUTES, ringWords } from '@/domain/reminder';
import { askToNotify, canRing, tryReminder, type ReminderSound } from '@/notifications';
import { canPopUp, tryRing } from '@/ring';
import { space, usePalette } from '@/theme';
import { useDiscardGuard } from '@/use-discard-guard';

function parse(t: string | null): TimeOfDay {
  if (!t) return { hour: 20, minute: 0 };
  const [h, m] = t.split(':').map(Number);
  return { hour: h, minute: m };
}

/** Turn the daily reminder on or off and choose its time, its sound, and what it shows. */
export default function EditReminder() {
  const db = useDb();
  const router = useRouter();
  const p = usePalette('still');
  const { profile, reloadProfile } = useProfile();
  const [on, setOn] = useState(profile?.reminderTime != null);
  const [time, setTime] = useState<TimeOfDay>(() => parse(profile?.reminderTime ?? null));
  const [sound, setSound] = useState<ReminderSound>(profile?.reminderSound ?? 'beep');
  const [minutes, setMinutes] = useState(profile?.ringMinutes ?? 5);
  const [showsPill, setShowsPill] = useState(profile?.ringShowsPill ?? false);
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { void getActivePill(db).then(setPill); }, [db]);

  const was = parse(profile?.reminderTime ?? null);
  const leave = useDiscardGuard(
    on !== (profile?.reminderTime != null) ||
      (on &&
        (time.hour !== was.hour ||
          time.minute !== was.minute ||
          sound !== (profile?.reminderSound ?? 'beep') ||
          minutes !== (profile?.ringMinutes ?? 5) ||
          showsPill !== (profile?.ringShowsPill ?? false))),
  );

  /** The beeps that go on, with the pop-up. */
  const popsUp = canPopUp && sound === 'beep';

  async function save() {
    setBusy(true);
    const ok = await setReminder(db, on ? time : null, { sound, minutes, showsPill });
    await reloadProfile();
    setBusy(false);
    if (ok) leave();
    else {
      setOn(false);
      setDenied(true);
    }
  }

  async function tryIt() {
    if (!popsUp) return setDenied(!(await tryReminder(sound)));
    const allowed = await askToNotify();
    setDenied(!allowed);
    // Shows the words of the next real one.
    if (allowed) tryRing(minutes, ringWords(showsPill, pill, nextRing(pill?.schedule ?? null, new Set(), new Date(), time).day));
  }

  return (
    <Step
      title="Daily reminder"
      lead={popsUp ? 'It beeps until you pick up your phone, and pops up over the lock screen.' : 'The reminder just says “Reminder” and stays hidden on your lock screen.'}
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
        {on && popsUp && pill && pill.schedule.breakDays > 0 ? <T p={p} v="callout" c="ink2">It stays quiet on break days, and once you have marked today&apos;s pill.</T> : null}
      </Card>
      {on ? <RingPermissions p={p} beeps={sound === 'beep'} /> : null}
      {on && canRing ? (
        <>
          <T p={p} v="headline" accessibilityRole="header">Sound</T>
          <Choices label="Sound">
            <Choice p={p} role="radio" label="Watch beep" detail={canPopUp ? 'Four beeps, again and again until you pick up' : 'Short beeps for about 8 seconds'} selected={sound === 'beep'} onPress={() => setSound('beep')} />
            <Choice p={p} role="radio" label="Phone's sound" detail={canPopUp ? 'Your usual notification sound, once' : 'Your usual notification sound'} selected={sound === 'phone'} onPress={() => setSound('phone')} />
          </Choices>
          {popsUp ? (
            <View style={{ gap: space.xs }}>
              <T p={p} v="bodyStrong">If you don&apos;t pick up, stop after</T>
              <View accessibilityRole="radiogroup" accessibilityLabel="If you don't pick up, stop after" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
                {RING_MINUTES.map((m) => <Chip key={m} p={p} role="radio" label={m === 1 ? '1 minute' : `${m} minutes`} selected={minutes === m} onPress={() => setMinutes(m)} />)}
              </View>
            </View>
          ) : null}
          {popsUp && pill ? (
            <>
              <T p={p} v="headline" accessibilityRole="header">What it shows</T>
              <Choices label="What it shows">
                <Choice p={p} role="radio" label="Only “Reminder”" detail="Nobody else can tell what it is for" selected={!showsPill} onPress={() => setShowsPill(false)} />
                <Choice p={p} role="radio" label="Today’s pill" detail="The pill and the day of your pack, on the lock screen too" selected={showsPill} onPress={() => setShowsPill(true)} />
              </Choices>
            </>
          ) : null}
          <TileButton p={p} label="Try it" accessibilityLabel="Try the reminder" onPress={() => void tryIt()} />
          <T p={p} v="callout" c="ink2">
            {popsUp
              ? 'Picking up your phone, unlocking it or pressing a volume button stops the beeps. The pill is only marked when you tap the button. It follows your alarm volume, and stays quiet on silent or Do Not Disturb.'
              : 'It follows your phone’s notification volume, and stays quiet on silent or Do Not Disturb.'}
          </T>
        </>
      ) : null}
    </Step>
  );
}
