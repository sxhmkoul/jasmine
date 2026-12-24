import { useFocusEffect, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, PrimaryButton, T, TileButton } from '@/components/ui';
import { DayRing } from '@/components/day-ring';
import { DetailRow, DoseCard, GapCard, Header, LogGrid, QuestionCard } from '@/components/today';
import { getDaySummary, type DaySummary } from '@/data/logs';
import { getActivePill, getDoses, getFirstDose, getPillRanges, markDose, undoDose, type ActivePill, type Dose } from '@/data/pill';
import { getPeriods, setGapAnswer, startPeriod, undoPeriod } from '@/data/profile';
import { onReminderDone } from '@/data/reminder';
import { useDb, useProfile } from '@/db/provider';
import { classifyGaps, cycleDay, gapToAsk, inPeriod, predictNext, type GapAnswer } from '@/domain/cycle';
import { addDays, parseYmd, toYmd } from '@/domain/dates';
import { todayPhase } from '@/domain/phase';
import { packStartFor, pillDay, questionDate, subtitle, title, type Phase } from '@/domain/pill';
import { cycleBeads, packBeads, packRingLabel } from '@/domain/ring';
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
  const [periodList, setPeriodList] = useState<Awaited<ReturnType<typeof getPeriods>>>([]);
  const [pillRanges, setPillRanges] = useState<{ from: string; to: string }[]>([]);
  const [trackedFrom, setTrackedFrom] = useState<string | null>(null);
  const [answeredGap, setAnsweredGap] = useState<string | null>(null);
  const [log, setLog] = useState<DaySummary>({ flow: null, moods: [], symptoms: [], note: '' });
  /** The day just marked as taken, and whether it was marked as skipped before, so Undo can put that back. */
  const [undoFor, setUndoFor] = useState<{ date: string; wasSkipped: boolean } | null>(null);
  const [undoPeriodFor, setUndoPeriodFor] = useState<string | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    const now = toYmd(new Date());
    setToday(now);
    const active = await getActivePill(db);
    setPill(active);
    setPeriodList(await getPeriods(db));
    setPillRanges(await getPillRanges(db, now));
    setLog(await getDaySummary(db, now));
    if (active) {
      setTrackedFrom(await getFirstDose(db, active));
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
  // The reminder's Done button can mark today's pill while this screen is open.
  useEffect(() => onReminderDone(() => void load()), [load]);
  useEffect(() => () => { if (undoTimer.current) clearTimeout(undoTimer.current); }, []);

  const schedule = pill?.schedule;
  const day = useMemo(() => (schedule ? pillDay(schedule, today) : null), [schedule, today]);
  const starts = periodList.map((x) => x.startDate);
  const lastStart = starts.length ? starts[starts.length - 1] : null;
  const latestLength = periodList.length ? periodList[periodList.length - 1].lengthDays : null;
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

  async function onTake() {
    const wasSkipped = doseByDate.get(today)?.status === 'skipped';
    await take(today, 'taken', new Date());
    // After the save, so the phone never confirms something that was not recorded.
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setUndoFor({ date: today, wasSkipped });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndoFor(null), 5000);
  }

  async function onUndo() {
    if (undoFor?.wasSkipped) await take(today, 'skipped', null);
    else {
      await undoDose(db, today);
      await load();
    }
    setUndoFor(null);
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

  async function answerGap(date: string, answer: GapAnswer | null) {
    await setGapAnswer(db, date, answer);
    setAnsweredGap(answer ? date : null);
    if (answer) setTimeout(() => setAnsweredGap(null), 5000);
    await load();
  }

  const dateLabel = parseYmd(today).toLocaleDateString([], FULL);

  function cycleContent() {
    const usual = profile?.cycleLength ?? null;
    const irregular = profile?.irregular ?? false;
    const context = { answers: Object.fromEntries(periodList.map((x) => [x.startDate, x.gapAnswer])), pill: pillRanges };
    const gap = gapToAsk(classifyGaps(starts, usual, irregular, context));
    const short = (ymd: string) => parseYmd(ymd).toLocaleDateString([], SHORT);
    const prediction = lastStart ? predictNext(starts, usual, irregular, context) : null;
    const range = prediction ? `${parseYmd(prediction.from).toLocaleDateString([], SHORT)}–${parseYmd(prediction.to).toLocaleDateString([], SHORT)}` : null;
    const late = prediction !== null && today > prediction.to && !bleeding;
    const heading = lastStart ? `Day ${cycleDay(lastStart, today)} of your cycle` : 'No period logged yet';
    const lines = !lastStart
      ? ['Log the day your period starts and Jasmine will keep track.']
      : !range
        ? ['Log a few periods and Jasmine will estimate the next one.']
        : [late ? 'Later than expected' : 'Period expected', `${range} · Prediction`];
    const beads = lastStart ? cycleBeads({ lastStart, periodDays: latestLength ?? profile?.periodLength ?? 5, prediction, today }) : null;
    return (
      <>
        {beads && lastStart ? (
          <DayRing p={p} beads={beads} pillDue={false} ringLabel={`Day ${cycleDay(lastStart, today)} of your cycle`} date={dateLabel} day={cycleDay(lastStart, today)} of="of your cycle" lines={lines} />
        ) : (
          <View style={{ gap: space.xxs }}>
            <T p={p} v="caption" c="ink2">{dateLabel}</T>
            <T p={p} v="title" accessibilityRole="header">{heading}</T>
            {lines.map((l) => <T key={l} p={p} v="body" c="ink2">{l}</T>)}
          </View>
        )}
        {answeredGap ? (
          <Card p={p} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
              <T p={p} v="callout">Saved.</T>
            </View>
            <View style={{ width: 96 }}>
              <TileButton p={p} label="Undo" onPress={() => void answerGap(answeredGap, null)} />
            </View>
          </Card>
        ) : gap ? (
          <GapCard
            p={p}
            from={short(gap.from)}
            to={short(gap.to)}
            days={gap.days}
            onAdd={() => router.push({ pathname: '/add-period', params: { from: gap.from, to: gap.to } })}
            onLong={() => void answerGap(gap.to, 'long')}
            onLeaveOut={() => void answerGap(gap.to, 'left-out')}
          />
        ) : null}
        <Card p={p} style={{ gap: space.sm }}>
          <View>
            <T p={p} v="headline">Today&apos;s check-in</T>
            <T p={p} v="callout" c="ink2">{bleeding && lastStart ? `Period day ${cycleDay(lastStart, today)}` : 'No period logged today'}</T>
          </View>
          {undoPeriodFor === today ? (
            <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }} accessibilityLiveRegion="polite">
              <View style={{ flex: 1, minHeight: 52, borderRadius: 26, padding: space.xs, backgroundColor: p.chip, borderWidth: 1.5, borderColor: p.cta, alignItems: 'center', justifyContent: 'center' }}>
                <T p={p} v="label" style={{ textAlign: 'center' }}>Period started today</T>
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
    const beads = day.kind === 'before-start' ? null : packBeads(schedule, day, new Map(doses.map((d) => [d.date, d.status])), today, trackedFrom);
    const packStart = day.kind === 'before-start' ? null : day.packStart;
    const taken = packStart ? doses.filter((d) => d.date >= packStart && d.status === 'taken').length : 0;
    return (
      <>
        {beads && day.kind !== 'before-start' ? (
          <DayRing p={p} beads={beads} pillDue={day.kind === 'active'} ringLabel={packRingLabel(schedule, day, beads)} date={dateLabel} day={day.packDay} of="of your pill pack" lines={[subtitle(day)]} />
        ) : (
          <View style={{ gap: space.xxs }}>
            <T p={p} v="caption" c="ink2">{dateLabel}</T>
            <T p={p} v="title" accessibilityRole="header">{title(day)}</T>
            <T p={p} v="body" c="ink2">{subtitle(day)}</T>
          </View>
        )}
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
          skipped={todayDose?.status === 'skipped'}
          undoVisible={undoFor?.date === today}
          onTake={() => void onTake()}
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
