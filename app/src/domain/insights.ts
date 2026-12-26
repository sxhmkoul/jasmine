import type { Gap } from './cycle.ts';
import { addDays, diffDays } from './dates.ts';
import { packDayOf, isMissed } from './ring.ts';
import { packLength, type PillSchedule } from './pill.ts';

type Range = { from: string; to: string };
const overlaps = (ranges: readonly Range[], from: string, to: string) => ranges.some((r) => r.from < to && r.to > from);

/** One cycle as a bar. `to` is its last day, or null for the cycle that is still running. */
export type CycleRow = { from: string; to: string | null; days: number; periodDays: number; counted: boolean };

/** The last cycles, newest first. Cycles that overlap time on the pill are left out: the pack sets those bleeds. */
export function cycleRows(c: { periods: readonly { startDate: string; lengthDays: number | null }[]; gaps: readonly Gap[]; pill: readonly Range[]; onPill: boolean; today: string; defaultLength: number; max?: number }): CycleRow[] {
  const lengths = new Map(c.periods.map((p) => [p.startDate, p.lengthDays ?? c.defaultLength]));
  const rows: CycleRow[] = c.gaps
    .filter((g) => !overlaps(c.pill, g.from, g.to))
    .map((g) => ({ from: g.from, to: addDays(g.to, -1), days: g.days, periodDays: Math.min(lengths.get(g.from) ?? c.defaultLength, g.days), counted: g.status === 'counted' }));
  const last = c.periods.at(-1);
  if (last && !c.onPill && !overlaps(c.pill, last.startDate, c.today)) {
    const days = diffDays(last.startDate, c.today) + 1;
    rows.push({ from: last.startDate, to: null, days, periodDays: Math.min(lengths.get(last.startDate) ?? c.defaultLength, days), counted: false });
  }
  return rows.reverse().slice(0, c.max ?? 6);
}

/** Shortest and longest counted cycle, once there are two to compare. */
export function cycleRange(rows: readonly CycleRow[]): { min: number; max: number } | null {
  const days = rows.filter((r) => r.counted).map((r) => r.days);
  return days.length < 2 ? null : { min: Math.min(...days), max: Math.max(...days) };
}

/** Which day of its cycle a date was, or null before the first period, on the pill, or too long after a period to say. */
export function cycleDayOf(starts: readonly string[], pill: readonly Range[], date: string): number | null {
  const start = [...starts].reverse().find((s) => s <= date);
  if (!start || pill.some((r) => date >= r.from && date <= r.to)) return null;
  const day = diffDays(start, date) + 1;
  return day > 60 ? null : day;
}

export type SymptomRow = { name: string; count: number; days: { day: number; count: number }[] };

/** What was logged most, with the days it fell on. Needs two logs, because one says nothing about when. */
export function symptomRows(logs: readonly { name: string; date: string }[], dayOf: (date: string) => number | null, max = 6): SymptomRow[] {
  const byName = new Map<string, Map<number, number>>();
  for (const { name, date } of logs) {
    const day = dayOf(date);
    if (day === null) continue;
    const days = byName.get(name) ?? new Map<number, number>();
    days.set(day, (days.get(day) ?? 0) + 1);
    byName.set(name, days);
  }
  return [...byName]
    .map(([name, days]) => ({ name, count: [...days.values()].reduce((a, b) => a + b, 0), days: [...days].sort((a, b) => a[0] - b[0]).map(([day, count]) => ({ day, count })) }))
    .filter((r) => r.count >= 2)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, max);
}

/** [1, 2, 3, 26] → "days 1–3, 26". After four groups it says how many days are left. */
export function daysText(days: readonly number[]): string {
  const groups: [number, number][] = [];
  for (const d of days) {
    const g = groups.at(-1);
    if (g && d === g[1] + 1) g[1] = d;
    else groups.push([d, d]);
  }
  const shown = groups.slice(0, 4).map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
  const rest = groups.slice(4).reduce((n, [a, b]) => n + b - a + 1, 0);
  return `${days.length === 1 ? 'day' : 'days'} ${shown}${rest ? ` and ${rest} more` : ''}`;
}

/** Pills taken and missed in one pack. `to` is its last day, or null for the pack in use. */
export type PackRow = { from: string; to: string | null; taken: number; missed: number };

/** The last packs, newest first, from the first recorded pill on. Today counts only once it is answered. */
export function packRows(s: PillSchedule, doses: ReadonlyMap<string, 'taken' | 'skipped'>, today: string, trackedFrom: string | null, max = 4): PackRow[] {
  const rows: PackRow[] = [];
  if (trackedFrom === null) return rows;
  for (let i = s.packs.length - 1; i >= 0 && rows.length < max; i--) {
    const start = s.packs[i];
    const next: string | undefined = s.packs[i + 1];
    const planned = addDays(start, packLength(s) - 1);
    // A pack left early ends the day before the next one was started.
    const end = next && next <= planned ? addDays(next, -1) : planned;
    if (end < trackedFrom) break;
    let taken = 0;
    let missed = 0;
    for (let d = 0; d < s.activeDays; d++) {
      const date = addDays(start, d);
      if (date > end) break;
      const status = doses.get(date);
      if (status === 'taken') taken++;
      else if (status === 'skipped' || isMissed(date, today, trackedFrom)) missed++;
    }
    rows.push({ from: start, to: end < today ? end : null, taken, missed });
  }
  return rows;
}

export { packDayOf };
