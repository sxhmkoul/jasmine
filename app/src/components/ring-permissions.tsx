import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { askToRingOnTime, ringsOnTime } from '@/notifications';
import { askToPopUp, canPopUp, mayPopUp } from '@/ring';
import { space, type Palette } from '@/theme';

import { Card, T, TileButton } from './ui';

function Ask({ p, title, why, onAllow }: { p: Palette; title: string; why: string; onAllow: () => void }) {
  return (
    <Card p={p} style={{ gap: space.sm }}>
      <View>
        <T p={p} v="bodyStrong">{title}</T>
        <T p={p} v="callout" c="ink2">{why}</T>
      </View>
      <TileButton p={p} label="Allow" accessibilityLabel={`Allow: ${title}`} onPress={onAllow} />
    </Card>
  );
}

/** The two Android settings the reminder needs, each shown only while it is off. */
export function RingPermissions({ p, beeps }: { p: Palette; /** It is set to the watch beep, which goes on and pops up. */ beeps: boolean }) {
  const [onTime, setOnTime] = useState(true);
  const [popUp, setPopUp] = useState(true);

  useEffect(() => {
    const read = () => {
      void ringsOnTime().then(setOnTime);
      setPopUp(mayPopUp());
    };
    read();
    // The settings open outside the app.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') read(); });
    return () => sub.remove();
  }, []);

  const goesOn = beeps && canPopUp;
  return (
    <>
      {onTime ? null : (
        <Ask
          p={p}
          title={goesOn ? 'Ring on time, and keep beeping' : 'Ring on time'}
          why={goesOn ? 'Until you allow “Alarms & reminders” for Jasmine, the reminder can come late and beeps for only 8 seconds.' : 'Your phone may hold the reminder back to save battery. Allow “Alarms & reminders” for Jasmine to ring at the exact minute.'}
          onAllow={() => void askToRingOnTime().then(setOnTime)}
        />
      )}
      {goesOn && !popUp ? <Ask p={p} title="Pop up over the lock screen" why="Without this the reminder still beeps, but shows only as a notification." onAllow={askToPopUp} /> : null}
    </>
  );
}
