import assert from 'node:assert/strict';
import { test } from 'node:test';

import { guessCountry, lookOf, pillsFor } from './pills.ts';

test('the country guess comes from the time zone, then the language region', () => {
  assert.equal(guessCountry('en-US', 'Asia/Calcutta'), 'IN', 'an Indian phone set to US English');
  assert.equal(guessCountry('en-GB', 'Europe/Berlin'), 'GB');
  assert.equal(guessCountry('en-US', 'America/New_York'), 'US');
  assert.equal(guessCountry('de-DE', 'Europe/Berlin'), 'other');
  assert.equal(guessCountry(undefined, undefined), 'other');
});

test('known pills', () => {
  const [yasmin] = pillsFor('IN');
  assert.deepEqual([yasmin.name, yasmin.activeDays, yasmin.breakDays], ['Yasmin', 21, 7]);
  assert.match(pillsFor('US')[0].detail, /white/);
  assert.equal(lookOf('Yasmin'), 'yellow');
  assert.equal(lookOf(null), 'white');
});
