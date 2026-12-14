import assert from 'node:assert/strict';
import test from 'node:test';
import { clampPercent } from '../src/math.mjs';

test('clampPercent clamps values below the percentage range to 0', () => {
  assert.equal(clampPercent(-1), 0);
});

test('clampPercent returns the lower bound for 0', () => {
  assert.equal(clampPercent(0), 0);
});

test('clampPercent returns interior values unchanged', () => {
  assert.equal(clampPercent(37), 37);
});

test('clampPercent returns the upper bound for 100', () => {
  assert.equal(clampPercent(100), 100);
});

test('clampPercent clamps values above the percentage range to 100', () => {
  assert.equal(clampPercent(101), 100);
});
