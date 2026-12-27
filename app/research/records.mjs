/** Compare observed public state by identity, without depending on presentation order. */
import assert from 'node:assert/strict';

function byId(rows) {
  const result = new Map();
  for (const row of rows) {
    const { id, ...fields } = row;
    assert.ok(typeof id === 'string' && id.trim(), 'missing identity');
    assert.ok(!result.has(id), 'duplicate identity ' + id);
    result.set(id, fields);
  }
  return result;
}

export function expectRecords(observed, expected, checkpoint = 'state mismatch') {
  assert.ok(expected.length, 'empty reference');
  assert.deepEqual(byId(observed), byId(expected), checkpoint);
}
