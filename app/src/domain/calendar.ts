import { diffDays } from './dates.ts';
import { plannedDay, type PillSchedule } from './pill.ts';
import { isMissed } from './ring.ts';

export type DoseMark = 'taken' | 'missed' | 'break' | null;
export type BleedMark = 'logged' | 'expected' | null;
export type DayMarks = { dose: DoseMark; bleed: BleedMark };

export type CalendarContext = {
  today: string;
  schedule: PillSchedule | null;
  /** Dose records by date. */
  doses: ReadonlyMap<string, 'taken' | 'skipped'>;
  periods: readonly { startDate: string; lengthDays: number | null }[];
  /** Dates with light, medium or heavy flow logged. */
  bleedingDays: ReadonlySet<string>;
  /** The next period as a range, or null. Not used with a pill schedule: the pack sets the bleed. */
  prediction: { from: string; to: string } | null;
  /** Used for a period with no length of its own. */
  defaultPeriodLength: number;
  /** The first recorded pill, or null if there is none. Earlier days were never tracked, so they are not missed. */
  trackedFrom?: string | null;
};

/** Whether a day that has come was a bleeding day: inside a period, or with light, medium or heavy flow logged. */
export function bled(date: string, c: Pick<CalendarContext, 'today' | 'periods' | 'bleedingDays' | 'defaultPeriodLength'>): boolean {
  if (date > c.today) return false;
  return c.bleedingDays.has(date) || c.periods.some((p) => {
    const d = diffDays(p.startDate, date);
    return d >= 0 && d < (p.lengthDays ?? c.defaultPeriodLength);
  });
}

/**
 * The marks for one calendar day (DESIGN.md, "Day states").
 * A pill day with no record is missed once the day has passed, and shows nothing today or later.
 * Days between a finished pack and the next one started are break days, however many there were. Days to come follow the plan.
 * Bleeding is logged for a day inside a period or with flow logged; expected only for future days in the prediction.
 */
export function dayMarks(date: string, c: CalendarContext): DayMarks {
  let dose: DoseMark = null;
  if (c.schedule) {
    const day = plannedDay(c.schedule, date, c.today);
    if (day.kind === 'break' || (day.kind === 'due' && date < c.today)) dose = 'break';
    else if (day.kind === 'active') {
      const rec = c.doses.get(date);
      if (rec === 'taken') dose = 'taken';
      else if (rec === 'skipped') dose = 'missed';
      else if (c.trackedFrom === undefined ? date < c.today : isMissed(date, c.today, c.trackedFrom)) dose = 'missed';
    }
  }

  const expected = date > c.today && c.prediction !== null && date >= c.prediction.from && date <= c.prediction.to;
  return { dose, bleed: bled(date, c) ? 'logged' : expected ? 'expected' : null };
}

/** The weeks of a month, Monday first, as rows of 7 dates; days outside the month are null. */
export function monthWeeks(year: number, month: number): (string | null)[][] {
  const pad = (n: number) => String(n).padStart(2, '0');
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => `${year}-${pad(month + 1)}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

