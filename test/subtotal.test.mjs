import assert from 'node:assert/strict';
import test from 'node:test';
import { subtotal as subtotalFromModule } from '../src/subtotal.mjs';
import { add, subtotal as subtotalFromMath } from '../src/math.mjs';

const sampleLines = [
  { units: 2, cents: 30 },
  { units: 3, cents: 10 },
];

// Separate exact reference: BigInt products and sums cannot lose precision,
// so expectations for large values are derived rather than guessed.
const referenceSubtotal = (lines) =>
  Number(
    lines.reduce((sum, line) => sum + BigInt(line.units) * BigInt(line.cents), 0n),
  );

test('subtotal is exported as a function from both modules', () => {
  assert.equal(typeof subtotalFromModule, 'function');
  assert.equal(typeof subtotalFromMath, 'function');
});

test('subtotal returns 0 for an empty list', () => {
  assert.equal(subtotalFromModule([]), 0);
  assert.equal(subtotalFromMath([]), 0);
});

test('subtotal returns 90 for lines (2, 30) and (3, 10)', () => {
  assert.equal(subtotalFromModule(sampleLines), 90);
  assert.equal(subtotalFromMath(sampleLines), 90);
});

test('subtotal matches the BigInt reference for large safe-integer inputs', () => {
  const largeLines = [
    { units: 1234567, cents: 800 },
    { units: 999999, cents: 1000 },
  ];
  const nearMaxLines = [
    { units: 2, cents: 4503599627370495 },
    { units: 1, cents: 1 },
  ];

  const largeExpected = referenceSubtotal(largeLines);
  const nearMaxExpected = referenceSubtotal(nearMaxLines);

  assert.equal(Number.isSafeInteger(largeExpected), true);
  assert.equal(Number.isSafeInteger(nearMaxExpected), true);

  assert.equal(subtotalFromModule(largeLines), largeExpected);
  assert.equal(subtotalFromMath(largeLines), largeExpected);
  assert.equal(subtotalFromModule(nearMaxLines), nearMaxExpected);
  assert.equal(subtotalFromMath(nearMaxLines), nearMaxExpected);
});

test('subtotal does not mutate its input', () => {
  const lines = [
    { units: 2, cents: 30 },
    { units: 3, cents: 10 },
  ];
  const snapshot = structuredClone(lines);

  subtotalFromModule(lines);

  assert.deepEqual(lines, snapshot);
});

test('add is preserved and still returns 5 for add(2, 3)', () => {
  assert.equal(typeof add, 'function');
  assert.equal(add(2, 3), 5);
});
