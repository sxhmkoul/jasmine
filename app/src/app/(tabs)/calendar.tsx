import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DAY_SCALE } from '@/components/marks';
import { PeriodMark } from '@/components/period-mark';
import { PillDot } from '@/components/pill-picture';
import { Card, Press, T } from '@/components/ui';
import { getCalendarData } from '@/data/logs';
import { getActivePill, getFirstDose, getPillRanges, type ActivePill } from '@/data/pill';
import { getPeriods } from '@/data/profile';
import { useDb, useProfile } from '@/db/provider';
import { dayMarks, monthWeeks, type DoseMark } from '@/domain/calendar';
import { predictNext } from '@/domain/cycle';
import { parseYmd, toYmd } from '@/domain/dates';
import { todayPhase } from '@/domain/phase';
import { lookOf, type Look } from '@/domain/pills';
import { radius, space, usePalette, type Palette } from '@/theme';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const FULL = { weekday: 'long', month: 'long', day: 'numeric' } as const;
const DOSE_LABEL = { taken: 'pill taken', missed: 'pill missed', break: 'break day' } as const;
const BLEED_LABEL = { logged: 'bleeding', expected: 'bleeding expected' } as const;

function DoseGlyph({ p, mark, look }: { p: Palette; mark: Exclude<DoseMark, null>; look: Look }) {
  // On a white card a pale pill needs an outline at this size.
  if (mark === 'taken') return <View style={{ borderRadius: 8, borderWidth: 1, borderColor: p.ink2, width: 14, height: 14, alignItems: 'center', justifyContent: 'center' }}><PillDot look={look} size={12} /></View>;
  if (mark === 'missed') return <View style={{ width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: p.signal }} />;
  return <View style={{ width: 9, height: 2, borderRadius: 1, backgroundColor: p.ink2 }} />;
}

function Legend({ p, look }: { p: Palette; /** Null when there is no pill. */ look: Look | null }) {
  const items: { glyph: React.ReactNode; label: string }[] = [
    ...(look
      ? [
          { glyph: <DoseGlyph p={p} mark="taken" look={look} />, label: 'Pill taken' },
          { glyph: <DoseGlyph p={p} mark="missed" look={look} />, label: 'Missed' },
          { glyph: <DoseGlyph p={p} mark="break" look={look} />, label: 'Break' },
        ]
      : []),
    { glyph: <PeriodMark p={p} />, label: 'Period' },
    ...(look ? [] : [{ glyph: <PeriodMark p={p} mark="expected" />, label: 'Expected' }]),
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, rowGap: space.xs }}>
      {items.map((i) => (
        <View key={i.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 16, alignItems: 'center' }}>{i.glyph}</View>
          <T p={p} v="caption" c="ink2">{i.label}</T>
        </View>
      ))}
    </View>
  );
}

export default function Calendar() {
  const db = useDb();
  const { fontScale } = useWindowDimensions();
  const circle = 32 * Math.min(Math.max(fontScale, 1), 1.2);
  const router = useRouter();
  const { profile } = useProfile();
  const reduceMotion = useReducedMotion();
  const today = toYmd(new Date());
  const [cursor, setCursor] = useState(() => {
    const d = parseYmd(today);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [pill, setPill] = useState<ActivePill | null>(null);
  const [periodsList, setPeriodsList] = useState<Awaited<ReturnType<typeof getPeriods>>>([]);
  const [pillRanges, setPillRanges] = useState<{ from: string; to: string }[]>([]);
  const [trackedFrom, setTrackedFrom] = useState<string | null>(null);
  const [data, setData] = useState<Awaited<ReturnType<typeof getCalendarData>>>({ doses: new Map(), bleedingDays: new Set() });

  const weeks = useMemo(() => monthWeeks(cursor.year, cursor.month), [cursor]);
  const from = weeks[0].find((d) => d) as string;
  const to = [...weeks[weeks.length - 1]].reverse().find((d) => d) as string;

  const load = useCallback(async () => {
    const active = await getActivePill(db);
    setTrackedFrom(active ? await getFirstDose(db, active) : null);
    setPill(active);
    setPeriodsList(await getPeriods(db));
    setPillRanges(await getPillRanges(db, toYmd(new Date())));
    setData(await getCalendarData(db, from, to));
  }, [db, from, to]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const schedule = pill?.schedule ?? null;
  const starts = periodsList.map((x) => x.startDate);
  const last = periodsList.length ? periodsList[periodsList.length - 1] : null;
  const phase = todayPhase({ schedule, lastPeriodStart: last?.startDate ?? null, periodLength: last?.lengthDays ?? profile?.periodLength ?? null, today });
  const p = usePalette(phase);
  const prediction = useMemo(() => (schedule ? null : predictNext(starts, profile?.cycleLength ?? null, profile?.irregular ?? false, { answers: Object.fromEntries(periodsList.map((x) => [x.startDate, x.gapAnswer])), pill: pillRanges })), [schedule, starts, periodsList, pillRanges, profile]);
  const ctx = { today, schedule, doses: data.doses, periods: periodsList, bleedingDays: data.bleedingDays, prediction, defaultPeriodLength: profile?.periodLength ?? 5, trackedFrom };

  const shift = (n: number) => setCursor((c) => {
    const d = new Date(c.year, c.month + n, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const title = new Date(cursor.year, cursor.month, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });
  const nav = (text: string, label: string, n: number) => (
    <Press onPress={() => shift(n)} accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: radius.full, backgroundColor: p.tile, alignItems: 'center', justifyContent: 'center' }}>
      <T p={p} v="headline" maxFontSizeMultiplier={DAY_SCALE}>{text}</T>
    </Press>
  );

  return (
    <Animated.View style={{ flex: 1, backgroundColor: p.bg, transitionProperty: 'backgroundColor', transitionDuration: reduceMotion ? 150 : 600, transitionTimingFunction: 'ease-in-out' }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ padding: space.screen, gap: space.md, paddingBottom: 120 }}>
          <T p={p} v="title" accessibilityRole="header">Calendar</T>
          <Card p={p} style={{ gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              {nav('‹', 'Previous month', -1)}
              <T p={p} v="bodyStrong" accessibilityRole="header" accessibilityLiveRegion="polite" style={{ flex: 1, textAlign: 'center' }}>{title}</T>
              {nav('›', 'Next month', 1)}
            </View>
            <View style={{ flexDirection: 'row' }}>
              {WEEKDAYS.map((d, i) => (
                <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                  <T p={p} v="caption" c="ink2" maxFontSizeMultiplier={DAY_SCALE}>{d}</T>
                </View>
              ))}
            </View>
            {weeks.map((week, r) => (
              <View key={r} style={{ flexDirection: 'row' }}>
                {week.map((ymd, i) => {
                  if (!ymd) return <View key={i} style={{ flex: 1, height: 52 }} />;
                  const m = dayMarks(ymd, ctx);
                  const isToday = ymd === today;
                  const future = ymd > today;
                  const label = [parseYmd(ymd).toLocaleDateString([], FULL), isToday ? 'today' : null, m.dose ? DOSE_LABEL[m.dose] : null, m.bleed ? BLEED_LABEL[m.bleed] : null].filter(Boolean).join(', ');
                  return (
                    <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                      <Press
                        disabled={future}
                        onPress={() => router.push({ pathname: '/day', params: { date: ymd } })}
                        accessibilityLabel={label}
                        accessibilityState={{ disabled: future }}
                        style={{ alignSelf: 'stretch', minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                        <View style={{ width: circle, height: circle, borderRadius: circle, alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? p.cta : 'transparent' }}>
                          <T p={p} v="callout" maxFontSizeMultiplier={DAY_SCALE} c={isToday ? 'onCta' : future ? 'ink2' : 'ink'} style={{ fontWeight: isToday ? '700' : '400' }}>{parseYmd(ymd).getDate()}</T>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 15 }}>
                          {m.dose ? <DoseGlyph p={p} mark={m.dose} look={lookOf(pill?.brand ?? null)} /> : null}
                          {m.bleed ? <PeriodMark p={p} mark={m.bleed} /> : null}
                        </View>
                      </Press>
                    </View>
                  );
                })}
              </View>
            ))}
          </Card>
          <Legend p={p} look={pill ? lookOf(pill.brand) : null} />
          {schedule ? <T p={p} v="callout" c="ink2">On the pill, a bleed is expected during the break.</T> : null}
          <T p={p} v="callout" c="ink2">Tap a day to log it.</T>
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}
