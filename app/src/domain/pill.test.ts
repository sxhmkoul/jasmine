import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, diffDays, toYmd } from './dates.ts';
import { longBreak, longBreakText, nextPackStart, packStartFor, phaseFor, pillDay, plannedDay, questionDate, startSummary, subtitle, title, type PillSchedule } from './pill.ts';

const yasmin: PillSchedule = { packs: ['2026-05-26'], activeDays: 21, breakDays: 7 };

test('local date string, not UTC', () => {
  assert.equal(toYmd(new Date(2026, 5, 4, 23, 59)), '2026-06-04');
  assert.equal(toYmd(new Date(2026, 5, 4, 0, 1)), '2026-06-04');
});

test('diffDays and addDays survive a daylight-saving change', () => {
  assert.equal(diffDays('2026-03-28', '2026-03-30'), 2);
  assert.equal(diffDays('2026-10-24', '2026-10-26'), 2);
  assert.equal(addDays('2026-03-28', 2), '2026-03-30');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('day 10 of a 21/7 pack', () => {
  const d = pillDay(yasmin, '2026-06-04');
  assert.ok(d.kind === 'active');
  assert.equal(d.packDay, 10);
  assert.equal(d.daysUntilBreak, 12);
  assert.equal(title(d), 'Day 10 of your pill pack');
  assert.equal(subtitle(d), 'Break starts in 12 days');
});

test('last active day and first break day', () => {
  const last = pillDay(yasmin, '2026-06-15');
  assert.ok(last.kind === 'active' && last.packDay === 21);
  assert.equal(subtitle(last), 'Break starts tomorrow');
  const brk = pillDay(yasmin, '2026-06-16');
  assert.ok(brk.kind === 'break' && brk.dayInPhase === 1 && brk.phase === 'rest');
  assert.equal(subtitle(brk), 'New pack starts in 7 days');
});

test('a finished pack does not roll over: a new one is due until it is started', () => {
  const due = pillDay(yasmin, '2026-06-23');
  assert.ok(due.kind === 'due' && due.daysLate === 0 && due.phase === 'rest');
  assert.equal(subtitle(due), 'Starts today');
  const late = pillDay(yasmin, '2026-06-26');
  assert.ok(late.kind === 'due' && late.daysLate === 3);
  assert.equal(subtitle(late), 'Was due 3 days ago');
  assert.equal(packStartFor(yasmin, '2026-06-30'), '2026-05-26');
});

test('packs start on the day they were really started, late or early', () => {
  const s = { ...yasmin, packs: ['2026-05-26', '2026-06-25', '2026-07-10'] };
  assert.equal(pillDay(s, '2026-06-24').kind, 'due');
  const late = pillDay(s, '2026-06-25');
  assert.ok(late.kind === 'active' && late.packDay === 1);
  const early = pillDay(s, '2026-07-10');
  assert.ok(early.kind === 'active' && early.packDay === 1 && early.packStart === '2026-07-10', 'the pack before it was left at pill 15');
});

test('days to come follow the plan, from today when the new pack is late', () => {
  assert.equal(nextPackStart(yasmin, '2026-06-10'), '2026-06-23');
  assert.equal(nextPackStart(yasmin, '2026-06-26'), '2026-06-26');
  const next = plannedDay(yasmin, '2026-06-23', '2026-06-10');
  assert.ok(next.kind === 'active' && next.packDay === 1);
  const brk = plannedDay(yasmin, '2026-07-14', '2026-06-10');
  assert.ok(brk.kind === 'break' && brk.dayInPhase === 1);
  assert.equal(plannedDay(yasmin, '2026-06-26', '2026-06-26').kind, 'due', 'today is what it is');
  const tomorrow = plannedDay(yasmin, '2026-06-27', '2026-06-26');
  assert.ok(tomorrow.kind === 'active' && tomorrow.packDay === 2);
});

test('a break longer than the pack allows', () => {
  assert.equal(longBreak(yasmin, '2026-06-15', '2026-06-23'), null, 'exactly 7 days off');
  assert.equal(longBreak(yasmin, '2026-06-15', '2026-06-24'), 8);
  assert.equal(longBreak(yasmin, '2026-06-13', '2026-06-23'), 9, 'missed pills at the end of a pack count');
  assert.equal(longBreak(yasmin, null, '2026-06-23'), null, 'nothing marked, on time');
  assert.equal(longBreak(yasmin, null, '2026-06-25'), 9, 'nothing marked, two days late');
  assert.equal(longBreak(yasmin, '2026-06-15', '2026-06-16'), null, 'straight into the next pack');
  assert.match(longBreakText(9, 7), /^9 days without a pill\. This pack allows a break of 7 days/);
  assert.match(longBreakText(1, 0), /^1 day without a pill\. This pack has no break/);
});

test('the start date is checked against the pack in hand', () => {
  const from = (start: string) => startSummary({ ...yasmin, packs: [start] }, '2026-06-26');
  assert.equal(from('2026-06-20'), 'Today is pill 7 of 21.');
  assert.equal(from('2026-06-04'), 'Today is break day 2 of 7. No pill today.');
  assert.match(from('2026-05-01'), /^That pack is finished\. If you have started another/);
});

test('before the start date', () => {
  const d = pillDay(yasmin, '2026-05-24');
  assert.ok(d.kind === 'before-start' && d.daysUntilStart === 2);
  assert.equal(packStartFor(yasmin, '2026-05-24'), null);
});

test('24/4 and a continuous pack', () => {
  const yaz: PillSchedule = { packs: ['2026-01-01'], activeDays: 24, breakDays: 4 };
  const d = pillDay(yaz, '2026-01-25');
  assert.ok(d.kind === 'break' && d.dayInPhase === 1);
  const cont: PillSchedule = { packs: ['2026-01-01', '2026-01-29'], activeDays: 28, breakDays: 0 };
  const c = pillDay(cont, '2026-02-10');
  assert.ok(c.kind === 'active' && c.daysUntilBreak === null);
  assert.equal(subtitle(c), 'No break in this pack');
  assert.equal(phaseFor(cont, 0), 'renew');
  assert.equal(phaseFor(cont, 15), 'glow');
});

test('active days fall in thirds', () => {
  assert.equal(phaseFor(yasmin, 0), 'renew');
  assert.equal(phaseFor(yasmin, 6), 'renew');
  assert.equal(phaseFor(yasmin, 7), 'glow');
  assert.equal(phaseFor(yasmin, 14), 'settle');
  assert.equal(phaseFor(yasmin, 20), 'settle');
  assert.equal(phaseFor(yasmin, 21), 'rest');
});

test('yesterday question', () => {
  const none = new Set<string>();
  assert.equal(questionDate(yasmin, '2026-06-04', none), '2026-06-03');
  assert.equal(questionDate(yasmin, '2026-06-04', new Set(['2026-06-03'])), null);
  assert.equal(questionDate(yasmin, '2026-06-17', none), null, 'yesterday was a break day');
  assert.equal(questionDate(yasmin, '2026-05-26', none), null, 'yesterday was before setup');
  assert.equal(questionDate(yasmin, '2026-06-25', none), null, 'no pack was in use yesterday');
  assert.equal(questionDate(yasmin, '2026-05-27', none), '2026-05-26');
});
