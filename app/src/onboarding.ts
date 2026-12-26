import { create } from 'zustand';

import { packStartFromNumber } from '@/domain/cycle';
import type { Country } from '@/domain/pills';

/** Answers collected during onboarding. Nothing is saved until the last step. */
type State = {
  trackPeriods: boolean;
  trackMethod: boolean;
  tryingToConceive: boolean;
  lastPeriodStart: string | null;
  periodLength: number | null;
  cycleLength: number | null;
  irregular: boolean;
  country: Country | null;
  /** Null until she picks one. `brand` is null for a pill that is not in the list. */
  pill: { brand: string | null; activeDays: number; breakDays: number } | null;
  /** How she tells us where she is in the pack. */
  packMode: 'date' | 'number';
  packStartDate: string | null;
  pillNumber: number;
  set: (patch: Partial<Omit<State, 'set'>>) => void;
};

const initial: Omit<State, 'set'> = {
  trackPeriods: true,
  trackMethod: false,
  tryingToConceive: false,
  lastPeriodStart: null,
  periodLength: 5,
  cycleLength: 28,
  irregular: false,
  country: null,
  pill: null,
  packMode: 'date',
  packStartDate: null,
  pillNumber: 1,
};

export const useOnboarding = create<State>((set) => ({ ...initial, set: (patch) => set(patch) }));

/** The day the current pack started, from either way of answering. Null until answered. */
export function packStart(a: Pick<State, 'packMode' | 'packStartDate' | 'pillNumber' | 'pill'>, today: string): string | null {
  if (!a.pill) return null;
  return a.packMode === 'date' ? a.packStartDate : packStartFromNumber(today, a.pillNumber, a.pill.activeDays + a.pill.breakDays);
}

/** Forget everything entered during onboarding, for a fresh start after all data is deleted. */
export function resetOnboarding() {
  useOnboarding.setState(initial);
}
