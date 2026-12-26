import { addDays, diffDays } from './dates.ts';

export type Phase = 'renew' | 'glow' | 'settle' | 'rest' | 'still';

export type PillSchedule = {
  activeDays: number;
  /** 0 for a continuous pack. */
  breakDays: number;
  /** The day each pack was really started, oldest first. Never empty. A pack is only listed once it has been started. */
  packs: readonly string[];
};

type DayOfPack<Kind> = {
  kind: Kind;
  /** 1-based day within the current pack, break days included. */
  packDay: number;
  packLength: number;
  packStart: string;
  /** 1-based day among active pills, or among break days. */
  dayInPhase: number;
  /** Days until the break starts; null when the pack has no break. */
  daysUntilBreak: number | null;
  /** Days until the next pack should start (at least 1). */
  daysUntilNextPack: number;
  phase: Phase;
};

export type PackDay = DayOfPack<'active'> | DayOfPack<'break'>;

export type PillDay =
  | PackDay
  | { kind: 'before-start'; daysUntilStart: number }
  | {
      /** The pack and its break are over and no new pack has been started. */
      kind: 'due';
      /** Start of the pack that ended. */
      packStart: string;
      /** 0 on the day the new pack should start. */
      daysLate: number;
      phase: Phase;
    };

/** A pack is its active pills followed by its break. */
export function packLength(s: Pick<PillSchedule, 'activeDays' | 'breakDays'>): number {
  return s.activeDays + s.breakDays;
}

/** Start date of the last pack started on or before `date`, or null before the first pack. */
export function packStartFor(s: PillSchedule, date: string): string | null {
  return s.packs.findLast((start) => start <= date) ?? null;
}

/**
 * Phase colour for a day (see DESIGN.md, "Which phase applies").
 * Active days fall in thirds: Renew, Glow, Settle. Break days are Rest.
 * A pack with no break repeats thirds of each 28 days.
 */
export function phaseFor(s: Pick<PillSchedule, 'activeDays' | 'breakDays'>, indexInPack: number): Phase {
  if (indexInPack >= s.activeDays) return 'rest';
  const span = s.breakDays === 0 ? 28 : s.activeDays;
  const position = (indexInPack % span) / span;
  if (position < 1 / 3) return 'renew';
  if (position < 2 / 3) return 'glow';
  return 'settle';
}

/** Where a day falls, from the packs that were really started. Packs never roll over by themselves. */
export function pillDay(s: PillSchedule, date: string): PillDay {
  const start = packStartFor(s, date);
  if (start === null) return { kind: 'before-start', daysUntilStart: diffDays(date, s.packs[0]) };
  const length = packLength(s);
  const index = diffDays(start, date);
  if (index >= length) return { kind: 'due', packStart: start, daysLate: index - length, phase: 'rest' };
  const isActive = index < s.activeDays;
  return {
    kind: isActive ? 'active' : 'break',
    packDay: index + 1,
    packLength: length,
    packStart: start,
    dayInPhase: isActive ? index + 1 : index - s.activeDays + 1,
    daysUntilBreak: s.breakDays === 0 ? null : isActive ? s.activeDays - index : null,
    daysUntilNextPack: length - index,
    phase: phaseFor(s, index),
  };
}

/** The day the next pack should start. When it is already late, that is today. */
export function nextPackStart(s: PillSchedule, today: string): string {
  const planned = addDays(s.packs[s.packs.length - 1], packLength(s));
  return planned < today ? today : planned;
}

/** Like `pillDay`, but days still to come follow the plan: each new pack starts on time from now on. */
export function plannedDay(s: PillSchedule, date: string, today: string): PillDay {
  const next = nextPackStart(s, today);
  if (date <= today || date < next) return pillDay(s, date);
  const start = addDays(next, Math.floor(diffDays(next, date) / packLength(s)) * packLength(s));
  return pillDay({ ...s, packs: [start] }, date);
}

/**
 * The date to ask about ("Did you take Wednesday's pill?"): yesterday, if it was an active day
 * of a pack and no dose is recorded for it.
 */
export function questionDate(s: PillSchedule, today: string, recordedDates: ReadonlySet<string>): string | null {
  const yesterday = addDays(today, -1);
  if (pillDay(s, yesterday).kind !== 'active') return null;
  return recordedDates.has(yesterday) ? null : yesterday;
}

/** Whole days with no pill between the last one taken and `date`. */
export function daysOff(lastTaken: string, date: string): number {
  return diffDays(lastTaken, date) - 1;
}

/**
 * Days with no pill before a pack starting on `date`, when that is more than the pack's own break; otherwise null.
 * Falls back to the plan when no pill was marked before `date`.
 */
export function longBreak(s: PillSchedule, lastTaken: string | null, date: string): number | null {
  if (lastTaken !== null) {
    const off = daysOff(lastTaken, date);
    return off > s.breakDays ? off : null;
  }
  const day = pillDay(s, date);
  return day.kind === 'due' && day.daysLate > 0 ? s.breakDays + day.daysLate : null;
}

/** The fact and where to look it up. What to do is in domain/help.ts, with its sources (PRODUCT.md, "Medical content"). */
export function longBreakText(off: number, breakDays: number): string {
  const allowed = breakDays === 0 ? 'This pack has no break' : `This pack allows a break of ${breakDays} ${breakDays === 1 ? 'day' : 'days'}`;
  return `${off} ${off === 1 ? 'day' : 'days'} without a pill. ${allowed}, and a longer one can lower protection against pregnancy. Check your leaflet, or ask a doctor or pharmacist.`;
}

export function title(day: PillDay): string {
  if (day.kind === 'before-start') return day.daysUntilStart === 1 ? 'Your pack starts tomorrow' : `Your pack starts in ${day.daysUntilStart} days`;
  if (day.kind === 'due') return 'New pack';
  return `Day ${day.packDay} of your pill pack`;
}

export function subtitle(day: PillDay): string {
  if (day.kind === 'before-start') return 'Nothing to take yet';
  if (day.kind === 'due') return day.daysLate === 0 ? 'Starts today' : day.daysLate === 1 ? 'Was due yesterday' : `Was due ${day.daysLate} days ago`;
  if (day.kind === 'break') {
    return day.daysUntilNextPack === 1 ? 'New pack starts tomorrow' : `New pack starts in ${day.daysUntilNextPack} days`;
  }
  if (day.daysUntilBreak === null) return 'No break in this pack';
  return day.daysUntilBreak === 1 ? 'Break starts tomorrow' : `Break starts in ${day.daysUntilBreak} days`;
}

/** Said under a chosen start date, so the person can check it against the pack in their hand. */
export function startSummary(s: PillSchedule, today: string): string {
  const day = pillDay(s, today);
  if (day.kind === 'before-start') return 'Choose a date that is not in the future.';
  if (day.kind === 'break') return `Today is break day ${day.dayInPhase} of ${s.breakDays}. No pill today.`;
  if (day.kind === 'active') return `Today is pill ${day.dayInPhase} of ${s.activeDays}.`;
  if (day.daysLate === 0) return 'That pack is finished, and a new one starts today.';
  return 'That pack is finished. If you have started another since, choose the day you started that one.';
}
