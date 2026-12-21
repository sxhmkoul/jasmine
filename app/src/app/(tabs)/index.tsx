import { useFocusEffect, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, PrimaryButton, T, TileButton } from '@/components/ui';
import { DetailRow, DoseCard, Header, LogGrid, PackStrip, QuestionCard } from '@/components/today';
import { getDaySummary, type DaySummary } from '@/data/logs';
import { getActivePill, getDoses, markDose, undoDose, type ActivePill, type Dose } from '@/data/pill';
import { getLatestPeriod, getPeriodStarts, startPeriod, undoPeriod } from '@/data/profile';
import { useDb, useProfile } from '@/db/provider';
import { cycleDay, inPeriod, predictNext } from '@/domain/cycle';
import { addDays, parseYmd, toYmd } from '@/domain/dates';
import { todayPhase } from '@/domain/phase';
import { packStartFor, pillDay, questionDate, subtitle, title, type Phase } from '@/domain/pill';
import { space, usePalette } from '@/theme';

const WEEKDAY = { weekday: 'long' } as const;
const SHORT = { month: 'short', day: 'numeric' } as const;
const FULL = { weekday: 'long', month: 'short', day: 'numeric' } as const;

export default function Today() {
  const db = useDb();
  const router = useRouter();
  const { profile } = useProfile();
  const [today, setToday] = useState(() => toYmd(new Date()));
  const [pill, setPill] = useState<ActivePill | null | undefined>(undefined);
  const [doses, setDoses] = useState<Dose[]>([]);
  const [starts, setStarts] = useState<string[]>([]);
  const [latestLength, setLatestLength] = useState<number | null>(null);
  const [log, setLog] = useState<DaySummary>({ flow: null, moods: [], symptoms: [], note: '' });
  const [undoFor, setUndoFor] = useState<string | null>(null);
  const [undoPeriodFor, setUndoPeriodFor] = useState<string | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    const now = toYmd(new Date());
    setToday(now);
    const active = await getActivePill(db);
    setPill(active);
    setStarts(await getPeriodStarts(db));
    setLatestLength((await getLatestPeriod(db))?.lengthDays ?? null);
    setLog(await getDaySummary(db, now));
    if (active) {
      const start = packStartFor(active.schedule, now) ?? now;
      setDoses(await getDoses(db, addDays(start, -1) < active.schedule.startDate ? active.schedule.startDate : addDays(start, -1), now));
    }
  }, [db]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));
  // Recompute after the phone has been asleep past midnight.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void load(); });
    return () => sub.remove();
  }, [load]);
  useEffect(() => () => { if (undoTimer.current) clearTimeout(undoTimer.current); }, []);

  const schedule = pill?.schedule;
  const day = useMemo(() => (schedule ? pillDay(schedule, today) : null), [schedule, today]);
  const lastStart = starts.length ? starts[starts.length - 1] : null;
  const bleeding = lastStart !== null && inPeriod(lastStart, latestLength ?? profile?.periodLength ?? null, today);
  const phase: Phase = todayPhase({ schedule: schedule ?? null, lastPeriodStart: lastStart, periodLength: latestLength ?? profile?.periodLength ?? null, today });
  const p = usePalette(phase);
  const reduceMotion = useReducedMotion();
  const doseByDate = useMemo(() => new Map(doses.map((d) => [d.date, d])), [doses]);

  async function take(date: string, status: 'taken' | 'skipped', at: Date | null) {
    if (!pill) return;
    await markDose(db, pill, date, status, at);
    await load();
  }

  function onTake() {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    void take(today, 'taken', new Date());
    setUndoFor(today);
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndoFor(null), 5000);
  }

  async function onUndo() {
    await undoDose(db, today);
    setUndoFor(null);
    await load();
  }

  const openDay = () => router.push({ pathname: '/day', params: { date: today } });

  async function onPeriodStarted() {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await startPeriod(db, today, profile?.periodLength ?? null);
    setUndoPeriodFor(today);
    setTimeout(() => setUndoPeriodFor(null), 5000);
    await load();
  }

  async function onPeriodUndo() {
    await undoPeriod(db, today);
    setUndoPeriodFor(null);
    await load();
  }

  function cycleContent() {
    const prediction = lastStart ? predictNext(starts, profile?.cycleLength ?? null, profile?.irregular ?? false) : null;
    const range = prediction ? `${parseYmd(prediction.from).toLocaleDateString([], SHORT)}–${parseYmd(prediction.to).toLocaleDateString([], SHORT)}` : null;
    const late = prediction !== null && today > prediction.to && !bleeding;
    const heading = lastStart ? `Day ${cycleDay(lastStart, today)} of your cycle` : 'No period logged yet';
    const sub = !lastStart
      ? 'Log the day your period starts and Jasmine will keep track.'
      : !range
        ? 'Log a few periods and Jasmine will estimate the next one.'
        : late
          ? `Later than predicted · was ${range} · Prediction`
          : `Period expected ${range} · Prediction`;
    return (
      <>
        <View style={{ gap: space.xxs }}>
          <T p={p} v="caption" c="ink2">{parseYmd(today).toLocaleDateString([], FULL)}</T>
          <T p={p} v="title" accessibilityRole="header">{heading}</T>
          <T p={p} v="body" c="ink2">{sub}</T>
        </View>
        <Card p={p} style={{ gap: space.sm }}>
          <View>
            <T p={p} v="headline">Today&apos;s check-in</T>
            <T p={p} v="callout" c="ink2">{bleeding && lastStart ? `Period day ${cycleDay(lastStart, today)}` : 'No period today'}</T>
          </View>
          {undoPeriodFor === today ? (
            <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }} accessibilityLiveRegion="polite">
              <View style={{ flex: 1, height: 52, borderRadius: 999, backgroundColor: p.chip, borderWidth: 1.5, borderColor: p.cta, alignItems: 'center', justifyContent: 'center' }}>
                <T p={p} v="label">Period started today</T>
              </View>
              <View style={{ width: 96 }}>
                <TileButton p={p} label="Undo" onPress={() => void onPeriodUndo()} />
              </View>
            </View>
          ) : !bleeding ? (
            <PrimaryButton p={p} label="Period started today" onPress={() => void onPeriodStarted()} />
          ) : null}
        </Card>
        <LogGrid p={p} summary={log} periodDay={bleeding && lastStart ? cycleDay(lastStart, today) : null} onOpen={openDay} />
        {lastStart ? (
          <Card p={p}>
            <T p={p} v="headline" style={{ marginBottom: space.xxs }}>Your cycle</T>
            <DetailRow p={p} label="Last period began" value={parseYmd(lastStart).toLocaleDateString([], SHORT)} />
            {range ? <DetailRow p={p} label="Next period (estimate)" value={range} /> : null}
            {prediction ? <DetailRow p={p} label="Based on" value={prediction.basis === 'history' ? 'Your last cycles' : 'Your usual cycle'} /> : null}
          </Card>
        ) : null}
      </>
    );
  }

  const content = (() => {
    if (pill === undefined) return null;
    if (!pill || !schedule || !day) return cycleContent();
    const question = questionDate(schedule, today, new Set(doses.map((d) => d.date)));
    const todayDose = doseByDate.get(today);
    const packStart = day.kind === 'before-start' ? null : day.packStart;
    const taken = packStart ? doses.filter((d) => d.date >= packStart && d.status === 'taken').length : 0;
    return (
      <>
        <View style={{ gap: space.xxs }}>
          <T p={p} v="caption" c="ink2">{parseYmd(today).toLocaleDateString([], FULL)}</T>
          <T p={p} v="title" accessibilityRole="header">{title(day)}</T>
          <T p={p} v="body" c="ink2">{subtitle(day)}</T>
        </View>
        {day.kind !== 'before-start' ? <PackStrip p={p} day={day} activeDays={schedule.activeDays} breakDays={schedule.breakDays} /> : null}
        {question ? (
          <QuestionCard
            p={p}
            weekday={parseYmd(question).toLocaleDateString([], WEEKDAY)}
            dateLabel={parseYmd(question).toLocaleDateString([], SHORT)}
            onYes={() => void take(question, 'taken', null)}
            onNo={() => void take(question, 'skipped', null)}
          />
        ) : null}
        <DoseCard
          p={p}
          day={day}
          activeDays={schedule.activeDays}
          breakDays={schedule.breakDays}
          takenAt={todayDose?.status === 'taken' ? todayDose.takenAt : undefined}
          undoVisible={undoFor === today}
          onTake={onTake}
          onUndo={() => void onUndo()}
          onLogFlow={openDay}
        />
        <LogGrid p={p} summary={log} periodDay={bleeding && lastStart ? cycleDay(lastStart, today) : null} onOpen={openDay} />
        {day.kind !== 'before-start' ? (
          <Card p={p}>
            <T p={p} v="headline" style={{ marginBottom: space.xxs }}>This pack</T>
            <DetailRow p={p} label="Pack started" value={parseYmd(day.packStart).toLocaleDateString([], SHORT)} onEdit={() => router.push('/edit-pack')} />
            <DetailRow p={p} label="Pills taken" value={String(taken)} />
            {day.kind === 'active' && day.daysUntilBreak !== null ? (
              <DetailRow p={p} label="Break starts" value={parseYmd(addDays(today, day.daysUntilBreak)).toLocaleDateString([], SHORT)} />
            ) : null}
            <DetailRow p={p} label="Next pack starts" value={parseYmd(addDays(today, day.daysUntilNextPack)).toLocaleDateString([], SHORT)} />
          </Card>
        ) : null}
      </>
    );
  })();

  return (
    <Animated.View
      style={{
        flex: 1,
        backgroundColor: p.bg,
        transitionProperty: 'backgroundColor',
        // Reduce Motion turns the 600ms cross-fade into a 150ms one (DESIGN.md, Motion).
        transitionDuration: reduceMotion ? 150 : 600,
        transitionTimingFunction: 'ease-in-out',
      }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ padding: space.screen, gap: space.md, paddingBottom: 120 }}>
          <Header p={p} />
          {content}
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}
