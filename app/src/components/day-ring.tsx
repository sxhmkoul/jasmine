import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import { useColorScheme, useWindowDimensions, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { parseYmd } from '@/domain/dates';
import type { Look } from '@/domain/pills';
import { beadAt, beadText, onBeads, type Bead } from '@/domain/ring';
import { radius, space, type Palette } from '@/theme';
import { palettes } from '@/theme/palette';

import { PeriodMark } from './period-mark';
import { PillDot } from './pill-picture';
import { T } from './ui';

/** The box each bead sits in: as wide as today's bead with a pill in it. */
const BOX = 38;
/** Holding the ring this long starts sliding along it. Shorter touches are taps, and a moving finger scrolls the page. */
const HOLD_MS = 220;

function Mark({ bead, p, size, look, angle }: { bead: Bead; p: Palette; size: number; look: Look; angle: number }) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  // Each day keeps the colour the app had, or will have, on that day.
  const own = palettes[bead.phase][scheme];
  const dot = Math.min(16, size);
  if (bead.kind === 'taken') return <PillDot look={look} size={size} />;
  if (bead.kind === 'bleed' || bead.kind === 'expected') return <PeriodMark p={p} mark={bead.kind === 'bleed' ? 'logged' : 'expected'} size={Math.min(24, size * 1.05)} />;
  if (bead.kind === 'break') return <View style={{ width: dot, height: 3, borderRadius: 2, backgroundColor: own.cta, transform: [{ rotate: `${angle + 90}deg` }] }} />;
  if (bead.kind === 'missed') return <View style={{ width: size * 0.87, height: size * 0.87, borderRadius: size, borderWidth: 2.5, borderColor: p.signal }} />;
  if (bead.kind === 'plain') return <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: own.line }} />;
  return <View style={{ width: dot * 0.7, height: dot * 0.7, borderRadius: dot, backgroundColor: own.cta }} />;
}

/** Today on a pill day: an open ring, which the pill drops into once it is taken. */
function PillToday({ bead, p, size, look }: { bead: Bead; p: Palette; size: number; look: Look }) {
  const reduceMotion = useReducedMotion();
  const taken = bead.kind === 'taken';
  const missed = bead.kind === 'missed';
  return (
    <View style={{ width: size, height: size, borderRadius: radius.full, borderWidth: 3, borderColor: missed ? p.signal : p.cta, backgroundColor: p.card, alignItems: 'center', justifyContent: 'center' }}>
      {missed ? (
        <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={size * 0.45} tintColor={p.signal} />
      ) : (
        <Animated.View
          style={{
            opacity: taken ? 1 : 0,
            transform: [{ scale: taken || reduceMotion ? 1 : 1.35 }],
            transitionProperty: ['opacity', 'transform'],
            transitionDuration: reduceMotion ? 150 : 300,
            transitionTimingFunction: 'ease-out',
          }}>
          <PillDot look={look} size={size * 0.71} />
        </Animated.View>
      )}
    </View>
  );
}

/**
 * Where today sits in the pack or cycle: one bead per day, clockwise from the top, like a dial pill pack. A pill taken is
 * drawn as the pill. It shows position, never a score. The words sit inside; at large text sizes they move above the ring.
 * A tap opens a day. Beads are closer together than a fingertip, so holding the ring and sliding shows each day in words
 * first, and lifting the finger opens the one shown.
 */
export function DayRing({ p, beads, look, pillDay, ringLabel, today, date, day, of, lines, onOpen }: {
  p: Palette;
  beads: readonly Bead[];
  look: Look;
  /** Today has a pill, taken or not. */
  pillDay: boolean;
  ringLabel: string;
  today: string;
  date: string;
  day: number;
  of: string;
  lines: readonly string[];
  /** Opens a day that has come. Not called for days still to come. */
  onOpen: (date: string) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const inside = fontScale <= 1.2;
  const size = Math.min(width - space.screen * 2, inside ? 312 : 240);
  const r = (size - BOX) / 2;
  const gap = (2 * Math.PI * r) / beads.length;
  const pill = Math.min(23, gap * 0.75);
  const now = Math.max(0, beads.findIndex((b) => b.today));
  const todaySize = pillDay || beads[now]?.kind === 'bleed' ? Math.min(BOX, gap * 1.24) : 28;
  const canOpen = beads.every((b) => b.date !== null);

  /** The bead under the finger, and whether the words show it instead of today. */
  const [pick, setPick] = useState<number | null>(null);
  const [sliding, setSliding] = useState(false);
  const under = useRef<number | null>(null);
  const slides = useRef(false);
  /** The bead a screen reader is on. */
  const [reading, setReading] = useState<number | null>(null);

  const point = (i: number | null) => {
    under.current = i;
    setPick(i);
  };
  const open = (i: number | null) => {
    const d = i === null ? null : beads[i].date;
    if (d !== null && d <= today) onOpen(d);
  };
  const touch = (e: { x: number; y: number }) => point(onBeads(size, e.x, e.y) ? beadAt(beads.length, size, e.x, e.y) : null);
  const end = () => {
    point(null);
    slides.current = false;
    setSliding(false);
  };

  const slide = usePanGesture({
    disableReanimated: true,
    enabled: canOpen,
    activateAfterLongPress: HOLD_MS,
    onActivate: (e) => {
      // The held tap has been cancelled by now, which cleared the bead.
      touch(e);
      if (under.current === null) return;
      slides.current = true;
      setSliding(true);
      void Haptics.selectionAsync();
    },
    onUpdate: (e) => {
      if (under.current === null) return;
      const i = beadAt(beads.length, size, e.x, e.y);
      if (i === under.current) return;
      point(i);
      void Haptics.selectionAsync();
    },
    onDeactivate: (e) => {
      if (!e.canceled) open(under.current);
      end();
    },
  });
  const tap = useTapGesture({
    disableReanimated: true,
    enabled: canOpen,
    onBegin: touch,
    onActivate: () => open(under.current),
    onFinalize: () => {
      if (!slides.current) end();
    },
  });
  const gesture = useExclusiveGestures(slide, tap);

  const shown = sliding && pick !== null ? beads[pick] : null;
  const say = (b: Bead) => parseYmd(b.date!).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  const words = {
    date: shown ? say(shown) : date,
    day: shown ? pick! + 1 : day,
    lines: shown ? [beadText(shown, today)] : lines,
  };
  const align = inside ? 'center' : 'flex-start';
  const text = (
    <View style={{ alignItems: align, gap: space.xxs }}>
      <T p={p} v="caption" c="ink2">{words.date}</T>
      <View accessible accessibilityRole="header" accessibilityLabel={`Day ${day} ${of}`} style={{ alignItems: align }}>
        <T p={p} v="display" maxFontSizeMultiplier={1.4}>Day {words.day}</T>
        <T p={p} v="bodyStrong">{of}</T>
      </View>
      <View style={{ marginTop: space.xxs, alignItems: align }}>
        {words.lines.map((l) => <T key={l} p={p} v="callout" c="ink2" style={{ textAlign: inside ? 'center' : 'auto' }}>{l}</T>)}
      </View>
    </View>
  );

  const at = reading ?? now;
  const move = (n: number) => setReading(Math.min(beads.length - 1, Math.max(0, at + n)));
  const spoken = canOpen
    ? {
        accessibilityRole: 'adjustable' as const,
        accessibilityHint: 'Swipe up or down to choose a day, then double tap to open it',
        accessibilityValue: { text: `Day ${at + 1}, ${say(beads[at])}, ${beadText(beads[at], today)}` },
        accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }],
        onAccessibilityAction: (e: { nativeEvent: { actionName: string } }) => {
          const { actionName } = e.nativeEvent;
          if (actionName === 'activate') open(at);
          else move(actionName === 'increment' ? 1 : -1);
        },
      }
    : { accessibilityRole: 'image' as const };

  return (
    <View style={{ alignItems: inside ? 'center' : 'stretch', gap: space.md, paddingVertical: space.xs }}>
      {inside ? null : text}
      <GestureDetector gesture={gesture}>
        <View style={{ width: size, height: size, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
          <View accessible accessibilityLabel={ringLabel} {...spoken} style={{ position: 'absolute', width: size, height: size }}>
            {beads.map((b, i) => {
              const angle = ((i + 0.5) / beads.length) * 360 - 90;
              const rad = (angle * Math.PI) / 180;
              const box = { position: 'absolute', left: size / 2 + r * Math.cos(rad) - BOX / 2, top: size / 2 + r * Math.sin(rad) - BOX / 2, width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' } as const;
              return (
                <View key={i} style={box}>
                  {!b.today ? (
                    <Mark bead={b} p={p} size={pill} look={look} angle={angle} />
                  ) : pillDay ? (
                    <PillToday bead={b} p={p} size={todaySize} look={look} />
                  ) : b.kind === 'bleed' ? (
                    <View style={{ width: todaySize, height: todaySize, borderRadius: radius.full, borderWidth: 3, borderColor: p.cta, backgroundColor: p.card, alignItems: 'center', justifyContent: 'center' }}>
                      <PeriodMark p={p} size={todaySize * 0.6} />
                    </View>
                  ) : (
                    <View style={{ width: todaySize, height: todaySize, borderRadius: radius.full, backgroundColor: p.cta }} />
                  )}
                  {i === pick ? <View style={{ position: 'absolute', width: b.today ? todaySize + 8 : pill + 12, height: b.today ? todaySize + 8 : pill + 12, borderRadius: radius.full, borderWidth: 2.5, borderColor: p.ink }} /> : null}
                </View>
              );
            })}
          </View>
          {inside ? <View style={{ maxWidth: size - BOX * 2 - space.md }}>{text}</View> : null}
        </View>
      </GestureDetector>
      {canOpen ? <T p={p} v="caption" c="ink2" accessible={false} importantForAccessibility="no" style={{ textAlign: 'center' }}>Tap a day to open it, or hold and slide</T> : null}
    </View>
  );
}
