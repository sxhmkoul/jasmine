import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cycleDay, cycleLengths, inPeriod, packStartFromDate, packStartFromNumber, predictNext, validPeriodStart } from './cycle.ts';

test('cycle day counts the start day as day 1', () => {
  assert.equal(cycleDay('2026-05-22', '2026-05-22'), 1);
  assert.equal(cycleDay('2026-05-22', '2026-06-04'), 14);
});

test('lengths between starts', () => {
  assert.deepEqual(cycleLengths(['2026-02-23', '2026-03-23', '2026-04-23']), [28, 31]);
});

test('no starts, no prediction; no usual length and one start, none either', () => {
  assert.equal(predictNext([], 28, false), null);
  assert.equal(predictNext(['2026-05-22'], null, false), null);
});

test('one start and a reported length gives a range, not a date', () => {
  const p = predictNext(['2026-05-22'], 28, false);
  assert.deepEqual(p, { from: '2026-06-17', to: '2026-06-21', basis: 'reported' });
  const irregular = predictNext(['2026-05-22'], 28, true);
  assert.deepEqual(irregular, { from: '2026-06-14', to: '2026-06-24', basis: 'reported' });
});

test('two completed cycles use the person\'s own spread', () => {
  const starts = ['2026-02-23', '2026-03-23', '2026-04-23', '2026-05-22'];
  const p = predictNext(starts, 28, false);
  assert.equal(p?.basis, 'history');
  assert.deepEqual(cycleLengths(starts), [28, 31, 29]);
  assert.equal(p?.from, '2026-06-19'); // last start + 28
  assert.equal(p?.to, '2026-06-22'); // last start + 31
});

test('identical cycles still give a range of at least three days', () => {
  const p = predictNext(['2026-01-01', '2026-01-29', '2026-02-26'], null, false);
  assert.deepEqual(p, { from: '2026-03-25', to: '2026-03-27', basis: 'history' });
});

test('in period', () => {
  assert.equal(inPeriod('2026-06-01', 4, '2026-06-04'), true);
  assert.equal(inPeriod('2026-06-01', 4, '2026-06-05'), false);
  assert.equal(inPeriod('2026-06-01', null, '2026-06-05'), true);
  assert.equal(inPeriod('2026-06-05', 4, '2026-06-04'), false);
});

test('a reported period start cannot be in the future', () => {
  assert.equal(validPeriodStart('2026-06-04', '2026-06-04'), true);
  assert.equal(validPeriodStart('2026-06-04', '2026-06-05'), false);
});

test('pill number to pack start', () => {
  assert.equal(packStartFromNumber('2026-06-04', 1, 28), '2026-06-04');
  assert.equal(packStartFromNumber('2026-06-04', 10, 28), '2026-05-26');
  assert.equal(packStartFromNumber('2026-06-04', 29, 28), null, 'beyond the pack');
  assert.equal(packStartFromNumber('2026-06-04', 0, 28), null);
});

test('pack start date', () => {
  assert.equal(packStartFromDate('2026-06-04', '2026-05-26', 28), '2026-05-26', 'ten days into the pack');
  assert.equal(packStartFromDate('2026-06-04', '2026-06-04', 28), '2026-06-04', 'first pill is today');
  assert.equal(packStartFromDate('2026-06-04', '2026-06-05', 28), null, 'a future date');
  assert.equal(packStartFromDate('2026-06-04', '2026-04-20', 28), '2026-05-18', 'older than one pack rolls forward');
});
