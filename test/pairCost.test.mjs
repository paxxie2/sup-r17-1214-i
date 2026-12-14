import assert from 'node:assert/strict';
import test from 'node:test';
import { pairCost as directPairCost } from '../src/cost.mjs';
import { pairCost as reexportedPairCost } from '../src/math.mjs';

// Independent exact reference for the large-number case: computed with BigInt
// so the expectation never comes from the implementation under test.
const LARGE_UNITS = 46341;
const LARGE_PRICE = 46341;
const LARGE_EXPECTED = Number(BigInt(LARGE_UNITS) * BigInt(LARGE_PRICE));

const bindings = [
  ['src/cost.mjs (direct export)', directPairCost],
  ['src/math.mjs (re-export)', reexportedPairCost],
];

for (const [label, pairCost] of bindings) {
  test(`pairCost from ${label} returns 36 for 3 units at price 12`, () => {
    assert.equal(typeof pairCost, 'function');
    assert.equal(pairCost(3, 12), 36);
  });

  test(`pairCost from ${label} returns 0 for zero units`, () => {
    assert.equal(pairCost(0, 12), 0);
    assert.equal(pairCost(0, 0), 0);
  });

  test(`pairCost from ${label} returns 0 for zero price`, () => {
    assert.equal(pairCost(3, 0), 0);
    assert.equal(pairCost(1, 0), 0);
  });

  test(`pairCost from ${label} returns the exact safe-integer product for large inputs`, () => {
    assert.equal(pairCost(LARGE_UNITS, LARGE_PRICE), LARGE_EXPECTED);
    assert.equal(pairCost(1, LARGE_PRICE), LARGE_PRICE);
    assert.equal(pairCost(LARGE_UNITS, 1), LARGE_UNITS);
  });
}
