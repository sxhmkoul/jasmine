import assert from 'node:assert/strict';
import { test } from 'node:test';

import { grouped, hasHelp, helpFor, search, sourcesOf } from './help.ts';

const yasmin = helpFor('Yasmin', 'IN').answers;
const top = (q: string) => search(yasmin, q)[0]?.id;

test('finds the answer in a person’s own words', () => {
  assert.equal(top('I missed my 7 days break'), 'no-break');
  assert.equal(top('should i randomly take a break'), 'random-break');
  assert.equal(top('ran out of pills'), 'ran-out');
  assert.equal(top('forgot one pill'), 'missed-one');
  assert.equal(top('missed two pills'), 'missed-more');
  assert.equal(top('threw up'), 'sick');
  assert.equal(top('no period'), 'no-bleed');
  assert.equal(top('leg pain'), 'clot');
  assert.equal(top('hair loss'), 'side-effects');
  assert.equal(top('antibiotics'), 'medicines');
  assert.equal(top('depressed'), 'mood');
  assert.equal(top('spotting'), 'bleeding');
  assert.equal(top('new strip in the middle'), 'any-pill');
  assert.equal(top('start late'), 'long-break');
  assert.equal(top('what happens if I skip my break'), 'no-break');
  assert.equal(top('should I take this pill anymore'), 'stop');
  assert.equal(top('took 2 pills'), 'too-many');
});

test('says nothing when nothing fits', () => {
  assert.deepEqual(search(yasmin, 'bicycle'), []);
  assert.deepEqual(search(yasmin, 'what should I do'), []);
  assert.deepEqual(search(yasmin, ''), []);
});

test('every statement has a source, apart from the call for emergency help and the pointer to Settings', () => {
  for (const [brand, country] of [['Yasmin', 'IN'], ['Yasmin', 'US'], ['Femilon', 'IN'], ['Zoely', 'GB']] as const) {
    const { answers } = helpFor(brand, country);
    assert.equal(new Set(answers.map((a) => a.id)).size, answers.length);
    assert.equal(grouped(answers).flatMap((g) => g.answers).length, answers.length);
    for (const a of answers) for (const p of a.parts) assert.ok(p.source || /emergency help now|Settings/.test(p.text ?? ''), `${a.id}: ${p.text}`);
  }
});

test('names only the documents that are quoted', () => {
  assert.equal(sourcesOf(yasmin).length, 3);
  assert.deepEqual(sourcesOf(helpFor('Yasmin', 'US').answers).map((s) => s.name), ['UK Yasmin leaflet, June 2026']);
});

test('a pill only gets answers that were written for it', () => {
  const ids = (b: string | null, c: 'IN' | 'GB' | 'US') => helpFor(b, c).answers.map((a) => a.id);
  // US packs have white pills, so the UK steps for the break and for missed pills do not fit.
  assert.ok(!ids('Yasmin', 'US').some((x) => ['missed-one', 'no-break', 'long-break', 'any-pill'].includes(x)));
  // No answer quotes the Yasmin leaflet to another pill, except for the signs of a clot.
  for (const a of helpFor('Femilon', 'IN').answers) if (a.id !== 'clot') assert.doesNotMatch(JSON.stringify(a), /Yasmin|drospirenone/, a.id);
  assert.doesNotMatch(JSON.stringify(helpFor('Femilon', 'IN').answers.find((a) => a.id === 'clot')), /taking Yasmin/);
  assert.deepEqual(ids('Zoely', 'GB'), ['clot']);
  assert.deepEqual(ids('Cerazette', 'GB'), []);
  assert.deepEqual(ids(null, 'IN'), []);
  assert.equal(hasHelp(null, 'IN'), false);
  assert.equal(hasHelp('Yasmin', 'US'), true);
  assert.equal(hasHelp('Yasmin', 'US', 'missed-one'), false);
  assert.equal(hasHelp('Femilon', 'IN', 'missed-one'), true);
});
