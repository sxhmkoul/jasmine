import { Image, useColorScheme, View } from 'react-native';

import { useProfile } from '@/db/provider';
import type { BleedMark } from '@/domain/calendar';
import type { Palette } from '@/theme';

export type PeriodLook = 'drop' | 'rose';

/** Pictures of a period day (design/pill-art/mark.js). The dark ones are brighter, so they stand out from a dark page. */
const BIG = {
  drop: { light: require('@/assets/images/period/drop.png'), dark: require('@/assets/images/period/drop-dark.png') },
  rose: { light: require('@/assets/images/period/rose.png'), dark: require('@/assets/images/period/rose-dark.png') },
};
const SMALL = {
  drop: { light: require('@/assets/images/period/drop-small.png'), dark: require('@/assets/images/period/drop-small-dark.png') },
  rose: { light: require('@/assets/images/period/rose-small.png'), dark: require('@/assets/images/period/rose-small-dark.png') },
};
/** The small pictures are sharp up to this many points. */
const SMALL_UP_TO = 24;
/** A rose fills its box and a drop is slim, so at one size the rose would look bigger. */
const ROSE = 0.85;

/** The drop or the rose at any size. Always next to words, or inside something that says what it is. */
export function PeriodPicture({ look, size }: { look: PeriodLook; size: number }) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return <Image source={(size > SMALL_UP_TO ? BIG : SMALL)[look][scheme]} style={{ width: size, height: size }} fadeDuration={0} accessible={false} />;
}

/** Bleeding on one day: the picture chosen in Settings once it is logged, and only a dashed outline while it is expected. */
export function PeriodMark({ p, mark = 'logged', size = 15 }: { p: Palette; mark?: Exclude<BleedMark, null>; size?: number }) {
  const { profile } = useProfile();
  const look = profile?.periodLook ?? 'drop';
  if (mark === 'logged') return <PeriodPicture look={look} size={look === 'rose' ? size * ROSE : size} />;
  const box = size * 0.7;
  return (
    <View
      style={{
        width: box,
        height: box,
        borderRadius: box / 2 + 0.5,
        borderTopRightRadius: look === 'drop' ? 0 : box / 2 + 0.5,
        transform: [{ rotate: '-45deg' }],
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: p.bleed,
      }}
    />
  );
}

/** One to three of the picture in a row, for the amount of flow. */
export function PeriodMarks({ p, count, size }: { p: Palette; count: number; size: number }) {
  const { profile } = useProfile();
  // A drop has room at its sides, so drops move closer. Roses would run into each other.
  const between = profile?.periodLook === 'rose' ? 1 : -size * 0.28;
  return (
    <View style={{ flexDirection: 'row' }}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ marginLeft: i ? between : 0 }}><PeriodMark p={p} size={size} /></View>
      ))}
    </View>
  );
}
