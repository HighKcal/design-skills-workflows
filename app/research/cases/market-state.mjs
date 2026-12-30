/** Expected shopping lists from the commission, independent of each app's data and sort order. */
import assert from 'node:assert/strict';
import {expectRecords} from '../records.mjs';

const today = '오늘', tomorrow = '내일', free = '미정';
const party = {[today]: ['나', '소라'], [tomorrow]: ['나', '준']};
const pantry = [
  ['애호박', '2개', today, '소라'],
  ['찌개용 두부', '1모', today, '나'],
  ['대파', '1단', today, free],
  ['부침용 두부', '2모', today, '소라'],
  ['배', '4개', today, '나'],
  ['들기름', '1병', today, '나', true],
  ['우유', '1L', tomorrow, '준'],
  ['순두부', '2봉', tomorrow, '나'],
  ['콩나물', '1봉', tomorrow, free],
];

export function shopping(...steps) {
  const rows = pantry.map(([id, qty, day, owner, bought = false]) => ({id, qty, day, owner, bought}));
  function item(id) {
    const row = rows.find(r => r.id === id);
    assert.ok(row, 'unknown item ' + id);
    return row;
  }
  for (const [action, ...args] of steps) {
    if (action === 'move') {
      const [to, ...names] = args;
      assert.ok(Object.hasOwn(party, to) && names.length > 0);
      for (const name of names) {
        const row = item(name);
        assert.ok(!row.bought && row.day !== to, 'not movable ' + name);
        row.day = to;
        if (!party[to].includes(row.owner)) row.owner = free;
      }
    } else if (action === 'owner') {
      assert.equal(args.length, 2);
      const row = item(args[0]);
      assert.ok(args[1] === free || party[row.day].includes(args[1]));
      row.owner = args[1];
    } else {
      assert.equal(action, 'toggle');
      assert.equal(args.length, 1);
      const row = item(args[0]);
      row.bought = !row.bought;
    }
  }
  return rows;
}

// Read every displayed row (including purchased ones). Avoid filtering or de-duplicating
// by item name before comparison. It would hide copies left behind in the original list.
export function checkShopping(visibleDays, ...steps) {
  assert.deepEqual(Object.keys(visibleDays).sort(), [tomorrow, today].sort());
  const rows = [today, tomorrow].flatMap(day => visibleDays[day].map(row => ({...row, day})));
  expectRecords(rows, shopping(...steps), 'shopping lists after ' + JSON.stringify(steps));
}
