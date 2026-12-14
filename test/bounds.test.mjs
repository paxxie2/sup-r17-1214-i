import assert from 'node:assert/strict';
import test from 'node:test';
import { validBounds } from '../src/bounds.mjs';
import { clamp } from '../src/math.mjs';

test('validBounds accepts ordered, equal and negative intervals', () => {
  assert.equal(validBounds(1, 2), true);
  assert.equal(validBounds(3, 3), true);
  assert.equal(validBounds(-5, -2), true);
});

test('validBounds rejects reversed intervals', () => {
  assert.equal(validBounds(2, 1), false);
  assert.equal(validBounds(-2, -5), false);
});

test('clamp returns n for values inside the interval', () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(0, 0, 10), 0);
  assert.equal(clamp(10, 0, 10), 10);
  assert.equal(clamp(-3, -5, -1), -3);
});

test('clamp returns lo below and hi above the interval', () => {
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(11, 0, 10), 10);
  assert.equal(clamp(-10, -5, -1), -5);
  assert.equal(clamp(0, -5, -1), -1);
});

test('clamp returns null when the bounds are reversed', () => {
  assert.equal(clamp(5, 10, 0), null);
  assert.equal(clamp(0, -1, -5), null);
});

test('clamp returns the shared bound when lo equals hi', () => {
  assert.equal(clamp(7, 4, 4), 4);
  assert.equal(clamp(1, 4, 4), 4);
  assert.equal(clamp(9, 4, 4), 4);
});

test('clamp matches an exact BigInt reference for large integers', () => {
  const lo = 10n ** 15n;
  const hi = 2n * 10n ** 15n;
  const cases = [
    [3n * 10n ** 15n, lo, hi],
    [5n * 10n ** 14n, lo, hi],
    [lo, lo, hi],
    [hi, lo, hi],
  ];

  for (const [n, lower, upper] of cases) {
    // Every operand is exactly representable as a Number, so the BigInt
    // reference below is an independent exact expectation.
    assert.equal(BigInt(Number(n)), n);
    assert.equal(BigInt(Number(lower)), lower);
    assert.equal(BigInt(Number(upper)), upper);

    const expected = n < lower ? lower : n > upper ? upper : n;
    assert.equal(clamp(Number(n), Number(lower), Number(upper)), Number(expected));
  }
});
