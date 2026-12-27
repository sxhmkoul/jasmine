import assert from 'node:assert/strict';
import { test } from 'node:test';

import { classifyGaps, cycleDay, cycleLengths, gapToAsk, inPeriod, packStartFromNumber, periodActionForFlow, periodActionForUnflow, predictNext, validPeriodStart } from './cycle.ts';
import { addDays } from './dates.ts';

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

test('logging flow decides whether a period starts, extends, moves earlier or stays as it is', () => {
  const latest = { startDate: '2026-06-01', lengthDays: 5 };
  assert.deepEqual(periodActionForFlow([], '2026-06-01', 'medium'), { type: 'start' });
  assert.equal(periodActionForFlow([], '2026-06-01', 'spotting'), null, 'spotting is not a period');
  assert.equal(periodActionForFlow([latest], '2026-06-03', 'heavy'), null, 'inside the period');
  assert.deepEqual(periodActionForFlow([latest], '2026-06-07', 'light'), { type: 'extend', startDate: '2026-06-01', lengthDays: 7 });
  assert.deepEqual(periodActionForFlow([latest], '2026-06-20', 'light'), { type: 'start' }, 'a new cycle');
  assert.deepEqual(periodActionForFlow([latest], '2026-05-20', 'heavy'), { type: 'start' }, 'back-filled well before it');
  assert.deepEqual(periodActionForFlow([latest], '2026-05-28', 'heavy'), { type: 'earlier', from: '2026-06-01', lengthDays: 9 }, 'bleeding began a few days before the logged start');
  assert.equal(periodActionForFlow([latest], '2026-06-03', null), null);
  assert.deepEqual(periodActionForFlow([{ startDate: '2026-06-01', lengthDays: null }], '2026-06-06', 'light'), { type: 'extend', startDate: '2026-06-01', lengthDays: 6 }, 'unknown length counts as 5');
  const two = [{ startDate: '2026-05-01', lengthDays: 5 }, latest];
  assert.equal(periodActionForFlow(two, '2026-05-03', 'light'), null, 'inside the earlier period');
  assert.deepEqual(periodActionForFlow(two, '2026-05-15', 'light'), { type: 'start' }, 'between two periods');
});

test('taking flow back removes or moves the period it created', () => {
  const made = { startDate: '2026-06-10', lengthDays: null, source: 'flow' as const };
  assert.deepEqual(periodActionForUnflow(made, '2026-06-10', 'none', []), { type: 'remove' });
  assert.deepEqual(periodActionForUnflow(made, '2026-06-10', null, []), { type: 'remove' }, 'day cleared');
  assert.equal(periodActionForUnflow(made, '2026-06-10', 'heavy', []), null, 'still bleeding');
  assert.deepEqual(periodActionForUnflow({ ...made, lengthDays: 5 }, '2026-06-10', 'spotting', ['2026-06-13', '2026-06-12']), { type: 'move', to: '2026-06-12', lengthDays: 3 });
  assert.deepEqual(periodActionForUnflow(made, '2026-06-10', 'none', ['2026-06-25']), { type: 'remove' }, 'later bleeding is too far to belong to it');
  assert.equal(periodActionForUnflow({ ...made, source: 'logged' }, '2026-06-10', 'none', []), null, 'the Period started today button is never undone by a flow change');
  assert.equal(periodActionForUnflow({ ...made, source: 'onboarding' }, '2026-06-10', null, []), null);
  assert.equal(periodActionForUnflow(made, '2026-06-11', 'none', []), null, 'not the start day');
});

/** Period starts built from cycle lengths, beginning on 1 January. */
function startsFrom(...lengths: number[]): string[] {
  const out = ['2026-01-01'];
  for (const n of lengths) out.push(addDays(out[out.length - 1], n));
  return out;
}
const statuses = (s: string[], reported: number | null, irregular = false, context = {}) => classifyGaps(s, reported, irregular, context).map((g) => g.status);

test('a gap of about two cycles is asked about and kept out of the estimate', () => {
  const s = startsFrom(28, 29, 56, 28);
  assert.deepEqual(statuses(s, 28), ['counted', 'counted', 'ask', 'counted']);
  assert.equal(gapToAsk(classifyGaps(s, 28, false))?.days, 56);
  const p = predictNext(s, 28, false);
  assert.equal(p?.from, addDays(s[s.length - 1], 28));
  assert.equal(p?.to, addDays(s[s.length - 1], 29));
});

test('two missed logs, and two periods missed in a row', () => {
  assert.deepEqual(statuses(startsFrom(28, 56, 28, 57, 29), 28), ['counted', 'ask', 'counted', 'ask', 'counted']);
  assert.deepEqual(statuses(startsFrom(28, 28, 85), 28), ['counted', 'counted', 'ask']);
});

test('a single long gap is judged against the reported length', () => {
  const s = startsFrom(56);
  assert.deepEqual(statuses(s, 28), ['ask']);
  assert.equal(predictNext(s, 28, false)?.basis, 'reported');
  assert.deepEqual(statuses(s, null), ['counted'], 'nothing to compare with');
});

test('two long gaps side by side are both asked about', () => {
  const s = startsFrom(28, 56, 57);
  assert.deepEqual(statuses(s, 28), ['counted', 'ask', 'ask']);
  assert.equal(predictNext(s, 28, false)?.basis, 'reported');
});

test('with no reported length, one other gap is enough to judge by', () => {
  assert.deepEqual(statuses(startsFrom(28, 56), null), ['counted', 'ask']);
});

test('a period logged early does not make ordinary cycles look long', () => {
  for (const reported of [28, null]) {
    for (const early of [10, 14]) {
      const s = startsFrom(28, 28, early);
      assert.deepEqual(statuses(s, reported), ['counted', 'counted', 'counted']);
      assert.equal(gapToAsk(classifyGaps(s, reported, false)), null);
    }
  }
  assert.deepEqual(statuses(startsFrom(28, 10), null), ['counted', 'counted']);
  assert.deepEqual(statuses(startsFrom(28, 10, 12), 28), ['counted', 'counted', 'counted']);
});

test('when the history is split, long cycles are judged by the reported length', () => {
  assert.deepEqual(statuses(startsFrom(45, 47, 20), 45), ['counted', 'counted', 'counted']);
  assert.deepEqual(statuses(startsFrom(28, 56, 10), 28), ['counted', 'ask', 'counted'], 'a real miss is still asked about');
});

test('a missed log is still found in short cycles', () => {
  assert.deepEqual(statuses(startsFrom(23, 23, 46, 23), 23), ['counted', 'counted', 'ask', 'counted']);
});

test('a long pill gap does not hide a missed log elsewhere', () => {
  const s = startsFrom(28, 56, 120);
  const pill = [{ from: addDays(s[2], 10), to: addDays(s[2], 100) }];
  assert.deepEqual(statuses(s, 28, false, { pill }), ['counted', 'ask', 'left-out']);
});

test('real long and irregular cycles still count', () => {
  assert.deepEqual(statuses(startsFrom(28, 45, 28), 28), ['counted', 'counted', 'counted']);
  assert.deepEqual(statuses(startsFrom(28, 70, 28), 28, true), ['counted', 'counted', 'counted']);
});

test('answers about a gap are respected', () => {
  const s = startsFrom(28, 29, 56, 28);
  const later = s[3];
  assert.deepEqual(statuses(s, 28, false, { answers: { [later]: 'long' } }), ['counted', 'counted', 'counted', 'counted']);
  assert.equal(predictNext(s, 28, false, { answers: { [later]: 'long' } })?.to, addDays(s[s.length - 1], 56));
  assert.deepEqual(statuses(s, 28, false, { answers: { [later]: 'left-out' } }), ['counted', 'counted', 'left-out', 'counted']);
});

test('once a long cycle is confirmed, a shorter long one is not questioned', () => {
  const s = startsFrom(28, 28, 60, 28, 55);
  assert.deepEqual(statuses(s, 28, false, { answers: { [s[3]]: 'long' } }), ['counted', 'counted', 'counted', 'counted', 'counted']);
});

test('a long gap spent on the pill is left out without asking', () => {
  const s = startsFrom(28, 28, 120, 28);
  const pill = [{ from: addDays(s[2], 10), to: addDays(s[2], 100) }];
  assert.deepEqual(statuses(s, 28, false, { pill }), ['counted', 'counted', 'left-out', 'counted']);
});

test('a long gap older than the last six cycles is not asked about', () => {
  const s = startsFrom(56, 28, 28, 28, 28, 28, 28);
  assert.equal(gapToAsk(classifyGaps(s, 28, false)), null);
});
