import { addDays, diffDays } from './dates.ts';

export type Prediction = {
  /** Inclusive range of dates on which the next period may start. */
  from: string;
  to: string;
  /** 'history' once there are two completed cycles, 'reported' from the person's own usual cycle length. */
  basis: 'history' | 'reported';
};

/** Day 1 is the day the period started. */
export function cycleDay(lastStart: string, today: string): number {
  return diffDays(lastStart, today) + 1;
}

/** Lengths in days between consecutive period starts (sorted ascending, oldest first). */
export function cycleLengths(starts: readonly string[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < starts.length; i++) out.push(diffDays(starts[i - 1], starts[i]));
  return out;
}

/** What the person said about a long gap between two period starts. */
export type GapAnswer = 'long' | 'left-out';

export type GapContext = {
  /** Keyed by the later period's start date. */
  answers?: Readonly<Record<string, GapAnswer | null | undefined>>;
  /** Stretches of time on the pill, when no natural cycle is expected. */
  pill?: readonly { from: string; to: string }[];
};

export type Gap = { from: string; to: string; days: number; status: 'counted' | 'ask' | 'left-out' };

/** A gap this many times the usual cycle probably hides a period that was not logged. */
const LONG_GAP = 1.7;

/** The middle value, or the lower of the two middle ones, so a second long gap cannot drag the usual length up. */
function lowerMedian(values: readonly number[]): number {
  const v = [...values].sort((a, b) => a - b);
  return v[Math.floor((v.length - 1) / 2)];
}

/**
 * Sorts every gap between starts into cycles that count towards the estimate, gaps to ask about, and gaps left out.
 * "Usual" is the median of the other gaps when there are two or more, otherwise the person's reported length,
 * or failing that the one other gap.
 * Irregular cycles are never questioned, and neither is a gap no longer than one already confirmed as a real cycle.
 * A long gap that overlaps time on the pill is left out without asking.
 */
export function classifyGaps(starts: readonly string[], reportedLength: number | null, irregular: boolean, context: GapContext = {}): Gap[] {
  const answers = context.answers ?? {};
  const gaps = cycleLengths(starts).map((days, i) => ({ from: starts[i], to: starts[i + 1], days }));
  const confirmed = Math.max(0, ...gaps.filter((g) => answers[g.to] === 'long').map((g) => g.days));
  return gaps.map((g) => {
    const answer = answers[g.to];
    if (answer === 'long') return { ...g, status: 'counted' };
    if (answer === 'left-out') return { ...g, status: 'left-out' };
    const others = gaps.filter((o) => o.to !== g.to && answers[o.to] !== 'left-out').map((o) => o.days);
    const usual = others.length >= 2 ? lowerMedian(others) : (reportedLength ?? others[0] ?? null);
    if (irregular || usual === null || g.days <= confirmed || g.days < usual * LONG_GAP) return { ...g, status: 'counted' };
    const onPill = (context.pill ?? []).some((r) => r.from < g.to && r.to > g.from);
    return { ...g, status: onPill ? 'left-out' : 'ask' };
  });
}

/** The newest unanswered long gap that is still recent enough to matter: within the last six counted cycles. */
export function gapToAsk(gaps: readonly Gap[]): Gap | null {
  let counted = 0;
  for (let i = gaps.length - 1; i >= 0 && counted < 6; i--) {
    if (gaps[i].status === 'ask') return gaps[i];
    if (gaps[i].status === 'counted') counted++;
  }
  return null;
}

/**
 * Next period as a range, never one date.
 * Two or more completed cycles: the shortest to longest of the last six, widened to at least ±1 day.
 * Gaps that look like a missed log, or were left out, are not cycles (see classifyGaps).
 * Fewer: the person's own usual length ± 2 days (± 5 if they said their cycles are irregular).
 * No usual length and no history: no prediction.
 */
export function predictNext(
  starts: readonly string[],
  reportedLength: number | null,
  irregular: boolean,
  context: GapContext = {},
): Prediction | null {
  if (starts.length === 0) return null;
  const last = starts[starts.length - 1];
  const lengths = classifyGaps(starts, reportedLength, irregular, context)
    .filter((g) => g.status === 'counted')
    .map((g) => g.days)
    .slice(-6);
  if (lengths.length >= 2) {
    let lo = Math.min(...lengths);
    let hi = Math.max(...lengths);
    if (lo === hi) {
      lo -= 1;
      hi += 1;
    }
    return { from: addDays(last, lo), to: addDays(last, hi), basis: 'history' };
  }
  if (reportedLength == null) return null;
  const spread = irregular ? 5 : 2;
  return { from: addDays(last, reportedLength - spread), to: addDays(last, reportedLength + spread), basis: 'reported' };
}

/** True while `today` falls in the bleeding days of the latest period. Length defaults to 5 when unknown. */
export function inPeriod(lastStart: string, lengthDays: number | null, today: string): boolean {
  const d = diffDays(lastStart, today);
  return d >= 0 && d < (lengthDays ?? 5);
}

/** A period start she reports must not be in the future. */
export function validPeriodStart(today: string, date: string): boolean {
  return diffDays(date, today) >= 0;
}

/**
 * "Which pill number are you on today?" → the date the pack started.
 * `number` counts from 1 across the whole pack, break days included. Returns null if it is outside the pack.
 */
export function packStartFromNumber(today: string, number: number, packLength: number): string | null {
  if (!Number.isInteger(number) || number < 1 || number > packLength) return null;
  return addDays(today, -(number - 1));
}

/**
 * "I started this pack on …" → the start of the pack she is on today.
 * Packs follow back to back, so a date older than one pack rolls forward to the current pack.
 * Returns null for a date after today.
 */
export function packStartFromDate(today: string, date: string, packLength: number): string | null {
  const offset = diffDays(date, today);
  if (offset < 0 || packLength < 1) return null;
  return addDays(date, Math.floor(offset / packLength) * packLength);
}

export type Flow = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';
export type PeriodAction =
  | { type: 'start' }
  | { type: 'extend'; startDate: string; lengthDays: number }
  | { type: 'earlier'; from: string; lengthDays: number | null }
  | null;

/**
 * What logging `flow` on `date` means for the list of periods, wherever the date falls.
 * Only light, medium or heavy flow counts as bleeding; spotting and none change nothing.
 * Flow inside a period changes nothing. Flow within 10 days after a period's start extends it (a bleed longer than
 * the person said). Flow within 10 days before a period's start moves that start earlier. Anything else starts a new period.
 */
export function periodActionForFlow(all: readonly { startDate: string; lengthDays: number | null }[], date: string, flow: Flow | null): PeriodAction {
  if (flow !== 'light' && flow !== 'medium' && flow !== 'heavy') return null;
  const sorted = [...all].sort((x, y) => (x.startDate < y.startDate ? -1 : 1));
  const prev = [...sorted].reverse().find((p) => p.startDate <= date);
  const next = sorted.find((p) => p.startDate > date);
  if (prev) {
    const diff = diffDays(prev.startDate, date);
    if (diff < (prev.lengthDays ?? 5)) return null;
    if (diff < 10) return { type: 'extend', startDate: prev.startDate, lengthDays: diff + 1 };
  }
  if (next) {
    const gap = diffDays(date, next.startDate);
    if (gap < 10) return { type: 'earlier', from: next.startDate, lengthDays: next.lengthDays === null ? null : next.lengthDays + gap };
  }
  return { type: 'start' };
}

export type UnflowAction = { type: 'remove' } | { type: 'move'; to: string; lengthDays: number | null } | null;

/**
 * Undoes a period that logging flow created, when that flow is taken back (set to none or spotting, or the day is cleared).
 * Only a period made from flow is touched, and only when it starts on this date.
 * If bleeding is logged on a later day within 10 days, the period starts there instead; otherwise it is removed.
 */
export function periodActionForUnflow(
  period: { startDate: string; lengthDays: number | null; source: 'onboarding' | 'logged' | 'flow' } | null,
  date: string,
  flow: Flow | null,
  laterBleedingDates: readonly string[],
): UnflowAction {
  if (!period || period.source !== 'flow' || period.startDate !== date) return null;
  if (flow === 'light' || flow === 'medium' || flow === 'heavy') return null;
  const next = [...laterBleedingDates].sort().find((d) => diffDays(date, d) > 0 && diffDays(date, d) < 10);
  if (!next) return { type: 'remove' };
  const shift = diffDays(date, next);
  return { type: 'move', to: next, lengthDays: period.lengthDays === null ? null : Math.max(1, period.lengthDays - shift) };
}
