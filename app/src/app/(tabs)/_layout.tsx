import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { allo } from '@/theme';
import { palettes } from '@/theme/palette';

/** The platform's native tab bar: floating glass on iOS 26, docked and solid on Android. */
export default function TabsLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const p = palettes.still[scheme];
  const label = { ...allo(600), fontSize: 11 };
  return (
    <NativeTabs
      backgroundColor={p.card}
      indicatorColor={p.chip}
      tintColor={p.cta}
      labelStyle={{ default: { ...label, color: p.ink2 }, selected: { ...label, color: p.ink } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'calendar.badge.clock', selected: 'calendar.badge.clock' }} md="today" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="calendar">
        <NativeTabs.Trigger.Label>Calendar</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="insights">
        <NativeTabs.Trigger.Label>Insights</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.xyaxis.line" md="monitoring" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gearshape" md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
