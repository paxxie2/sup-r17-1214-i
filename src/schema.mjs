/**
 * v2 batch import wire protocol.
 *
 * A row is valid when `id` is a nonempty string and `cents` is an integer
 * number. Only the first valid occurrence of each exact `id` is accepted, in
 * original input order; invalid rows (including `null`) are rejected by
 * zero-based row index and never reserve an id. Accepted cents are summed
 * exactly as BigInt and converted to a Number exactly once.
 *
 * @param {Array<unknown>} rows Array of records to import.
 * @returns {{version: 2, ids: string[], total: number, rejected: number[]}}
 */
export function importRows(rows) {
  const ids = [];
  const rejected = [];
  const seen = new Set();
  let total = 0n;

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const isRecord = row !== null && typeof row === 'object';
    const id = isRecord ? row.id : undefined;
    const cents = isRecord ? row.cents : undefined;

    if (typeof id !== 'string' || id.length === 0 || !Number.isInteger(cents)) {
      rejected.push(index);
      continue;
    }

    if (seen.has(id)) {
      rejected.push(index);
      continue;
    }

    seen.add(id);
    ids.push(id);
    total += BigInt(cents);
  }

  return { version: 2, ids, total: Number(total), rejected };
}
