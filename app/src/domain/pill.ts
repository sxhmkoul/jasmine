import { addDays, diffDays } from './dates.ts';

export type Phase = 'renew' | 'glow' | 'settle' | 'rest' | 'still';

export type PillSchedule = {
  /** Date the first pack was started. Later packs follow back to back. */
  startDate: string;
  activeDays: number;
  /** 0 for a continuous pack. */
  breakDays: number;
};

export type PillDay =
  | { kind: 'before-start'; daysUntilStart: number }
  | {
      kind: 'active' | 'break';
      /** 1-based day within the current pack, break days included. */
      packDay: number;
      packLength: number;
      packStart: string;
      /** 1-based day among active pills, or among break days. */
      dayInPhase: number;
      /** Days until the break starts; null when the pack has no break. */
      daysUntilBreak: number | null;
      /** Days until the next pack starts (0 never: the next pack starts tomorrow at the earliest, so 1). */
      daysUntilNextPack: number;
      phase: Phase;
    };

/** A pack is its active pills followed by its break. A pack with no break repeats every `activeDays`. */
export function packLength(s: PillSchedule): number {
  return s.activeDays + s.breakDays;
}

/** Start date of the pack that contains `date`, or null before the first pack. */
export function packStartFor(s: PillSchedule, date: string): string | null {
  const offset = diffDays(s.startDate, date);
  if (offset < 0) return null;
  const n = Math.floor(offset / packLength(s));
  return addDays(s.startDate, n * packLength(s));
}

/**
 * Phase colour for a day (see DESIGN.md, "Which phase applies").
 * Active days fall in thirds: Renew, Glow, Settle. Break days are Rest.
 * A pack with no break repeats thirds of each 28 days.
 */
export function phaseFor(s: PillSchedule, indexInPack: number): Phase {
  if (indexInPack >= s.activeDays) return 'rest';
  const span = s.breakDays === 0 ? 28 : s.activeDays;
  const position = (indexInPack % span) / span;
  if (position < 1 / 3) return 'renew';
  if (position < 2 / 3) return 'glow';
  return 'settle';
}

export function pillDay(s: PillSchedule, today: string): PillDay {
  const offset = diffDays(s.startDate, today);
  if (offset < 0) return { kind: 'before-start', daysUntilStart: -offset };
  const length = packLength(s);
  const index = offset % length;
  const isActive = index < s.activeDays;
  return {
    kind: isActive ? 'active' : 'break',
    packDay: index + 1,
    packLength: length,
    packStart: addDays(today, -index),
    dayInPhase: isActive ? index + 1 : index - s.activeDays + 1,
    daysUntilBreak: s.breakDays === 0 ? null : isActive ? s.activeDays - index : null,
    daysUntilNextPack: length - index,
    phase: phaseFor(s, index),
  };
}

/** True when `date` is a day on which a pill is due. */
export function isPillDay(s: PillSchedule, date: string): boolean {
  const d = pillDay(s, date);
  return d.kind === 'active';
}

/**
 * The date to ask about ("Did you take Wednesday's pill?"): yesterday, if it was
 * a pill day on or after the start date and no dose is recorded for it.
 */
export function questionDate(s: PillSchedule, today: string, recordedDates: ReadonlySet<string>): string | null {
  const yesterday = addDays(today, -1);
  if (!isPillDay(s, yesterday)) return null;
  return recordedDates.has(yesterday) ? null : yesterday;
}

export function title(day: PillDay): string {
  if (day.kind === 'before-start') return day.daysUntilStart === 1 ? 'Your pack starts tomorrow' : `Your pack starts in ${day.daysUntilStart} days`;
  return `Day ${day.packDay} of your pill pack`;
}

export function subtitle(day: PillDay): string {
  if (day.kind === 'before-start') return 'Nothing to take yet';
  if (day.kind === 'break') {
    return day.daysUntilNextPack === 1 ? 'New pack starts tomorrow' : `New pack starts in ${day.daysUntilNextPack} days`;
  }
  if (day.daysUntilBreak === null) return 'No break in this pack';
  return day.daysUntilBreak === 1 ? 'Break starts tomorrow' : `Break starts in ${day.daysUntilBreak} days`;
}
