import { SymbolView } from 'expo-symbols';
import { useColorScheme, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import type { Bead } from '@/domain/ring';
import { radius, space, type Palette } from '@/theme';
import { palettes } from '@/theme/palette';

import { Droplet } from './marks';
import { T } from './ui';

const TODAY = 28;

function Mark({ bead, p, size, angle }: { bead: Bead; p: Palette; size: number; angle: number }) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  // Each day keeps the colour the app had, or will have, on that day.
  const own = palettes[bead.phase][scheme];
  if (bead.kind === 'bleed' || bead.kind === 'expected') return <Droplet p={p} mark={bead.kind === 'bleed' ? 'logged' : 'expected'} size={size * 0.85} />;
  if (bead.kind === 'break') return <View style={{ width: size, height: 3, borderRadius: 2, backgroundColor: own.cta, transform: [{ rotate: `${angle + 90}deg` }] }} />;
  if (bead.kind === 'missed') return <View style={{ width: size, height: size, borderRadius: size, borderWidth: 2.5, borderColor: p.signal }} />;
  if (bead.kind === 'plain') return <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: own.line }} />;
  const d = bead.kind === 'past' ? size * 0.7 : size;
  return <View style={{ width: d, height: d, borderRadius: d, backgroundColor: own.cta }} />;
}

/** Today's bead. With a pill to take it is an open ring, which fills with a check mark once the pill is taken. */
function TodayBead({ bead, p, pillDue }: { bead: Bead; p: Palette; pillDue: boolean }) {
  const reduceMotion = useReducedMotion();
  const missed = bead.kind === 'missed';
  const open = missed || (pillDue && bead.kind !== 'taken');
  const color = missed ? p.signal : bead.kind === 'bleed' ? p.bleed : p.cta;
  return (
    <Animated.View
      style={{
        width: TODAY,
        height: TODAY,
        borderRadius: radius.full,
        borderWidth: 3.5,
        borderColor: color,
        backgroundColor: open ? p.card : color,
        alignItems: 'center',
        justifyContent: 'center',
        transitionProperty: 'backgroundColor',
        transitionDuration: reduceMotion ? 150 : 300,
        transitionTimingFunction: 'ease-out',
      }}>
      {bead.kind === 'taken' ? <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={16} tintColor={p.onCta} /> : null}
      {missed ? <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={14} tintColor={p.signal} /> : null}
    </Animated.View>
  );
}

/**
 * Where today sits in the pack or cycle: one bead per day, clockwise from the top, like a dial pill pack.
 * It shows position, never a score. The words sit inside; at large text sizes they move above the ring.
 */
export function DayRing({ p, beads, pillDue, ringLabel, date, day, of, lines }: { p: Palette; beads: readonly Bead[]; pillDue: boolean; ringLabel: string; date: string; day: number; of: string; lines: readonly string[] }) {
  const { width, fontScale } = useWindowDimensions();
  const inside = fontScale <= 1.2;
  const size = Math.min(width - space.screen * 2, inside ? 312 : 220);
  const r = (size - TODAY) / 2;
  const bead = Math.min(16, ((2 * Math.PI * r) / beads.length) * 0.55);
  const words = (
    <View style={{ alignItems: inside ? 'center' : 'flex-start', gap: space.xxs }}>
      <T p={p} v="caption" c="ink2">{date}</T>
      <View accessible accessibilityRole="header" accessibilityLabel={`Day ${day} ${of}`} style={{ alignItems: inside ? 'center' : 'flex-start' }}>
        <T p={p} v="display" maxFontSizeMultiplier={1.4}>Day {day}</T>
        <T p={p} v="bodyStrong">{of}</T>
      </View>
      <View style={{ marginTop: space.xxs, alignItems: inside ? 'center' : 'flex-start' }}>
        {lines.map((l) => <T key={l} p={p} v="callout" c="ink2" style={{ textAlign: inside ? 'center' : 'auto' }}>{l}</T>)}
      </View>
    </View>
  );
  return (
    <View style={{ alignItems: inside ? 'center' : 'stretch', gap: space.md, paddingVertical: space.xs }}>
      {inside ? null : words}
      <View style={{ width: size, height: size, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
        <View accessible accessibilityRole="image" accessibilityLabel={ringLabel} style={{ position: 'absolute', width: size, height: size }}>
          {beads.map((b, i) => {
            const angle = ((i + 0.5) / beads.length) * 360 - 90;
            const rad = (angle * Math.PI) / 180;
            return (
              <View key={i} style={{ position: 'absolute', left: size / 2 + r * Math.cos(rad) - TODAY / 2, top: size / 2 + r * Math.sin(rad) - TODAY / 2, width: TODAY, height: TODAY, alignItems: 'center', justifyContent: 'center' }}>
                {b.today ? <TodayBead bead={b} p={p} pillDue={pillDue} /> : <Mark bead={b} p={p} size={bead} angle={angle} />}
              </View>
            );
          })}
        </View>
        {inside ? <View style={{ maxWidth: size - TODAY * 2 - space.md }}>{words}</View> : null}
      </View>
    </View>
  );
}
