import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pillDay, type PillSchedule } from './pill.ts';
import { lastRing, nextRing, ringWords } from './reminder.ts';

const yasmin: PillSchedule = { activeDays: 21, breakDays: 7, packs: ['2026-12-01'] };
const nine = { hour: 21, minute: 0 };
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);
const none = new Set<string>();

test('rings today when the time is still to come, and tomorrow when it has passed', () => {
  assert.equal(nextRing(yasmin, none, at(10, 12), nine).date, '2026-12-10');
  assert.equal(nextRing(yasmin, none, at(10, 21), nine).date, '2026-12-11');
  assert.equal(nextRing(null, none, at(10, 22), nine).date, '2026-12-11');
});

test('does not ring for a pill that is already marked', () => {
  assert.equal(nextRing(yasmin, new Set(['2026-12-10']), at(10, 12), nine).date, '2026-12-11');
});

test('stays quiet in the break and rings again on the day of the new pack', () => {
  // Pills on 1 to 21 December, no pills on 22 to 28, new pack on the 29th.
  const next = nextRing(yasmin, new Set(['2026-12-21']), at(21, 12), nine);
  assert.equal(next.date, '2026-12-29');
  assert.equal(next.day?.kind, 'due');
  assert.equal(nextRing(yasmin, none, at(25, 12), nine).date, '2026-12-29');
  // It goes on every day until the pack is started.
  assert.equal(nextRing(yasmin, none, at(29, 22), nine).date, '2026-12-30');
});

test('without a pill it rings every day', () => {
  assert.equal(nextRing(null, new Set(['2026-12-10']), at(10, 12), nine).date, '2026-12-10');
});

test('knows the last day it could have rung for, after midnight too', () => {
  assert.equal(lastRing(at(10, 21), nine), '2026-12-10');
  assert.equal(lastRing(at(11, 0, 10), nine), '2026-12-10');
});

test('the private pop-up never says what it is for', () => {
  const day = pillDay(yasmin, '2026-12-17');
  for (const words of [ringWords(false, { brand: 'Yasmin', schedule: yasmin }, day), ringWords(true, null, null)]) {
    assert.doesNotMatch(JSON.stringify(words), /pill|pack|strip|period|yellow|skip/i);
    assert.equal(words.phase, 'still');
  }
});

test('the pill pop-up counts what is left after the pill of that day', () => {
  const pill = { brand: 'Yasmin', schedule: yasmin };
  const w = ringWords(true, pill, pillDay(yasmin, '2026-12-17'));
  assert.deepEqual([w.picture, w.line, w.after, w.skip], ['yellow', 'Day 17 of your pack', '4 pills left in this strip', 'Skip today']);
  assert.equal(ringWords(true, pill, pillDay(yasmin, '2026-12-20')).after, '1 pill left in this strip');
  assert.equal(ringWords(true, pill, pillDay(yasmin, '2026-12-21')).after, 'That was the last pill in this strip');
  const due = ringWords(true, pill, pillDay(yasmin, '2026-12-29'));
  assert.deepEqual([due.line, due.after, due.skip], ['The first pill of a new pack', '20 pills left in this strip', undefined]);
  assert.equal(ringWords(true, { brand: null, schedule: yasmin }, pillDay(yasmin, '2026-12-02')).picture, 'white');
});
