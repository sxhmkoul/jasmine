import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dayMarks, monthWeeks, type CalendarContext } from './calendar.ts';

const base: CalendarContext = {
  today: '2026-06-10',
  schedule: { packs: ['2026-06-01'], activeDays: 7, breakDays: 3 },
  doses: new Map([['2026-06-01', 'taken'], ['2026-06-02', 'skipped']]),
  periods: [],
  bleedingDays: new Set(),
  prediction: null,
  defaultPeriodLength: 5,
};

test('pill days: taken, skipped, missed, not yet, break', () => {
  assert.equal(dayMarks('2026-06-01', base).dose, 'taken');
  assert.equal(dayMarks('2026-06-02', base).dose, 'missed', 'skipped on purpose');
  assert.equal(dayMarks('2026-06-03', base).dose, 'missed', 'passed with no record');
  assert.equal(dayMarks('2026-06-08', base).dose, 'break');
  assert.equal(dayMarks('2026-05-30', base).dose, null, 'before the pack starts');
  const noRecordToday = { ...base, schedule: { packs: ['2026-06-06'], activeDays: 7, breakDays: 3 } };
  assert.equal(dayMarks('2026-06-10', noRecordToday).dose, null, 'today is not missed yet');
  assert.equal(dayMarks('2026-06-12', noRecordToday).dose, null, 'future active day');
});

test('days between packs are break days, and days to come follow the plan', () => {
  const c = { ...base, today: '2026-06-14' };
  assert.equal(dayMarks('2026-06-12', c).dose, 'break', 'the pack and its break ended on the 10th');
  assert.equal(dayMarks('2026-06-14', c).dose, null, 'a new pack is due today');
  assert.equal(dayMarks('2026-06-16', c).dose, null, 'pill day of the pack to come');
  assert.equal(dayMarks('2026-06-22', c).dose, 'break', 'break of the pack to come');
});

test('no pill schedule shows no dose marks', () => {
  assert.equal(dayMarks('2026-06-03', { ...base, schedule: null }).dose, null);
});

test('bleeding: inside a period or with flow logged, expected only in the future', () => {
  const c = { ...base, periods: [{ startDate: '2026-06-02', lengthDays: 3 }], bleedingDays: new Set(['2026-06-09']), prediction: { from: '2026-06-24', to: '2026-06-28' } };
  assert.equal(dayMarks('2026-06-02', c).bleed, 'logged');
  assert.equal(dayMarks('2026-06-04', c).bleed, 'logged');
  assert.equal(dayMarks('2026-06-05', c).bleed, null, 'past the period length');
  assert.equal(dayMarks('2026-06-09', c).bleed, 'logged', 'flow logged');
  assert.equal(dayMarks('2026-06-25', c).bleed, 'expected');
  assert.equal(dayMarks('2026-06-29', c).bleed, null);
  assert.equal(dayMarks('2026-06-12', { ...c, periods: [{ startDate: '2026-06-11', lengthDays: null }] }).bleed, null, 'a period that has not started yet is not shown as logged');
});

test('a period with no length uses the default', () => {
  const c = { ...base, periods: [{ startDate: '2026-06-06', lengthDays: null }] };
  assert.equal(dayMarks('2026-06-10', c).bleed, 'logged');
  assert.equal(dayMarks('2026-06-11', { ...c, today: '2026-06-12' }).bleed, null);
});

test('month weeks start on Monday and pad with null', () => {
  const w = monthWeeks(2026, 5); // June 2026 starts on a Monday
  assert.equal(w[0][0], '2026-06-01');
  assert.equal(w[0].length, 7);
  assert.equal(w.length, 5);
  assert.deepEqual(w[4].slice(2), [null, null, null, null, null]);
  const feb = monthWeeks(2026, 1); // February 2026 starts on a Sunday
  assert.deepEqual(feb[0].slice(0, 6), [null, null, null, null, null, null]);
  assert.equal(feb[0][6], '2026-02-01');
});
