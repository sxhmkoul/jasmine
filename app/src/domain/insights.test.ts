import assert from 'node:assert/strict';
import { test } from 'node:test';

import { classifyGaps } from './cycle.ts';
import { addDays } from './dates.ts';
import { cycleDayOf, cycleRange, cycleRows, daysText, packRows, symptomRows } from './insights.ts';

const starts = ['2026-09-01', '2026-09-29', '2026-10-29', '2026-12-20'];
const periods = starts.map((startDate, i) => ({ startDate, lengthDays: i === 1 ? 4 : null }));
const base = { periods, gaps: classifyGaps(starts, 28, false), pill: [], onPill: false, today: '2026-12-24', defaultLength: 5 };

test('cycles are newest first, with the running one on top and a doubtful gap not counted', () => {
  const rows = cycleRows(base);
  assert.deepEqual(rows.map((r) => [r.from, r.to, r.days, r.counted]), [
    ['2026-12-20', null, 5, false],
    ['2026-10-29', '2026-12-19', 52, false],
    ['2026-09-29', '2026-10-28', 30, true],
    ['2026-09-01', '2026-09-28', 28, true],
  ]);
  assert.equal(rows[2].periodDays, 4);
  assert.deepEqual(cycleRange(rows), { min: 28, max: 30 });
  assert.equal(cycleRange(rows.slice(0, 3)), null);
});

test('time on the pill is not a cycle', () => {
  const pill = [{ from: '2026-10-01', to: '2026-12-24' }];
  assert.deepEqual(cycleRows({ ...base, pill, onPill: true }).map((r) => r.from), ['2026-09-01']);
  assert.equal(cycleDayOf(starts, pill, '2026-11-01'), null);
  assert.equal(cycleDayOf(starts, pill, '2026-09-03'), 3);
  assert.equal(cycleDayOf(starts, [], '2026-08-01'), null);
});

test('symptoms need two logs and are sorted by how often they were logged', () => {
  const logs = [
    { name: 'Cramps', date: '2026-09-01' }, { name: 'Cramps', date: '2026-09-29' }, { name: 'Cramps', date: '2026-09-30' },
    { name: 'Acne', date: '2026-09-25' }, { name: 'Tired', date: '2026-09-02' }, { name: 'Tired', date: '2026-09-04' },
  ];
  const rows = symptomRows(logs, (d) => cycleDayOf(starts, [], d));
  assert.deepEqual(rows, [
    { name: 'Cramps', count: 3, days: [{ day: 1, count: 2 }, { day: 2, count: 1 }] },
    { name: 'Tired', count: 2, days: [{ day: 2, count: 1 }, { day: 4, count: 1 }] },
  ]);
});

test('days are written as ranges', () => {
  assert.equal(daysText([3]), 'day 3');
  assert.equal(daysText([1, 2, 3, 26]), 'days 1–3, 26');
  assert.equal(daysText([1, 3, 5, 7, 9, 10]), 'days 1, 3, 5, 7 and 2 more');
});

test('packs count from the first recorded pill, and today only once answered', () => {
  const s = { packs: ['2026-11-01', '2026-11-29'], activeDays: 21, breakDays: 7 };
  const doses = new Map([['2026-11-20', 'taken'], ['2026-11-21', 'skipped'], ['2026-11-29', 'taken'], ['2026-12-01', 'taken']] as const);
  assert.deepEqual(packRows(s, doses, '2026-12-02', '2026-11-20'), [
    { from: '2026-11-29', to: null, taken: 2, missed: 1 },
    { from: '2026-11-01', to: '2026-11-28', taken: 1, missed: 1 },
  ]);
  assert.deepEqual(packRows(s, new Map(), '2026-12-02', null), []);
});

test('a pack left early ends when the next one starts, and days between packs belong to neither', () => {
  const taken = (from: string, n: number) => Array.from({ length: n }, (_, i) => [addDays(from, i), 'taken'] as const);
  const early = { packs: ['2026-11-01', '2026-11-16'], activeDays: 21, breakDays: 7 };
  assert.deepEqual(packRows(early, new Map([...taken('2026-11-01', 15), ...taken('2026-11-16', 2)]), '2026-11-18', '2026-11-01'), [
    { from: '2026-11-16', to: null, taken: 2, missed: 0 },
    { from: '2026-11-01', to: '2026-11-15', taken: 15, missed: 0 },
  ]);
  const late = { packs: ['2026-11-01', '2026-12-05'], activeDays: 21, breakDays: 7 };
  assert.deepEqual(packRows(late, new Map([...taken('2026-11-01', 21), ...taken('2026-12-05', 1)]), '2026-12-05', '2026-11-01'), [
    { from: '2026-12-05', to: null, taken: 1, missed: 0 },
    { from: '2026-11-01', to: '2026-11-28', taken: 21, missed: 0 },
  ]);
});
