import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DAY_SCALE } from '@/components/marks';
import { PeriodMark } from '@/components/period-mark';
import { PillDot } from '@/components/pill-picture';
import { Card, Icon, Press, T } from '@/components/ui';
import { getCalendarData } from '@/data/logs';
import { getActivePill, getFirstDose, getPillRanges, type ActivePill } from '@/data/pill';
import { getPeriods } from '@/data/profile';
import type { Db } from '@/db/client';
import { useDb, useProfile } from '@/db/provider';
import { dayMarks, monthWeeks, type DayMarks, type DoseMark } from '@/domain/calendar';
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

/** The records behind the marks of one month, read together. */
type Data = {
  /** The first day of the month they were read for. */
  from: string;
  pill: ActivePill | null;
  trackedFrom: string | null;
  periods: Awaited<ReturnType<typeof getPeriods>>;
  pillRanges: { from: string; to: string }[];
  logs: Awaited<ReturnType<typeof getCalendarData>>;
};

async function read(db: Db, from: string, to: string): Promise<Data> {
  const pill = await getActivePill(db);
  const [trackedFrom, periods, pillRanges, logs] = await Promise.all([pill ? getFirstDose(db, pill) : null, getPeriods(db), getPillRanges(db, toYmd(new Date())), getCalendarData(db, from, to)]);
  return { from, pill, trackedFrom, periods, pillRanges, logs };
}

const NO_MARKS: DayMarks = { dose: null, bleed: null };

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
  const [data, setData] = useState<Data | null>(null);

  const weeks = useMemo(() => monthWeeks(cursor.year, cursor.month), [cursor]);
  const from = weeks[0].find((d) => d) as string;
  const to = [...weeks[weeks.length - 1]].reverse().find((d) => d) as string;

  useFocusEffect(useCallback(() => {
    let current = true;
    void read(db, from, to).then((next) => { if (current) setData(next); });
    return () => { current = false; };
  }, [db, from, to]));

  const pill = data?.pill ?? null;
  const periodsList = data?.periods ?? [];
  const schedule = pill?.schedule ?? null;
  const starts = periodsList.map((x) => x.startDate);
  const last = periodsList.length ? periodsList[periodsList.length - 1] : null;
  const phase = todayPhase({ schedule, lastPeriodStart: last?.startDate ?? null, periodLength: last?.lengthDays ?? profile?.periodLength ?? null, today });
  const p = usePalette(phase);
  const prediction = schedule ? null : predictNext(starts, profile?.cycleLength ?? null, profile?.irregular ?? false, { answers: Object.fromEntries(periodsList.map((x) => [x.startDate, x.gapAnswer])), pill: data?.pillRanges ?? [] });
  // The month turns at once. Its marks wait for its own records, because a pill not read yet would look missed.
  const ctx = data?.from === from ? { today, schedule, doses: data.logs.doses, periods: periodsList, bleedingDays: data.logs.bleedingDays, prediction, defaultPeriodLength: profile?.periodLength ?? 5, trackedFrom: data.trackedFrom } : null;

  const shift = (n: number) => setCursor((c) => {
    const d = new Date(c.year, c.month + n, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const title = new Date(cursor.year, cursor.month, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });
  const nav = (icon: 'back' | 'next', label: string, n: number) => (
    <Press onPress={() => shift(n)} accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: radius.full, backgroundColor: p.tile, alignItems: 'center', justifyContent: 'center' }}>
      <Icon p={p} name={icon} size={24} />
    </Press>
  );

  return (
    <Animated.View style={{ flex: 1, backgroundColor: p.bg, transitionProperty: 'backgroundColor', transitionDuration: reduceMotion ? 150 : 600, transitionTimingFunction: 'ease-in-out' }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ padding: space.screen, gap: space.md, paddingBottom: 120 }}>
          <T p={p} v="title" accessibilityRole="header">Calendar</T>
          <Card p={p} style={{ gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              {nav('back', 'Previous month', -1)}
              <T p={p} v="bodyStrong" accessibilityRole="header" accessibilityLiveRegion="polite" style={{ flex: 1, textAlign: 'center' }}>{title}</T>
              {nav('next', 'Next month', 1)}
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
                  const m = ctx ? dayMarks(ymd, ctx) : NO_MARKS;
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
                        style={{ alignSelf: 'stretch', minHeight: 52, borderRadius: radius.input, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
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
          {data ? <Legend p={p} look={pill ? lookOf(pill.brand) : null} /> : null}
          {schedule ? <T p={p} v="callout" c="ink2">On the pill, a bleed is expected during the break.</T> : null}
          {data ? <T p={p} v="callout" c="ink2">Tap a day to log it.</T> : null}
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}
