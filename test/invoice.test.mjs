import assert from 'node:assert/strict';
import test from 'node:test';
import { invoiceTotal } from '../src/invoice.mjs';
import { invoiceTotal as reexportedInvoiceTotal } from '../src/math.mjs';

const entryPoints = [
  ['src/invoice.mjs', invoiceTotal],
  ['src/math.mjs', reexportedInvoiceTotal],
];

// Exact reference calculation (BigInt), independent of the implementation.
const referenceTotal = (units, price) => Number(BigInt(units) * BigInt(price));

for (const [label, invoiceTotalFrom] of entryPoints) {
  test(`${label}: invoiceTotal(3, 12) is 36`, () => {
    assert.equal(invoiceTotalFrom(3, 12), 36);
  });

  test(`${label}: zero units yields 0`, () => {
    assert.equal(invoiceTotalFrom(0, 12), 0);
    assert.equal(invoiceTotalFrom(0, 94906265), 0);
  });

  test(`${label}: zero price yields 0`, () => {
    assert.equal(invoiceTotalFrom(3, 0), 0);
    assert.equal(invoiceTotalFrom(94906265, 0), 0);
  });

  test(`${label}: zero units and zero price yields 0`, () => {
    assert.equal(invoiceTotalFrom(0, 0), 0);
  });

  test(`${label}: large safe integers multiply exactly`, () => {
    const cases = [
      [67108864, 67108864],
      [4294967295, 2097151],
      [9007199254740991, 1],
    ];

    for (const [units, price] of cases) {
      assert.ok(Number.isSafeInteger(units) && Number.isSafeInteger(price), 'inputs must be safe integers');
      const expected = referenceTotal(units, price);
      assert.ok(Number.isSafeInteger(expected), `reference product ${units} * ${price} must be a safe integer`);
      assert.equal(invoiceTotalFrom(units, price), expected);
    }
  });
}
