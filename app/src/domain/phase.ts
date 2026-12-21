import { inPeriod } from './cycle.ts';
import { pillDay, type Phase, type PillSchedule } from './pill.ts';

/** The tint for today (DESIGN.md, "Which phase applies"), shared by every tab so the colour never differs between screens. */
export function todayPhase(opts: { schedule: PillSchedule | null; lastPeriodStart: string | null; periodLength: number | null; today: string }): Phase {
  if (opts.schedule) {
    const day = pillDay(opts.schedule, opts.today);
    return day.kind === 'before-start' ? 'still' : day.phase;
  }
  return opts.lastPeriodStart !== null && inPeriod(opts.lastPeriodStart, opts.periodLength, opts.today) ? 'rest' : 'still';
}
