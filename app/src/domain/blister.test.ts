import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pockets } from './blister.ts';

const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;

test('pills with no pocket empty the blister in order', () => {
  assert.deepEqual(pockets(4, [{ date: day(2), slot: null }, { date: day(1), slot: null }]), [day(1), day(2), null, null]);
});

test('starting in the middle carries on from there and wraps round', () => {
  assert.deepEqual(pockets(4, [{ date: day(1), slot: 3 }, { date: day(2), slot: null }, { date: day(3), slot: null }]), [day(3), null, day(1), day(2)]);
});

test('a chosen pocket is kept even when an earlier pill would have used it', () => {
  assert.deepEqual(pockets(3, [{ date: day(1), slot: null }, { date: day(2), slot: 1 }]), [day(2), day(1), null]);
});

test('a pocket chosen twice, or outside the pack, falls back to the next full one', () => {
  assert.deepEqual(pockets(3, [{ date: day(1), slot: 2 }, { date: day(2), slot: 2 }, { date: day(3), slot: 9 }]), [day(3), day(1), day(2)]);
  assert.deepEqual(pockets(1, [{ date: day(1), slot: null }, { date: day(2), slot: null }]), [day(1)], 'more pills than pockets');
});
