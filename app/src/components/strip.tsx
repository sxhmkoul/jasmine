import { Image, useWindowDimensions, View } from 'react-native';

import { parseYmd } from '@/domain/dates';
import type { Look } from '@/domain/pills';
import { space, type Palette } from '@/theme';

import { Press, T } from './ui';

/** Pictures of one pocket, made to repeat without a seam (design/pill-art). */
const ART = {
  yellow: {
    full: require('@/assets/images/pack/amber-full.png'),
    empty: require('@/assets/images/pack/amber-empty.png'),
    foil: require('@/assets/images/pack/amber-foil.png'),
    edge: '#A9742A',
  },
  white: {
    full: require('@/assets/images/pack/silver-full.png'),
    empty: require('@/assets/images/pack/silver-empty.png'),
    foil: require('@/assets/images/pack/silver-foil.png'),
    edge: '#A3A8AB',
  },
};

/** Packs larger than this have no drawing: they come as several blisters, and the rows would not fit the card. */
export const MAX_POCKETS = 35;

/** Seven to a row like most packs, or fewer when that fills every row. */
function columns(count: number): number {
  return [7, 6, 5].find((n) => count % n === 0) ?? 7;
}

/**
 * The pack in use, drawn as the real thing. A full pocket holds a pill; an empty one shows the day it was taken.
 * `emptied` has one entry per pocket. `todaySlot` rings the pocket today's pill came from.
 */
export function Strip({ p, look, emptied, todaySlot, onFull, onEmpty }: {
  p: Palette;
  look: Look;
  emptied: readonly (string | null)[];
  todaySlot: number | null;
  /** Null when no pill is due, so a full pocket cannot be chosen. */
  onFull: ((slot: number) => void) | null;
  onEmpty: (date: string) => void;
}) {
  const { width } = useWindowDimensions();
  const art = ART[look];
  const cols = columns(emptied.length);
  // Whole points, so no hairline of background shows between two pictures. 44 on a phone 360 wide.
  const cell = Math.min(56, Math.floor((width - 2 * space.screen - 2 * space.xxs) / cols));
  const blanks = (cols - (emptied.length % cols)) % cols;
  const size = { width: cell, height: cell };
  return (
    <View style={{ width: cell * cols, flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center', borderRadius: 16, overflow: 'hidden', backgroundColor: art.edge }}>
      {emptied.map((date, i) => {
        const slot = i + 1;
        const day = date ? parseYmd(date) : null;
        return (
          <Press
            key={slot}
            disabled={!date && !onFull}
            onPress={() => (date ? onEmpty(date) : onFull?.(slot))}
            accessibilityLabel={day ? `Pocket ${slot}, taken ${day.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}` : `Pocket ${slot}, full`}
            accessibilityHint={date ? 'Opens that day' : onFull ? 'Marks today’s pill as taken from this pocket' : undefined}
            style={[size, { borderRadius: cell / 2, alignItems: 'center', justifyContent: 'center' }]}>
            <Image source={date ? art.empty : art.full} style={[size, { position: 'absolute' }]} fadeDuration={0} />
            {day ? <T p={p} v="caption" maxFontSizeMultiplier={1.2} style={{ color: '#FFFFFF' }}>{day.getDate()}</T> : null}
            {slot === todaySlot ? <View style={{ position: 'absolute', width: cell - 6, height: cell - 6, borderRadius: cell, borderWidth: 2.5, borderColor: '#FFFFFF' }} /> : null}
          </Press>
        );
      })}
      {Array.from({ length: blanks }, (_, i) => <Image key={`blank-${i}`} source={art.foil} style={size} fadeDuration={0} />)}
    </View>
  );
}
