import type { Prediction } from './cycle.ts';
import { addDays, diffDays } from './dates.ts';
import { pillDay, phaseFor, packLength, type PackDay, type Phase, type PillSchedule } from './pill.ts';

/**
 * One mark on the ring on Today. 'plain' is a day with nothing to say: still to come, or before the first recorded pill.
 * 'past' is an ordinary day that has gone by, in a cycle without a pill or as a whole week of a long pack.
 */
export type Bead = {
  kind: 'taken' | 'missed' | 'break' | 'bleed' | 'expected' | 'past' | 'plain';
  today: boolean;
  phase: Phase;
  /** The day it stands for, or null for a bead that is a whole week. */
  date: string | null;
};

/** Above this many days the beads would be too small to tell apart, so a pack gets one bead per week. */
const MAX_DAYS = 42;
/** A cycle longer than this is drawn as text only. */
const MAX_CYCLE = 60;

/**
 * A pill day with no record is missed once it has passed, but only from the first recorded pill on: days before that
 * were never tracked, for example when someone sets the app up in the middle of a pack.
 */
export function isMissed(date: string, today: string, trackedFrom: string | null): boolean {
  return date < today && trackedFrom !== null && date >= trackedFrom;
}

/** The current pack, starting at the top of the ring. A break day with bleeding shows the bleeding; on a pill day the pill comes first. */
export function packBeads(s: PillSchedule, day: PackDay, doses: ReadonlyMap<string, 'taken' | 'skipped'>, today: string, trackedFrom: string | null, bled: (date: string) => boolean = () => false): Bead[] {
  const length = packLength(s);
  if (length > MAX_DAYS) {
    const now = Math.floor((day.packDay - 1) / 7);
    return Array.from({ length: Math.ceil(length / 7) }, (_, week) => {
      const isBreak = week * 7 >= s.activeDays;
      return { kind: isBreak ? 'break' : week < now ? 'past' : 'plain', today: week === now, phase: phaseFor(s, week * 7), date: null };
    });
  }
  return Array.from({ length }, (_, i) => {
    const date = addDays(day.packStart, i);
    const status = doses.get(date);
    const kind = i >= s.activeDays ? (bled(date) ? 'bleed' : 'break') : status === 'taken' ? 'taken' : status === 'skipped' || isMissed(date, today, trackedFrom) ? 'missed' : 'plain';
    return { kind, today: date === today, phase: phaseFor(s, i), date };
  });
}

/** The current cycle, up to the last day the next period is expected. Null when there is no estimate to draw. */
export function cycleBeads(c: { lastStart: string; periodDays: number; prediction: Prediction | null; today: string }): Bead[] | null {
  if (!c.prediction) return null;
  const now = diffDays(c.lastStart, c.today);
  const length = Math.max(diffDays(c.lastStart, c.prediction.to), now) + 1;
  if (length > MAX_CYCLE) return null;
  return Array.from({ length }, (_, i) => {
    const date = addDays(c.lastStart, i);
    const expected = date > c.today && date >= c.prediction!.from && date <= c.prediction!.to;
    return { kind: i <= now && i < c.periodDays ? 'bleed' : expected ? 'expected' : i <= now ? 'past' : 'plain', today: i === now, phase: 'still', date };
  });
}

/** The bead nearest to a point on the ring, by its angle. Bead 0 sits just after the top, and they run clockwise. */
export function beadAt(count: number, size: number, x: number, y: number): number {
  const turn = Math.atan2(x - size / 2, size / 2 - y) / (2 * Math.PI);
  return Math.floor(((turn + 1) % 1) * count) % count;
}

/** Whether a touch at this point is on the beads, and not on the words inside the ring. */
export function onBeads(size: number, x: number, y: number): boolean {
  return Math.hypot(x - size / 2, y - size / 2) > size / 2 - 62;
}

/** What one day on the ring says about itself. */
export function beadText(b: Bead, today: string): string {
  if (b.date !== null && b.date > today) return b.kind === 'expected' ? 'Period expected · Prediction' : b.kind === 'break' ? 'Break day, still to come' : 'Still to come';
  if (b.kind === 'taken') return 'Pill taken';
  if (b.kind === 'missed') return 'Pill missed';
  if (b.kind === 'break') return 'Break day';
  // Only a pack has a Rest phase, so this is its break.
  if (b.kind === 'bleed') return b.phase === 'rest' ? 'Break day, bleeding' : 'Period day';
  if (b.today) return 'Today';
  return b.kind === 'plain' ? 'Nothing marked' : 'Ordinary day';
}

/** What a screen reader says for the ring. */
export function packRingLabel(s: PillSchedule, day: PackDay, beads: readonly Bead[]): string {
  const count = (k: Bead['kind']) => beads.filter((b) => b.kind === k).length;
  const parts = [`Day ${day.packDay} of ${packLength(s)}`];
  if (packLength(s) <= MAX_DAYS) {
    parts.push(`${count('taken')} ${count('taken') === 1 ? 'pill' : 'pills'} taken`);
    if (count('missed')) parts.push(`${count('missed')} missed`);
  }
  if (count('bleed')) parts.push(`${count('bleed')} ${count('bleed') === 1 ? 'day' : 'days'} of bleeding`);
  if (s.breakDays) parts.push(`break from day ${s.activeDays + 1}`);
  return parts.join(', ');
}

/** The day of a pack for any date, or null when no pack was in use. Shared by Insights. */
export function packDayOf(s: PillSchedule, date: string): number | null {
  const d = pillDay(s, date);
  return d.kind === 'active' || d.kind === 'break' ? d.packDay : null;
}
