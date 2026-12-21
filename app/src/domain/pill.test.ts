import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, diffDays, toYmd } from './dates.ts';
import { packStartFor, phaseFor, pillDay, questionDate, subtitle, title, type PillSchedule } from './pill.ts';

const yasmin: PillSchedule = { startDate: '2026-05-26', activeDays: 21, breakDays: 7 };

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

test('the pack rolls over', () => {
  const d = pillDay(yasmin, '2026-06-23');
  assert.ok(d.kind === 'active' && d.packDay === 1);
  assert.equal(packStartFor(yasmin, '2026-06-30'), '2026-06-23');
});

test('before the start date', () => {
  const d = pillDay(yasmin, '2026-05-24');
  assert.ok(d.kind === 'before-start' && d.daysUntilStart === 2);
  assert.equal(packStartFor(yasmin, '2026-05-24'), null);
});

test('24/4 and a continuous pack', () => {
  const yaz: PillSchedule = { startDate: '2026-01-01', activeDays: 24, breakDays: 4 };
  const d = pillDay(yaz, '2026-01-25');
  assert.ok(d.kind === 'break' && d.dayInPhase === 1);
  const cont: PillSchedule = { startDate: '2026-01-01', activeDays: 28, breakDays: 0 };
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
  assert.equal(questionDate(yasmin, '2026-05-27', none), '2026-05-26');
});
