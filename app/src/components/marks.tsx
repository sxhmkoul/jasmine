import { View } from 'react-native';

import type { BleedMark } from '@/domain/calendar';
import type { Palette } from '@/theme';

/** The app's mark: a ring of beads with one larger, as in the app icon (scripts/make-icon.mjs). */
export function RingMark({ color, size }: { color: string; size: number }) {
  const r = size * 0.4;
  return (
    <View style={{ width: size, height: size }}>
      {Array.from({ length: 8 }, (_, i) => {
        const a = ((i + 0.5) / 8) * 2 * Math.PI - Math.PI / 2;
        const d = r * (i === 2 ? 0.88 : 0.5);
        return <View key={i} style={{ position: 'absolute', left: size / 2 + r * Math.cos(a) - d / 2, top: size / 2 + r * Math.sin(a) - d / 2, width: d, height: d, borderRadius: d, backgroundColor: color }} />;
      })}
    </View>
  );
}

/**
 * Dates in a month grid grow with the text size only this far, because seven columns have to fit the screen.
 * Each date is also read out in full, and the day sheet shows it at any size.
 */
export const DAY_SCALE = 1.4;

/** A droplet: filled for logged bleeding, a dashed outline for expected bleeding. */
export function Droplet({ p, mark, size = 9 }: { p: Palette; mark: Exclude<BleedMark, null>; size?: number }) {
  const filled = mark === 'logged';
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2 + 0.5,
        borderTopRightRadius: 0,
        transform: [{ rotate: '-45deg' }],
        backgroundColor: filled ? p.bleed : 'transparent',
        borderWidth: filled ? 0 : 1.5,
        borderStyle: 'dashed',
        borderColor: p.bleed,
      }}
    />
  );
}
