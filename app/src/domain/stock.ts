import { addDays } from './dates.ts';
import { nextPackStart, packLength, type PillSchedule } from './pill.ts';

/** The app says so this many days before a new pack is needed and there is none. */
const LOW_DAYS = 7;

/** Unopened packs left: what was counted, less each pack started since. */
export function packsLeft(counted: number, startedSince: number): number {
  return Math.max(0, counted - startedSince);
}

/** The day a pack has to start that is not in the drawer yet. */
export function needMoreBy(s: PillSchedule, left: number, today: string): string {
  return addDays(nextPackStart(s, today), left * packLength(s));
}

/** The first day the app says that packs are running low. */
export function lowFrom(needBy: string): string {
  return addDays(needBy, -LOW_DAYS);
}

export function runningLow(needBy: string, today: string): boolean {
  return today >= lowFrom(needBy);
}
