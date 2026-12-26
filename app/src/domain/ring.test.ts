import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bled, dayMarks } from './calendar.ts';
import { addDays } from './dates.ts';
import { pillDay, type PackDay, type PillSchedule } from './pill.ts';
import { beadAt, beadText, cycleBeads, onBeads, packBeads, packRingLabel } from './ring.ts';

const s: PillSchedule = { packs: ['2026-12-01'], activeDays: 21, breakDays: 7 };
const at = (schedule: PillSchedule, date: string) => pillDay(schedule, date) as PackDay;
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

test('a touch picks the nearest bead by its angle', () => {
  const size = 312;
  for (const count of [28, 35, 13]) {
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5) / count) * 2 * Math.PI;
      const at = (r: number) => beadAt(count, size, size / 2 + r * Math.sin(a), size / 2 - r * Math.cos(a));
      assert.equal(at(137), i);
      assert.equal(at(100), i);
    }
  }
  assert.ok(onBeads(size, 156, 19));
  assert.ok(!onBeads(size, 156, 156));
  assert.ok(!onBeads(size, 156, 80));
});

test('each bead knows its day and says what it is', () => {
  const beads = packBeads(s, at(s, '2026-12-03'), new Map([['2026-12-01', 'taken'], ['2026-12-02', 'skipped']]), '2026-12-03', '2026-12-01');
  assert.equal(beads[0].date, '2026-12-01');
  assert.equal(beads[27].date, '2026-12-28');
  const say = (i: number) => beadText(beads[i], '2026-12-03');
  assert.deepEqual([say(0), say(1), say(2), say(3), say(27)], ['Pill taken', 'Pill missed', 'Today', 'Still to come', 'Break day, still to come']);
  const long: PillSchedule = { packs: ['2026-12-01'], activeDays: 84, breakDays: 7 };
  assert.ok(packBeads(long, at(long, '2026-12-16'), new Map(), '2026-12-16', null).every((b) => b.date === null));
});

test('a long pack has one bead per week', () => {
  const long: PillSchedule = { packs: ['2026-12-01'], activeDays: 84, breakDays: 7 };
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

test('a break day with bleeding shows the bleeding, and a pill day still shows the pill', () => {
  const s = { activeDays: 21, breakDays: 7, packs: ['2026-12-01'] };
  const today = '2026-12-24';
  const bleeding = new Set(['2026-12-05', '2026-12-23', '2026-12-24', '2026-12-25']);
  const beads = packBeads(s, at(s, today), new Map([['2026-12-05', 'taken']]), today, '2026-12-05', (d) => bled(d, { today, periods: [], bleedingDays: bleeding, defaultPeriodLength: 5 }));
  assert.equal(beads[4].kind, 'taken');
  assert.deepEqual(beads.slice(21).map((b) => b.kind), ['break', 'bleed', 'bleed', 'break', 'break', 'break', 'break']);
  assert.equal(beadText(beads[22], today), 'Break day, bleeding');
  assert.match(packRingLabel(s, at(s, today), beads), /2 days of bleeding, break from day 22/);
});
