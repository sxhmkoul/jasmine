import { addDays, diffDays } from './dates.ts';
import { packStartFor, pillDay, type PillSchedule } from './pill.ts';

/** The same day of an earlier pack or cycle, and the day that pack or cycle began. */
export type SameDay = { start: string; date: string };

/** The same day counted from each earlier start, newest first. A stretch that ended before reaching that day is left out. */
function before(starts: readonly string[], start: string, date: string, limit: number): SameDay[] {
  const day = diffDays(start, date);
  return starts
    .map((s, i) => ({ start: s, date: addDays(s, day), next: starts[i + 1] }))
    .filter((x) => x.start < start && x.next !== undefined && x.date < x.next)
    .map(({ start: s, date: d }) => ({ start: s, date: d }))
    .reverse()
    .slice(0, limit);
}

/** This day in earlier packs, or an empty list when the date is not in a pack. */
export function sameDayOfPack(s: PillSchedule, date: string, limit: number): SameDay[] {
  const day = pillDay(s, date);
  if (day.kind !== 'active' && day.kind !== 'break') return [];
  return before(s.packs, packStartFor(s, date)!, date, limit);
}

/** This day in earlier cycles, from the first day of each period, oldest first. */
export function sameDayOfCycle(starts: readonly string[], date: string, limit: number): SameDay[] {
  const start = starts.findLast((x) => x <= date);
  return start === undefined ? [] : before(starts, start, date, limit);
}
