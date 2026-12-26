import { addDays, toYmd } from './dates.ts';
import { pillDay, type Phase, type PillDay, type PillSchedule } from './pill.ts';
import { lookOf, type Look } from './pills.ts';

export type RingTime = { hour: number; minute: number };

/** How long the beeps go on when nobody picks up the phone. */
export const RING_MINUTES = [1, 3, 5, 10] as const;

/** Looking further ahead than the longest break is enough to find the next pill. */
const HORIZON = 60;

function momentOn(date: string, t: RingTime): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, t.hour, t.minute);
}

/**
 * The next day the reminder should ring. With a pill, that is a day with a pill to take or a new pack to start, and not a
 * day already answered or a break. Without one it is simply the next time the clock gets there.
 */
export function nextRing(schedule: PillSchedule | null, answered: ReadonlySet<string>, now: Date, t: RingTime): { date: string; day: PillDay | null } {
  const today = toYmd(now);
  const first = momentOn(today, t) > now ? today : addDays(today, 1);
  if (!schedule) return { date: first, day: null };
  for (let i = 0; i < HORIZON; i++) {
    const date = addDays(first, i);
    const day = pillDay(schedule, date);
    if (day.kind === 'due' || (day.kind === 'active' && !answered.has(date))) return { date, day };
  }
  return { date: first, day: pillDay(schedule, first) };
}

/** The last day the reminder could have rung for. If that day is answered, nothing should still be ringing. */
export function lastRing(now: Date, t: RingTime): string {
  const today = toYmd(now);
  return momentOn(today, t) <= now ? today : addDays(today, -1);
}

export type RingWords = {
  picture: Look | 'mark';
  title: string;
  /** Left out when the pop-up rings on another day than it was written for. */
  line?: string;
  done: string;
  later: string;
  skip?: string;
  /** {time} is filled in by the phone. */
  taken: string;
  after?: string;
  skipped?: string;
  phase: Phase;
};

const LATER = 'In 10 minutes';

/** Says nothing about what it is for, because it shows over the lock screen. */
const PRIVATE: RingWords = { picture: 'mark', title: 'Reminder', done: 'Done', later: LATER, taken: 'Done at {time}', phase: 'still' };

function leftText(n: number, activeDays: number): string {
  const pack = activeDays > 28 ? 'pack' : 'strip';
  if (n === 0) return `That was the last pill in this ${pack}`;
  return `${n} ${n === 1 ? 'pill' : 'pills'} left in this ${pack}`;
}

/** What the pop-up says on a day. Only a person who asked for it sees the pill there. */
export function ringWords(showsPill: boolean, pill: { brand: string | null; schedule: PillSchedule } | null, day: PillDay | null): RingWords {
  if (!showsPill || !pill || !day || (day.kind !== 'active' && day.kind !== 'due')) return PRIVATE;
  const { activeDays } = pill.schedule;
  const words = { picture: lookOf(pill.brand), title: 'Time for today’s pill', done: 'I took it', later: LATER, taken: 'Taken at {time}' };
  // There is no pack yet to skip a pill in.
  if (day.kind === 'due') return { ...words, line: 'The first pill of a new pack', after: leftText(activeDays - 1, activeDays), phase: 'renew' };
  return { ...words, line: `Day ${day.packDay} of your pack`, skip: 'Skip today', skipped: 'Skipped today', after: leftText(activeDays - day.dayInPhase, activeDays), phase: day.phase };
}
