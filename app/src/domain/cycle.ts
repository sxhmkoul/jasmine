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

/**
 * Next period as a range, never one date.
 * Two or more completed cycles: the shortest to longest of the last six, widened to at least ±1 day.
 * Fewer: the person's own usual length ± 2 days (± 5 if they said their cycles are irregular).
 * No usual length and no history: no prediction.
 */
export function predictNext(
  starts: readonly string[],
  reportedLength: number | null,
  irregular: boolean,
): Prediction | null {
  if (starts.length === 0) return null;
  const last = starts[starts.length - 1];
  const lengths = cycleLengths(starts).slice(-6);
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
