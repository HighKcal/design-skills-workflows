import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quiltAt, checkQuilt, sequence, pattern } from '../research/cases/quilt-state.mjs';

test('첫 배치, 수정, 취소와 완성 시점의 수량', () => {
  const start = quiltAt();
  assert.equal(start.total, 5);
  assert.deepEqual(start.basket, { 17: 3, 71: 3, 24: 0, 31: 1 });
  const first = quiltAt(['B4']);
  assert.equal(first.placed.B4, 71);
  assert.equal(first.basket[71], 2);
  const second = quiltAt(['B4', 'B3']);
  assert.equal(second.basket[31], 0);
  assert.equal(second.total, 7);
  delete second.placed.B3;
  second.basket[31]++;
  second.total--;
  checkQuilt(second, ['B4']);
  checkQuilt({ placed: pattern, basket: { 17: 0, 71: 0, 24: 0, 31: 0 }, total: 12 }, sequence);
});

test('장수와 총량이 맞아도 위치·방향·잔량 불일치를 걸러낸다', () => {
  const first = quiltAt(['B4']);
  assert.throws(() => checkQuilt(quiltAt(['C2']), ['B4']), assert.AssertionError);
  assert.throws(() => checkQuilt({ ...first, placed: { ...first.placed, B4: 17 } }, ['B4']), assert.AssertionError);
  assert.throws(() => checkQuilt({ ...first, basket: { ...first.basket, 17: 2, 71: 3 } }, ['B4']), assert.AssertionError);
  assert.throws(() => quiltAt(['B4', 'B4']), /duplicate/);
  assert.throws(() => quiltAt(['D3']), /unknown/);
});
