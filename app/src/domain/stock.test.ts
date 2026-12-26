import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lowFrom, needMoreBy, packsLeft, runningLow } from './stock.ts';

const s = { packs: ['2026-12-01'], activeDays: 21, breakDays: 7 };

test('packs left go down with each pack started, and never below none', () => {
  assert.equal(packsLeft(3, 0), 3);
  assert.equal(packsLeft(3, 2), 1);
  assert.equal(packsLeft(1, 2), 0);
});

test('the day another pack is needed', () => {
  assert.equal(needMoreBy(s, 0, '2026-12-10'), '2026-12-29', 'the day the next pack should start');
  assert.equal(needMoreBy(s, 2, '2026-12-10'), '2027-02-23');
  assert.equal(needMoreBy(s, 0, '2027-01-02'), '2027-01-02', 'already late');
});

test('low from a week before', () => {
  assert.equal(lowFrom('2026-12-29'), '2026-12-22');
  assert.equal(runningLow('2026-12-29', '2026-12-21'), false);
  assert.equal(runningLow('2026-12-29', '2026-12-22'), true);
  assert.equal(runningLow('2026-12-29', '2026-12-29'), true);
});
