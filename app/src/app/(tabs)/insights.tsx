import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, T } from '@/components/ui';
import { getSymptomDays } from '@/data/logs';
import { getActivePill, getDoses, getFirstDose, getPillRanges } from '@/data/pill';
import { getPeriods } from '@/data/profile';
import { useDb, useProfile } from '@/db/provider';
import { classifyGaps } from '@/domain/cycle';
import { addDays, parseYmd, toYmd } from '@/domain/dates';
import { cycleDayOf, cycleRange, cycleRows, daysText, packDayOf, packRows, symptomRows, type CycleRow, type PackRow, type SymptomRow } from '@/domain/insights';
import { packLength } from '@/domain/pill';
import { space, usePalette, type Palette } from '@/theme';
import { useTint } from '@/use-tint';

const SHORT = { month: 'short', day: 'numeric' } as const;
const short = (ymd: string) => parseYmd(ymd).toLocaleDateString([], SHORT);
const span = (from: string, to: string | null) => `${short(from)} – ${to ? short(to) : 'today'}`;
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

type Data = { onPill: boolean; cycles: CycleRow[]; symptoms: SymptomRow[]; axis: number; packs: PackRow[] };

/** A label on the left and its value on the right, on two lines when large text needs them. */
function Line({ p, label, value }: { p: Palette; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.sm }}>
      <T p={p} v="callout" c="ink2">{label}</T>
      <T p={p} v="label">{value}</T>
    </View>
  );
}

function Cycles({ p, rows }: { p: Palette; rows: CycleRow[] }) {
  const range = cycleRange(rows);
  const longest = Math.max(28, ...rows.map((r) => r.days));
  return (
    <Card p={p} style={{ gap: space.md }}>
      <View style={{ gap: space.xxs }}>
        <T p={p} v="headline" accessibilityRole="header">Cycle length</T>
        <T p={p} v="callout" c="ink2">
          {range ? (range.min === range.max ? `${range.min} days each time.` : `Between ${range.min} and ${range.max} days.`) : 'Two finished cycles are needed to compare lengths.'}
        </T>
      </View>
      {rows.map((r) => {
        const value = r.to === null ? `Day ${r.days}` : `${r.days} days${r.counted ? '' : ' · not counted'}`;
        return (
          <View key={r.from} accessible accessibilityLabel={`${span(r.from, r.to)}: ${value}, period ${plural(r.periodDays, 'day')}`} style={{ gap: 6 }}>
            <Line p={p} label={span(r.from, r.to)} value={value} />
            <View style={{ flexDirection: 'row', gap: 2, width: `${(r.days / longest) * 100}%`, height: 10 }}>
              <View style={{ flex: r.periodDays, borderRadius: 4, backgroundColor: p.bleed }} />
              {r.days > r.periodDays ? <View style={{ flex: r.days - r.periodDays, borderRadius: 4, backgroundColor: p.chip, borderWidth: 1, borderColor: p.line, borderStyle: r.counted || r.to === null ? 'solid' : 'dashed' }} /> : null}
            </View>
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, rowGap: space.xxs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 16, height: 10, borderRadius: 4, backgroundColor: p.bleed }} />
          <T p={p} v="caption" c="ink2">Period</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 16, height: 10, borderRadius: 4, backgroundColor: p.chip, borderWidth: 1, borderColor: p.line }} />
          <T p={p} v="caption" c="ink2">Rest of the cycle</T>
        </View>
      </View>
    </Card>
  );
}

function Symptoms({ p, rows, axis, onPill }: { p: Palette; rows: SymptomRow[]; axis: number; onPill: boolean }) {
  return (
    <Card p={p} style={{ gap: space.md }}>
      <View style={{ gap: space.xxs }}>
        <T p={p} v="headline" accessibilityRole="header">Symptoms and moods</T>
        <T p={p} v="callout" c="ink2">{onPill ? 'By day of your pill pack, over the last 6 months.' : 'By day of your cycle, over the last 6 months.'}</T>
      </View>
      {rows.map((r) => {
        const value = daysText(r.days.map((d) => d.day));
        return (
          <View key={r.name} accessible accessibilityLabel={`${r.name}: logged ${r.count} times, ${value}`} style={{ gap: space.xxs }}>
            <Line p={p} label={`${r.name} · ${r.count} times`} value={value[0].toUpperCase() + value.slice(1)} />
            <View style={{ height: 14, justifyContent: 'center', marginHorizontal: 6 }}>
              <View style={{ height: 1, backgroundColor: p.line }} />
              {r.days.map((d) => {
                const size = d.count > 1 ? 13 : 9;
                return <View key={d.day} style={{ position: 'absolute', left: `${((d.day - 1) / Math.max(1, axis - 1)) * 100}%`, marginLeft: -size / 2, width: size, height: size, borderRadius: size, backgroundColor: p.cta, borderWidth: 1, borderColor: p.card }} />;
              })}
            </View>
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T p={p} v="caption" c="ink2">Day 1</T>
        <T p={p} v="caption" c="ink2">Day {axis}</T>
      </View>
      <T p={p} v="caption" c="ink2">A larger dot means it was logged on that day more than once.</T>
    </Card>
  );
}

function Pills({ p, rows }: { p: Palette; rows: PackRow[] }) {
  return (
    <Card p={p} style={{ gap: space.sm }}>
      <T p={p} v="headline" accessibilityRole="header">Pills by pack</T>
      {rows.length ? (
        rows.map((r) => (
          <View key={r.from} accessible>
            <Line p={p} label={span(r.from, r.to)} value={`${r.taken} taken${r.missed ? ` · ${r.missed} missed` : ''}`} />
          </View>
        ))
      ) : (
        <T p={p} v="callout" c="ink2">The count starts with the first pill you mark.</T>
      )}
    </Card>
  );
}

/** What the logs show, as plain counts and dates: no scores, no streaks, no comparison with other people. */
export default function Insights() {
  const db = useDb();
  const { profile } = useProfile();
  const reduceMotion = useReducedMotion();
  const p = usePalette(useTint());
  const [data, setData] = useState<Data | null>(null);

  const load = useCallback(async () => {
    const today = toYmd(new Date());
    const [pill, periods, ranges, logs] = await Promise.all([getActivePill(db), getPeriods(db), getPillRanges(db, today), getSymptomDays(db, addDays(today, -182))]);
    const starts = periods.map((x) => x.startDate);
    const answers = Object.fromEntries(periods.map((x) => [x.startDate, x.gapAnswer]));
    const gaps = classifyGaps(starts, profile?.cycleLength ?? null, profile?.irregular ?? false, { answers, pill: ranges });
    const cycles = cycleRows({ periods, gaps, pill: ranges, onPill: pill !== null, today, defaultLength: profile?.periodLength ?? 5 });
    const symptoms = symptomRows(logs, (d) => (pill ? packDayOf(pill.schedule, d) : cycleDayOf(starts, ranges, d)));
    const lastDay = Math.max(0, ...symptoms.flatMap((s) => s.days.map((d) => d.day)));
    const axis = pill ? packLength(pill.schedule) : Math.max(28, cycleRange(cycles)?.max ?? 0, lastDay);
    const packs = pill ? packRows(pill.schedule, new Map((await getDoses(db, pill.schedule.packs[0], today)).map((d) => [d.date, d.status])), today, await getFirstDose(db, pill)) : [];
    setData({ onPill: pill !== null, cycles, symptoms, axis, packs });
  }, [db, profile]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <Animated.View style={{ flex: 1, backgroundColor: p.bg, transitionProperty: 'backgroundColor', transitionDuration: reduceMotion ? 150 : 600, transitionTimingFunction: 'ease-in-out' }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ padding: space.screen, gap: space.md, paddingBottom: 120 }}>
          <T p={p} v="title" accessibilityRole="header">Insights</T>
          {data ? (
            <>
              {data.onPill ? <Pills p={p} rows={data.packs} /> : null}
              {data.cycles.length ? (
                <Cycles p={p} rows={data.cycles} />
              ) : data.onPill ? null : (
                <Card p={p} style={{ gap: space.xxs }}>
                  <T p={p} v="headline" accessibilityRole="header">Cycle length</T>
                  <T p={p} v="callout" c="ink2">Log the day your period starts, and each cycle appears here.</T>
                </Card>
              )}
              {data.symptoms.length ? (
                <Symptoms p={p} rows={data.symptoms} axis={data.axis} onPill={data.onPill} />
              ) : (
                <Card p={p} style={{ gap: space.xxs }}>
                  <T p={p} v="headline" accessibilityRole="header">Symptoms and moods</T>
                  <T p={p} v="callout" c="ink2">Log the same symptom or mood twice, and this shows the days it falls on.</T>
                </Card>
              )}
            </>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}
