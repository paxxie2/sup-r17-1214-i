import assert from 'node:assert/strict';
import test from 'node:test';
import { validBounds } from '../src/bounds.mjs';
import { clamp } from '../src/math.mjs';

test('validBounds accepts ordered, equal and negative bounds', () => {
  assert.equal(validBounds(1, 5), true);
  assert.equal(validBounds(3, 3), true);
  assert.equal(validBounds(0, 0), true);
  assert.equal(validBounds(-5, -1), true);
});

test('validBounds rejects reversed bounds', () => {
  assert.equal(validBounds(5, 1), false);
  assert.equal(validBounds(0.1, 0), false);
  assert.equal(validBounds(-1, -5), false);
});

test('clamp returns lo below the interval, hi above it and n inside it', () => {
  assert.equal(clamp(0, 1, 5), 1);
  assert.equal(clamp(9, 1, 5), 5);
  assert.equal(clamp(3, 1, 5), 3);
  assert.equal(clamp(1, 1, 5), 1);
  assert.equal(clamp(5, 1, 5), 5);
});

test('clamp returns null when the bounds are reversed', () => {
  assert.equal(clamp(3, 5, 1), null);
  assert.equal(clamp(-3, -1, -5), null);
});

test('clamp handles negative intervals and equal bounds', () => {
  assert.equal(clamp(-9, -5, -1), -5);
  assert.equal(clamp(-3, -5, -1), -3);
  assert.equal(clamp(0, -5, -1), -1);
  assert.equal(clamp(3, 3, 3), 3);
  assert.equal(clamp(4, 3, 3), 3);
  assert.equal(clamp(2, 3, 3), 3);
});

test('clamp keeps large integer bounds derived from exact BigInt arithmetic', () => {
  const limit = 2n ** 53n - 1n;
  const lo = Number(-limit);
  const hi = Number(limit);
  const below = Number(-limit - 1n);
  const above = Number(limit + 1n);
  const interior = Number(-limit + 1n);

  assert.equal(validBounds(lo, hi), true);
  assert.equal(clamp(below, lo, hi), lo);
  assert.equal(clamp(above, lo, hi), hi);
  assert.equal(clamp(interior, lo, hi), interior);
});
