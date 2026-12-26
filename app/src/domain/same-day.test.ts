import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { PillSchedule } from './pill.ts';
import { sameDayOfCycle, sameDayOfPack } from './same-day.ts';

const s: PillSchedule = { packs: ['2026-09-01', '2026-09-29', '2026-10-10', '2026-11-20', '2026-12-18'], activeDays: 21, breakDays: 7 };

test('the same day of earlier packs, newest first', () => {
  assert.deepEqual(sameDayOfPack(s, '2026-12-20', 9), [
    { start: '2026-11-20', date: '2026-11-22' },
    { start: '2026-10-10', date: '2026-10-12' },
    { start: '2026-09-29', date: '2026-10-01' },
    { start: '2026-09-01', date: '2026-09-03' },
  ]);
  assert.equal(sameDayOfPack(s, '2026-12-20', 2).length, 2);
});

test('a pack that ended before that day is left out', () => {
  // The pack from 29 September was replaced after 11 days, so it has no day 15.
  assert.deepEqual(sameDayOfPack(s, '2026-12-04', 9).map((x) => x.start), ['2026-10-10', '2026-09-01']);
});

test('no days for the first pack, for a day with no pack, or before the first', () => {
  assert.deepEqual(sameDayOfPack(s, '2026-09-03', 9), []);
  assert.deepEqual(sameDayOfPack(s, '2026-11-15', 9), []);
  assert.deepEqual(sameDayOfPack(s, '2026-08-01', 9), []);
});

test('the same day of earlier cycles', () => {
  const starts = ['2026-10-01', '2026-10-28', '2026-11-26'];
  assert.deepEqual(sameDayOfCycle(starts, '2026-11-28', 6), [{ start: '2026-10-28', date: '2026-10-30' }, { start: '2026-10-01', date: '2026-10-03' }]);
  assert.deepEqual(sameDayOfCycle(starts, '2026-12-23', 6), [{ start: '2026-10-28', date: '2026-11-24' }]);
  assert.deepEqual(sameDayOfCycle(starts, '2026-09-30', 6), []);
  assert.deepEqual(sameDayOfCycle([], '2026-09-30', 6), []);
});
