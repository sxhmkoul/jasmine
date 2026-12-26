import { View } from 'react-native';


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
