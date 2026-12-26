import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays } from './dates.ts';
import { bleedFact, dayFact } from './leaflet.ts';
import { pillDay, type PackDay, type PillSchedule } from './pill.ts';

const s: PillSchedule = { packs: ['2026-12-01'], activeDays: 21, breakDays: 7 };
const day = (n: number) => pillDay(s, addDays('2026-12-01', n - 1)) as PackDay;

test('every day of a Yasmin pack has a fact with a page', () => {
  for (let n = 1; n <= 28; n++) assert.match(dayFact('Yasmin', 'IN', day(n))!.source, /^UK Yasmin leaflet, page \d+$/);
  assert.match(dayFact('Yasmin', null, day(23))!.text, /2nd or 3rd day/);
  assert.match(dayFact('Yasmin', 'GB', day(28))!.text, /^The next strip starts/);
});

test('nothing is said about a pill the app does not know, or about the break in the US pack', () => {
  assert.equal(dayFact(null, 'IN', day(3)), null);
  assert.equal(dayFact('Yasmin', 'US', day(24)), null);
  assert.notEqual(dayFact('Yasmin', 'US', day(3)), null);
  assert.equal(bleedFact('Yasmin', day(24)), null);
  assert.notEqual(bleedFact('Yasmin', day(12)), null);
});
