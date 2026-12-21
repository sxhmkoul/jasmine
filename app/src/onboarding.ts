import { create } from 'zustand';

/** Answers collected during onboarding. Nothing is saved until the last step. */
type State = {
  trackPeriods: boolean;
  trackMethod: boolean;
  tryingToConceive: boolean;
  lastPeriodStart: string | null;
  periodLength: number | null;
  cycleLength: number | null;
  irregular: boolean;
  activeDays: number;
  breakDays: number;
  /** How she tells us where she is in the pack. */
  packMode: 'date' | 'number';
  packStartDate: string | null;
  pillNumber: number;
  set: (patch: Partial<Omit<State, 'set'>>) => void;
};

export const useOnboarding = create<State>((set) => ({
  trackPeriods: true,
  trackMethod: false,
  tryingToConceive: false,
  lastPeriodStart: null,
  periodLength: 5,
  cycleLength: 28,
  irregular: false,
  activeDays: 21,
  breakDays: 7,
  packMode: 'date',
  packStartDate: null,
  pillNumber: 1,
  set: (patch) => set(patch),
}));
