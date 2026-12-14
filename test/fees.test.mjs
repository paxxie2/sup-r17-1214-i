import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { sumFees } from '../src/fees.mjs';

const MAX_SAFE = Number.MAX_SAFE_INTEGER;

// Exact reference computed with BigInt, independent of the implementation.
const expectedSum = (left, right) => Number(BigInt(left) + BigInt(right));

test('sumFees adds two positive fees', () => {
  assert.equal(sumFees(125, 75), 200);
  assert.equal(sumFees(1, 1), 2);
  assert.equal(sumFees(250, 250), 500);
});

test('sumFees adds a zero fee', () => {
  assert.equal(sumFees(0, 425), 425);
  assert.equal(sumFees(425, 0), 425);
  assert.equal(sumFees(0, 0), 0);
});

test('sumFees matches an exact BigInt reference for large safe fees', () => {
  const left = 2 ** 52 + 12345;
  const right = 2 ** 51 + 6789;

  assert.ok(Number.isSafeInteger(left));
  assert.ok(Number.isSafeInteger(right));
  assert.equal(sumFees(left, right), expectedSum(left, right));
  assert.equal(sumFees(MAX_SAFE - 1, 1), expectedSum(MAX_SAFE - 1, 1));
  assert.equal(sumFees(MAX_SAFE, 0), MAX_SAFE);
});

test('sumFees rejects operands that are not nonnegative safe integers', () => {
  assert.throws(() => sumFees(-1, 5), RangeError);
  assert.throws(() => sumFees(5, -1), RangeError);
  assert.throws(() => sumFees(1.5, 2), RangeError);
  assert.throws(() => sumFees(2, 1.5), RangeError);
  assert.throws(() => sumFees(MAX_SAFE + 1, 1), RangeError);
  assert.throws(() => sumFees(1, MAX_SAFE + 1), RangeError);
});

test('sumFees rejects a total outside the safe integer range', () => {
  assert.throws(() => sumFees(MAX_SAFE, 1), RangeError);
  assert.throws(() => sumFees(MAX_SAFE, MAX_SAFE), RangeError);
});

test('original math module and math test file are unchanged', () => {
  const expectedMath = 'export const add = (a, b) => a + b;\n';
  const expectedMathTest = `import assert from 'node:assert/strict';
import test from 'node:test';
import { add } from '../src/math.mjs';

test('add handles negative numbers and zero', () => {
  assert.equal(add(-3, 2), -1);
  assert.equal(add(0, 7), 7);
});
`;

  assert.equal(
    readFileSync(new URL('../src/math.mjs', import.meta.url), 'utf8'),
    expectedMath,
  );
  assert.equal(
    readFileSync(new URL('./math.test.mjs', import.meta.url), 'utf8'),
    expectedMathTest,
  );
});
