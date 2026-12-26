import assert from 'node:assert/strict';
import { test } from 'node:test';

import { allTheSame, findPills, guessCountry, kindOf, lookOf, pillsFor } from './pills.ts';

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
  assert.match(pillsFor('US')[0].detail, /without hormones/);
  assert.equal(lookOf('Yasmin'), 'yellow');
  assert.equal(lookOf(null), 'white');
});

test('every pill has one row per country', () => {
  for (const c of ['IN', 'GB', 'US', 'other'] as const) {
    const names = pillsFor(c).map((x) => x.name);
    assert.equal(new Set(names).size, names.length, c);
    assert.equal(names[0], 'Yasmin');
  }
  assert.ok(pillsFor('other').length > pillsFor('GB').length);
});

test('typing finds a pill by any part of its name, without caring about dashes or capitals', () => {
  const names = (c: 'IN' | 'GB' | 'US', q: string) => findPills(c, q).map((x) => x.name);
  assert.deepEqual(names('IN', 'mala n'), ['Mala-N']);
  assert.deepEqual(names('IN', 'YAS'), ['Yasmin']);
  assert.deepEqual(names('GB', 'microgynon'), ['Microgynon 30', 'Microgynon 30 ED']);
  assert.deepEqual(names('US', 'sprintec'), ['Sprintec', 'Tri-Sprintec']);
  assert.deepEqual(names('IN', 'yaz'), ['Yaz', 'Beyaz'], 'a pill bought in another country');
  assert.deepEqual(names('IN', ' - '), []);
  assert.deepEqual(names('IN', 'zzz'), []);
  assert.match(findPills('IN', 'yasmin')[0].detail, /days off/);
  assert.match(findPills('US', 'yasmin')[0].detail, /without hormones/);
});

test('general advice only goes to the pills it was written for', () => {
  assert.equal(kindOf('Yasmin', 'IN'), 'standard');
  assert.equal(kindOf('Yasmin', null), 'standard');
  assert.equal(kindOf('Yasmin', 'US'), 'combined');
  assert.equal(kindOf('Eloine', 'GB'), 'combined');
  assert.equal(kindOf('Logynon', 'GB'), 'combined');
  assert.equal(kindOf('Cerazette', 'GB'), 'mini');
  assert.equal(kindOf('Slynd', 'US'), 'mini');
  assert.equal(kindOf(null, 'IN'), null);
  assert.equal(allTheSame('Yasmin'), true);
  assert.equal(allTheSame('Logynon'), false);
  assert.equal(allTheSame(null), false);
});
