import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dayMarks } from './calendar.ts';
import { addDays } from './dates.ts';
import { pillDay, type PillSchedule } from './pill.ts';
import { cycleBeads, packBeads, packRingLabel } from './ring.ts';

const s: PillSchedule = { startDate: '2026-12-01', activeDays: 21, breakDays: 7 };
const at = (schedule: PillSchedule, date: string) => pillDay(schedule, date) as Extract<ReturnType<typeof pillDay>, { kind: 'active' | 'break' }>;
const kinds = (b: readonly { kind: string }[] | null) => b?.map((x) => x.kind);

test('one bead per day, with the break at the end', () => {
  const beads = packBeads(s, at(s, '2026-12-03'), new Map([['2026-12-01', 'taken'], ['2026-12-02', 'skipped']]), '2026-12-03', '2026-12-01');
  assert.equal(beads.length, 28);
  assert.deepEqual(kinds(beads)!.slice(0, 4), ['taken', 'missed', 'plain', 'plain']);
  assert.equal(beads.filter((b) => b.kind === 'break').length, 7);
  assert.equal(beads.findIndex((b) => b.today), 2);
  assert.equal(packRingLabel(s, at(s, '2026-12-03'), beads), 'Day 3 of 28, 1 pill taken, 1 missed, break from day 22');
});

test('days before the first recorded pill are not missed, on the ring or in the calendar', () => {
  const doses = new Map([['2026-12-10', 'taken']] as const);
  const beads = packBeads(s, at(s, '2026-12-12'), doses, '2026-12-12', '2026-12-10');
  assert.deepEqual(kinds(beads)!.slice(8, 12), ['plain', 'taken', 'missed', 'plain']);
  assert.ok(packBeads(s, at(s, '2026-12-12'), new Map(), '2026-12-12', null).every((b) => b.kind !== 'missed'));
  const ctx = { today: '2026-12-12', schedule: s, doses, periods: [], bleedingDays: new Set<string>(), prediction: null, defaultPeriodLength: 5, trackedFrom: '2026-12-10' };
  assert.equal(dayMarks('2026-12-09', ctx).dose, null);
  assert.equal(dayMarks('2026-12-11', ctx).dose, 'missed');
});

test('a long pack has one bead per week', () => {
  const long: PillSchedule = { startDate: '2026-12-01', activeDays: 84, breakDays: 7 };
  const beads = packBeads(long, at(long, '2026-12-16'), new Map(), '2026-12-16', null);
  assert.equal(beads.length, 13);
  assert.equal(beads.findIndex((b) => b.today), 2);
  assert.deepEqual(kinds(beads)!.slice(0, 3), ['past', 'past', 'plain']);
  assert.equal(beads[12].kind, 'break');
});

test('a cycle runs to the last expected day, and grows when the period is late', () => {
  const prediction = { from: '2026-12-28', to: '2026-12-30', basis: 'history' } as const;
  const beads = cycleBeads({ lastStart: '2026-12-01', periodDays: 5, prediction, today: '2026-12-10' });
  assert.equal(beads!.length, 30);
  assert.equal(beads!.filter((b) => b.kind === 'bleed').length, 5);
  assert.equal(beads!.filter((b) => b.kind === 'expected').length, 3);
  const late = cycleBeads({ lastStart: '2026-12-01', periodDays: 5, prediction, today: addDays('2026-12-30', 4) });
  assert.equal(late!.length, 34);
  assert.equal(late!.filter((b) => b.kind === 'expected').length, 0);
  assert.ok(late!.at(-1)!.today);
});

test('bleeding is only drawn for days that have come, and no estimate means no ring', () => {
  const prediction = { from: '2026-12-28', to: '2026-12-30', basis: 'reported' } as const;
  assert.equal(cycleBeads({ lastStart: '2026-12-01', periodDays: 5, prediction, today: '2026-12-02' })!.filter((b) => b.kind === 'bleed').length, 2);
  assert.equal(cycleBeads({ lastStart: '2026-12-01', periodDays: 5, prediction: null, today: '2026-12-02' }), null);
  assert.equal(cycleBeads({ lastStart: '2026-12-01', periodDays: 5, prediction, today: '2027-03-02' }), null);
});
