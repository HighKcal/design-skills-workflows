import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shopping, checkShopping} from '../research/cases/market-state.mjs';

const carry = ['move', '내일', '애호박', '찌개용 두부', '대파'];
const reassign = ['owner', '애호박', '준'];
const buy = ['toggle', '찌개용 두부'];

function days() {
  return {
    오늘: [
      {id: '들기름', qty: '1병', owner: '나', bought: true},
      {id: '배', qty: '4개', owner: '나', bought: false},
      {id: '부침용 두부', qty: '2모', owner: '소라', bought: false},
    ],
    내일: [
      {id: '우유', qty: '1L', owner: '준', bought: false},
      {id: '순두부', qty: '2봉', owner: '나', bought: false},
      {id: '콩나물', qty: '1봉', owner: '미정', bought: false},
      {id: '애호박', qty: '2개', owner: '미정', bought: false},
      {id: '찌개용 두부', qty: '1모', owner: '나', bought: false},
      {id: '대파', qty: '1단', owner: '미정', bought: false},
    ],
  };
}

test('two full lists, independent of the order of purchase groups', () => {
  const rows = days();
  checkShopping(rows, carry);
  rows.내일[3].owner = '준';
  rows.내일[4].bought = true;
  rows.내일.reverse();
  checkShopping(rows, carry, reassign, buy);
  assert.deepEqual(shopping(buy, buy), shopping());
});

test('same totals and owner counts can hide the wrong pairing or the wrong tofu', () => {
  const rows = days();
  rows.내일[5].owner = '나';
  rows.내일[4].owner = '미정';
  assert.throws(() => checkShopping(rows, carry), assert.AssertionError);
  assert.throws(() => checkShopping(days(),
    ['move', '내일', '부침용 두부', '찌개용 두부', '대파']), assert.AssertionError);
});

test('catch left-behind duplicate, lost neighbor and wrong quantity, even after a truthful notice', () => {
  const rows = days();
  rows.오늘.push({...rows.내일[3], owner: '소라'});
  assert.throws(() => checkShopping(rows, carry), /duplicate identity/);
  rows.오늘.pop();
  rows.오늘[2].qty = '1모';
  assert.throws(() => checkShopping(rows, carry), assert.AssertionError);
  rows.오늘.pop();
  assert.throws(() => checkShopping(rows, carry), assert.AssertionError);
});

test('losing an assignment does not undo itself when moved back', () => {
  const roundTrip = shopping(['move', '오늘', '우유'], ['move', '내일', '우유']);
  const original = shopping();
  original.find(r => r.id === '우유').owner = '미정';
  assert.deepEqual(roundTrip, original);
});

test('invalid actions must not create a reference result', () => {
  for (const steps of [[reassign], [buy, carry], [carry, carry], [['move', '내일']],
    [['move', '내일', '들기름']], [['move', '오늘', '우유', '우유']],
    [['move', '오늘', '두부']], [['toggle', '무']], [['own', '배', '나']]]) {
    assert.throws(() => shopping(...steps), assert.AssertionError);
  }
});
