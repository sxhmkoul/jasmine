import { View } from 'react-native';

import { space, type Palette } from '@/theme';

import { T } from './ui';

/** A fact that needs attention, marked with the same open ring as a missed day. */
export function Note({ p, children }: { p: Palette; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.xs }}>
      <View style={{ width: 16, height: 16, marginTop: 2, borderRadius: 8, borderWidth: 2.5, borderColor: p.signal }} />
      <T p={p} v="callout" style={{ flex: 1 }}>{children}</T>
    </View>
  );
}
