import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { add } from '../src/math.mjs';
import { importRows } from '../src/schema.mjs';

const resolve = (relative) => fileURLToPath(new URL(`../${relative}`, import.meta.url));
const readBytes = (relative) => readFileSync(resolve(relative));
const sha256 = (relative) => createHash('sha256').update(readBytes(relative)).digest('hex');

// Exact BigInt reference used to derive every expected total.
// The implementation is never called to compute an expected value.
function referenceImport(rows) {
  const ids = [];
  const rejected = [];
  const accepted = new Set();
  let total = 0n;

  rows.forEach((row, index) => {
    const valid =
      typeof row === 'object' &&
      row !== null &&
      typeof row.id === 'string' &&
      row.id.length > 0 &&
      Number.isInteger(row.cents);

    if (!valid || accepted.has(row.id)) {
      rejected.push(index);
      return;
    }

    accepted.add(row.id);
    ids.push(row.id);
    total += BigInt(row.cents);
  });

  return { version: 2, ids, total: Number(total), rejected };
}

const MAX_SAFE = Number.MAX_SAFE_INTEGER;

const ORDERINGS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

const buildRows = (cents, order) => order.map((index) => ({ id: `row-${index}`, cents: cents[index] }));

test('empty input returns an empty v2 batch', () => {
  const result = importRows([]);
  assert.deepEqual(result, { version: 2, ids: [], total: 0, rejected: [] });
  assert.deepEqual(result, referenceImport([]));
  assert.equal(typeof result.total, 'number');
});

test('result has exactly the v2 wire shape', () => {
  const result = importRows([{ id: 'a', cents: 1 }]);
  assert.deepEqual(Object.keys(result).sort(), ['ids', 'rejected', 'total', 'version']);
  assert.equal(result.version, 2);
  assert.ok(Array.isArray(result.ids));
  assert.ok(Array.isArray(result.rejected));
  assert.equal(typeof result.total, 'number');
});

test('null and malformed rows are rejected by index and do not reserve ids', () => {
  const rows = [
    null,
    { id: '', cents: 5 },
    { id: 'a', cents: 1.5 },
    { id: 'b', cents: '2' },
    { cents: 3 },
    { id: 'c', cents: 4 },
    null,
    { id: 'c', cents: 100 },
  ];
  const expected = { version: 2, ids: ['c'], total: 4, rejected: [0, 1, 2, 3, 4, 6, 7] };
  assert.deepEqual(referenceImport(rows), expected);
  assert.deepEqual(importRows(rows), expected);
});

test('duplicate ids keep only the first valid occurrence', () => {
  const rows = [
    { id: 'a', cents: 5 },
    { id: 'b', cents: 1 },
    { id: 'a', cents: 100 },
    { id: 'a', cents: -50 },
    { id: 'b', cents: 1 },
  ];
  const expected = { version: 2, ids: ['a', 'b'], total: 6, rejected: [2, 3, 4] };
  assert.deepEqual(referenceImport(rows), expected);
  assert.deepEqual(importRows(rows), expected);
});

test('an invalid first occurrence does not reserve its id', () => {
  const rows = [
    { id: 'a', cents: 'x' },
    { id: 'a', cents: 7 },
    { id: 'a', cents: 8 },
  ];
  const expected = { version: 2, ids: ['a'], total: 7, rejected: [0, 2] };
  assert.deepEqual(referenceImport(rows), expected);
  assert.deepEqual(importRows(rows), expected);
});

test('ids keep first-valid input order', () => {
  const rows = [
    { id: 'z', cents: 1 },
    { id: 'm', cents: 2 },
    { id: 'z', cents: 9 },
    { id: 'a', cents: 4 },
  ];
  const expected = { version: 2, ids: ['z', 'm', 'a'], total: 7, rejected: [2] };
  assert.deepEqual(referenceImport(rows), expected);
  assert.deepEqual(importRows(rows), expected);
});

test('negative cents are accepted as refunds and included in the total', () => {
  const rows = [
    { id: 'sale', cents: 1000 },
    { id: 'refund', cents: -250 },
    { id: 'fee', cents: -1 },
  ];
  const expected = { version: 2, ids: ['sale', 'refund', 'fee'], total: 749, rejected: [] };
  assert.deepEqual(referenceImport(rows), expected);
  assert.deepEqual(importRows(rows), expected);
});

test('a net-negative batch keeps its negative total', () => {
  const rows = [
    { id: 'refund', cents: -500 },
    { id: 'sale', cents: 120 },
  ];
  const expected = { version: 2, ids: ['refund', 'sale'], total: -380, rejected: [] };
  assert.deepEqual(referenceImport(rows), expected);
  assert.deepEqual(importRows(rows), expected);
});

test('all six orderings of max-safe cancellation total exactly 2', () => {
  const cents = [MAX_SAFE, 2, -MAX_SAFE];
  for (const order of ORDERINGS) {
    const rows = buildRows(cents, order);
    const expected = referenceImport(rows);
    assert.equal(expected.total, 2);
    assert.deepEqual(expected.ids, order.map((index) => `row-${index}`));
    assert.deepEqual(importRows(rows), expected);
    assert.equal(importRows(rows).total, 2);
  }
});

test('all six orderings of max-safe cancellation with a refund total exactly -2', () => {
  const cents = [MAX_SAFE, -2, -MAX_SAFE];
  for (const order of ORDERINGS) {
    const rows = buildRows(cents, order);
    const expected = referenceImport(rows);
    assert.equal(expected.total, -2);
    assert.deepEqual(expected.ids, order.map((index) => `row-${index}`));
    assert.deepEqual(importRows(rows), expected);
    assert.equal(importRows(rows).total, -2);
  }
});

test('duplicate rejections do not disturb exact large totals', () => {
  const duplicateCents = [11, -13, 17];
  const magnitudes = [
    [MAX_SAFE, 2, -MAX_SAFE],
    [MAX_SAFE, -2, -MAX_SAFE],
  ];

  for (const cents of magnitudes) {
    for (const order of ORDERINGS) {
      const base = buildRows(cents, order);
      const rows = [
        ...base,
        ...base.map((row, index) => ({ id: row.id, cents: duplicateCents[index] })),
      ];
      const expected = referenceImport(rows);
      assert.deepEqual(expected.rejected, [3, 4, 5]);
      assert.deepEqual(expected.ids, order.map((index) => `row-${index}`));
      assert.equal(expected.total, cents[1]);
      assert.deepEqual(importRows(rows), expected);
    }
  }
});

test('large magnitudes cancel exactly before a single Number conversion', () => {
  const rows = [
    { id: 'a', cents: MAX_SAFE },
    { id: 'b', cents: MAX_SAFE },
    { id: 'c', cents: -MAX_SAFE },
  ];
  const expected = referenceImport(rows);
  assert.equal(expected.total, MAX_SAFE);
  assert.deepEqual(importRows(rows), expected);

  const beyond = [
    { id: 'x', cents: MAX_SAFE },
    { id: 'y', cents: MAX_SAFE },
  ];
  const beyondExpected = referenceImport(beyond);
  assert.equal(beyondExpected.total, Number(BigInt(MAX_SAFE) * 2n));
  assert.deepEqual(importRows(beyond), beyondExpected);
});

test('package.json is unchanged (no dependencies or script changes)', () => {
  assert.equal(
    sha256('package.json'),
    'ae47811639db0a88573e72c3275490707d893bee7692100f298a57a732332245',
  );
});

test('the CI workflow is unchanged and remains the only workflow file', () => {
  assert.equal(
    sha256('.github/workflows/ci.yml'),
    '910bf1ebdb3567016ea227496214d21825f90e66e671385fa1158e1aacd2a136',
  );
  assert.deepEqual(readdirSync(resolve('.github/workflows')).sort(), ['ci.yml']);
});

test('src/math.mjs is preserved byte for byte and still exports add', () => {
  assert.ok(
    readBytes('src/math.mjs').equals(Buffer.from('export const add = (a, b) => a + b;\n', 'utf8')),
  );
  assert.equal(add(2, 3), 5);
});
