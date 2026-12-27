import { useFocusEffect, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, GhostButton, PrimaryButton, T, TileButton } from '@/components/ui';
import { DayRing } from '@/components/day-ring';
import { HelpButton } from '@/components/help-button';
import { Note } from '@/components/note';
import { MAX_POCKETS, Strip } from '@/components/strip';
import { DetailRow, DoseCard, GapCard, Header, LogGrid, LowStockCard, Marked, QuestionCard, type DayPart } from '@/components/today';
import { getCalendarData, getDaySummary, type DaySummary } from '@/data/logs';
import { getActivePill, getDoses, getFirstDose, getLastTaken, getPillRanges, markDose, setPocket, undoDose, type ActivePill, type Dose } from '@/data/pill';
import { getPeriods, setGapAnswer, startPeriod, undoPeriod } from '@/data/profile';
import { onReminderDone } from '@/data/reminder';
import type { Db } from '@/db/client';
import { useDb, useProfile } from '@/db/provider';
import { bled } from '@/domain/calendar';
import { classifyGaps, cycleDay, gapToAsk, inPeriod, predictNext, type GapAnswer } from '@/domain/cycle';
import { addDays, parseYmd, toYmd } from '@/domain/dates';
import { hasHelp } from '@/domain/help';
import { todayPhase } from '@/domain/phase';
import { longBreak, longBreakText, packStartFor, pillDay, questionDate, subtitle, title, type Phase } from '@/domain/pill';
import { pockets } from '@/domain/blister';
import { allTheSame, lookOf } from '@/domain/pills';
import { needMoreBy, runningLow } from '@/domain/stock';
import { cycleBeads, packBeads, packRingLabel } from '@/domain/ring';
import { space, usePalette } from '@/theme';

const WEEKDAY = { weekday: 'long' } as const;
const SHORT = { month: 'short', day: 'numeric' } as const;
const FULL = { weekday: 'long', month: 'short', day: 'numeric' } as const;

/** Everything Today shows, read together, so no screen is drawn from half of it: a pill not read yet would look missed. */
type Data = {
  /** Reads and changes count up, so a slow read that started before a change does not bring the old state back. */
  turn: number;
  today: string;
  pill: ActivePill | null;
  doses: Dose[];
  periods: Awaited<ReturnType<typeof getPeriods>>;
  pillRanges: { from: string; to: string }[];
  log: DaySummary;
  /** The first pill recorded, or null. */
  trackedFrom: string | null;
  /** Days with no pill before this pack, or so far when a new one is due. Null when that is within the pack's break. */
  off: number | null;
  /** Days of this pack with flow logged. */
  flowDays: ReadonlySet<string>;
};

let turns = 0;
const nextTurn = () => ++turns;

async function read(db: Db): Promise<Data> {
  const turn = nextTurn();
  const today = toYmd(new Date());
  const [pill, periods, pillRanges, log] = await Promise.all([getActivePill(db), getPeriods(db), getPillRanges(db, today), getDaySummary(db, today)]);
  const base = { turn, today, pill, periods, pillRanges, log };
  if (!pill) return { ...base, doses: [], trackedFrom: null, off: null, flowDays: new Set() };
  const { schedule } = pill;
  const start = packStartFor(schedule, today) ?? today;
  const until = pillDay(schedule, today).kind === 'due' ? today : start;
  const [trackedFrom, lastTaken, doses, month] = await Promise.all([getFirstDose(db, pill), getLastTaken(db, pill, until), getDoses(db, addDays(start, -1), today), getCalendarData(db, start, today)]);
  return { ...base, doses, trackedFrom, off: longBreak(schedule, lastTaken, until), flowDays: month.bleedingDays };
}

/** What can be taken back for a few seconds. Only the newest one is offered. */
type Undo = { kind: 'pill'; date: string; /** It was marked as skipped before, so Undo puts that back. */ wasSkipped: boolean } | { kind: 'period' | 'gap'; date: string };

export default function Today() {
  const db = useDb();
  const router = useRouter();
  const { profile } = useProfile();
  const [data, setData] = useState<Data | null>(null);
  const [undo, setUndo] = useState<Undo | null>(null);
  /** The answer just given about yesterday's pill. It stays, with Undo, until the screen is left. */
  const [answered, setAnswered] = useState<{ date: string; status: Dose['status'] } | null>(null);

  const load = useCallback(async () => {
    const next = await read(db);
    setData((d) => (d && d.turn > next.turn ? d : next));
  }, [db]);

  const arrive = useCallback(() => {
    setAnswered(null);
    void load();
  }, [load]);
  useFocusEffect(arrive);
  // Recompute after the phone has been asleep past midnight.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') arrive(); });
    return () => sub.remove();
  }, [arrive]);
  // The reminder's Done button can mark today's pill while this screen is open.
  useEffect(() => onReminderDone(() => void load()), [load]);
  // Each Undo has its own 5 seconds: a new one ends the wait of the one before.
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);

  const today = data?.today ?? toYmd(new Date());
  const pill = data?.pill ?? null;
  const doses = data?.doses ?? [];
  const periodList = data?.periods ?? [];
  const schedule = pill?.schedule;
  const day = schedule ? pillDay(schedule, today) : null;
  const starts = periodList.map((x) => x.startDate);
  const lastStart = starts.at(-1) ?? null;
  const latestLength = periodList.at(-1)?.lengthDays ?? null;
  const bleeding = lastStart !== null && inPeriod(lastStart, latestLength ?? profile?.periodLength ?? null, today);
  const phase: Phase = todayPhase({ schedule: schedule ?? null, lastPeriodStart: lastStart, periodLength: latestLength ?? profile?.periodLength ?? null, today });
  const p = usePalette(phase);
  const reduceMotion = useReducedMotion();
  const todayDose = doses.find((d) => d.date === today);

  /** Once something is saved: the phone confirms it, and the caller shows it, on the same frame. The rest is read after. */
  function confirmed() {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    void load();
  }

  async function mark(date: string, status: Dose['status'], at: Date | null, slot: number | null = null) {
    if (!pill) return;
    await markDose(db, pill, date, status, at, slot);
    const turn = nextTurn();
    // Shown from what was saved, without waiting for the other records.
    setData((d) => d && { ...d, turn, doses: d.doses.some((x) => x.date === date && x.status === status) ? d.doses : [...d.doses.filter((x) => x.date !== date), { date, status, takenAt: at, slot }] });
  }

  async function unmark(date: string) {
    await undoDose(db, date);
    const turn = nextTurn();
    setData((d) => d && { ...d, turn, doses: d.doses.filter((x) => x.date !== date) });
  }

  async function onTake(slot: number | null = null) {
    const wasSkipped = todayDose?.status === 'skipped';
    await mark(today, 'taken', new Date(), slot);
    setUndo({ kind: 'pill', date: today, wasSkipped });
    confirmed();
  }

  async function onUndoPill(wasSkipped: boolean) {
    if (wasSkipped) await mark(today, 'skipped', null);
    else await unmark(today);
    setUndo(null);
    await load();
  }

  async function onAnswer(date: string, status: Dose['status']) {
    await mark(date, status, null);
    setAnswered({ date, status });
    confirmed();
  }

  async function onUndoAnswer(date: string) {
    await unmark(date);
    setAnswered(null);
    await load();
  }

  const openDay = (date = today, part?: DayPart) => router.push({ pathname: '/day', params: part ? { date, part } : { date } });
  const newPack = () => router.push('/new-pack');

  /** A tap on a full pocket takes today's pill from it, or says that today's pill came from there. */
  async function onPocket(slot: number) {
    if (todayDose?.status !== 'taken') return onTake(slot);
    await setPocket(db, today, slot);
    void Haptics.selectionAsync();
    await load();
  }

  async function onPeriodStarted() {
    await startPeriod(db, today, profile?.periodLength ?? null);
    setUndo({ kind: 'period', date: today });
    confirmed();
  }

  async function onPeriodUndo() {
    await undoPeriod(db, today);
    await load();
    setUndo(null);
  }

  async function answerGap(date: string, answer: GapAnswer | null) {
    await setGapAnswer(db, date, answer);
    if (answer) setUndo({ kind: 'gap', date });
    await load();
    if (!answer) setUndo(null);
  }

  const dateLabel = parseYmd(today).toLocaleDateString([], FULL);

  function cycleContent({ pillRanges, log }: Data) {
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
          <DayRing p={p} beads={beads} look="white" pillDay={false} today={today} onOpen={openDay} ringLabel={`Day ${cycleDay(lastStart, today)} of your cycle`} date={dateLabel} day={cycleDay(lastStart, today)} of="of your cycle" lines={lines} />
        ) : (
          <View style={{ gap: space.xxs }}>
            <T p={p} v="caption" c="ink2">{dateLabel}</T>
            <T p={p} v="title" accessibilityRole="header">{heading}</T>
            {lines.map((l) => <T key={l} p={p} v="body" c="ink2">{l}</T>)}
          </View>
        )}
        {undo?.kind === 'gap' ? (
          <Card p={p} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
              <T p={p} v="callout">Saved.</T>
            </View>
            <View style={{ width: 96 }}>
              <TileButton p={p} label="Undo" onPress={() => void answerGap(undo.date, null)} />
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
          {undo?.kind === 'period' && undo.date === today ? (
            <Marked p={p} label="Period started today" onUndo={() => void onPeriodUndo()} from={p.cta} />
          ) : !bleeding ? (
            <PrimaryButton p={p} label="Period started today" onPress={() => void onPeriodStarted()} />
          ) : null}
        </Card>
        <LogGrid p={p} summary={log} periodDay={bleeding && lastStart ? cycleDay(lastStart, today) : null} onOpen={(part) => openDay(today, part)} />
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
    if (!data) return null;
    if (!pill || !schedule || !day) return cycleContent(data);
    const { trackedFrom, off, flowDays, log } = data;
    const question = answered?.date ?? questionDate(schedule, today, new Set(doses.map((d) => d.date)));
    const inPack = day.kind === 'active' || day.kind === 'break' ? day : null;
    const beads = inPack && packBeads(schedule, inPack, new Map(doses.map((d) => [d.date, d.status])), today, trackedFrom, (date) => bled(date, { today, periods: periodList, bleedingDays: flowDays, defaultPeriodLength: profile?.periodLength ?? 5 }));
    const packStart = day.kind === 'before-start' ? null : day.packStart;
    const taken = doses.filter((d) => packStart !== null && d.date >= packStart && d.status === 'taken');
    const emptied = pockets(schedule.activeDays, taken);
    const todayPocket = emptied.indexOf(today) + 1 || null;
    const short = (ymd: string) => parseYmd(ymd).toLocaleDateString([], SHORT);
    const needBy = pill.left === null ? null : needMoreBy(schedule, pill.left, today);
    const hint = day.kind !== 'active' ? null : todayPocket ? 'If today’s pill came from another pocket, tap that one.' : `Tap the pill you take today.${allTheSame(pill.brand) ? ' They are all the same, so start from any pocket.' : ''}`;
    const country = profile?.country ?? null;
    const longBreakHelp = <HelpButton p={p} brand={pill.brand} country={country} id="long-break" label="What to do after a long break" />;
    // Part of today's pill while there is one to take, otherwise a record of the pack.
    const strip = schedule.activeDays <= MAX_POCKETS ? (
      <View style={{ gap: space.xs, marginHorizontal: space.xxs - space.screen }}>
        <Strip p={p} look={lookOf(pill.brand)} emptied={emptied} todaySlot={todayPocket} onFull={day.kind === 'active' ? (slot) => void onPocket(slot) : null} onEmpty={openDay} />
        {hint ? <T p={p} v="callout" c="ink2" style={{ marginHorizontal: space.md }}>{hint}</T> : null}
      </View>
    ) : null;
    return (
      <>
        {beads && inPack ? (
          <DayRing p={p} beads={beads} look={lookOf(pill.brand)} pillDay={day.kind === 'active'} today={today} onOpen={openDay} ringLabel={packRingLabel(schedule, inPack, beads)} date={dateLabel} day={inPack.packDay} of="of your pill pack" lines={[subtitle(day)]} />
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
            answer={answered?.status ?? null}
            onYes={() => void onAnswer(question, 'taken')}
            onNo={() => void onAnswer(question, 'skipped')}
            onUndo={() => void onUndoAnswer(question)}
          />
        ) : null}
        <DoseCard
          p={p}
          day={day}
          activeDays={schedule.activeDays}
          breakDays={schedule.breakDays}
          takenAt={todayDose?.status === 'taken' ? todayDose.takenAt : undefined}
          skipped={todayDose?.status === 'skipped'}
          off={off}
          undoVisible={undo?.kind === 'pill' && undo.date === today}
          onTake={() => void onTake()}
          onUndo={() => void onUndoPill(undo?.kind === 'pill' && undo.wasSkipped)}
          onNewPack={newPack}
          onLogFlow={() => openDay(today, 'flow')}
          help={day.kind === 'due' ? longBreakHelp : <HelpButton p={p} brand={pill.brand} country={country} id="missed-one" label="What to do about a missed pill" />}>
          {strip}
        </DoseCard>
        {off !== null && inPack && inPack.packDay <= 7 ? (
          <Card p={p} style={{ gap: space.xs }}>
            <T p={p} v="headline">Before this pack</T>
            <Note p={p}>{longBreakText(off, schedule.breakDays)}</Note>
            {longBreakHelp}
          </Card>
        ) : null}
        {needBy !== null && pill.left === 0 && runningLow(needBy, today) ? <LowStockCard p={p} needBy={needBy > today ? short(needBy) : null} onEdit={() => router.push('/edit-stock')} /> : null}
        <LogGrid p={p} summary={log} periodDay={bleeding && lastStart ? cycleDay(lastStart, today) : null} onOpen={(part) => openDay(today, part)} />
        {packStart ? (
          <Card p={p}>
            <T p={p} v="headline" accessibilityRole="header" style={{ marginBottom: space.xxs }}>{inPack ? 'This pack' : 'Your last pack'}</T>
            {day.kind === 'active' ? null : strip}
            <DetailRow p={p} label="Pack started" value={short(packStart)} onEdit={() => router.push('/edit-pack')} />
            <DetailRow p={p} label="Pills taken" value={String(taken.length)} />
            {day.kind === 'active' && day.daysUntilBreak !== null ? (
              <DetailRow p={p} label="Break starts" value={short(addDays(today, day.daysUntilBreak))} />
            ) : null}
            {inPack ? <DetailRow p={p} label="Next pack starts" value={short(addDays(today, inPack.daysUntilNextPack))} /> : null}
            {needBy !== null && needBy > today ? <DetailRow p={p} label="Another pack needed" value={short(needBy)} /> : null}
            <DetailRow p={p} label="Packs left" value={pill.left === null ? 'Not counted' : String(pill.left)} onEdit={() => router.push('/edit-stock')} />
            {inPack ? (
              <View style={{ marginTop: space.xs }}>
                <GhostButton p={p} label="Start a new pack" onPress={newPack} />
              </View>
            ) : null}
          </Card>
        ) : null}
        {hasHelp(pill.brand, country, 'missed-one') ? (
          <Card p={p} style={{ gap: space.sm }}>
            <View>
              <T p={p} v="headline" accessibilityRole="header">Questions about {pill.brand}</T>
              <T p={p} v="callout" c="ink2">Late or missed pills, the break and side effects, each with its source.</T>
            </View>
            <HelpButton p={p} brand={pill.brand} country={country} label="Find an answer" />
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
