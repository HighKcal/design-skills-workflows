/** Public reference for a quilt. Verify coordinates, not just the number of tiles. */
import assert from 'node:assert/strict';

export const pattern = { A1: 24, A2: 17, A3: 71, A4: 24,
  B1: 17, B2: 31, B3: 31, B4: 71, C1: 24, C2: 71, C3: 17, C4: 24 };
export const initial = ['A1', 'A4', 'B2', 'C1', 'C4'];
export const sequence = ['B4', 'B3', 'C2', 'A2', 'B1', 'A3', 'C3'];

export function quiltAt(moves = []) {
  const occupied = [...initial, ...moves];
  assert.equal(occupied.length, new Set(occupied).size, 'duplicate position');
  const placed = Object.fromEntries(occupied.map(id => {
    assert.ok(Object.hasOwn(pattern, id), 'unknown position ' + id);
    return [id, pattern[id]];
  }));
  const basket = { 17: 0, 71: 0, 24: 0, 31: 0 };
  for (const [id, piece] of Object.entries(pattern)) if (!placed[id]) basket[piece]++;
  return { placed, basket, total: occupied.length };
}

export function checkQuilt(observed, moves = []) {
  assert.deepEqual(observed, quiltAt(moves));
}
