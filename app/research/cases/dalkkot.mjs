/** Replay the studio under app/research/gtk.mjs. Use only the private directory created below. */
import assert from 'node:assert/strict';
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync,
  rmSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const { withGtk } = await import(resolve('research/gtk.mjs'));
const [file, output] = process.argv.slice(2);
assert.ok(file && output && resolve(output).startsWith(resolve('.local') + '/'),
  'Run from app/: bash research/env.sh node CHECK.mjs MAIN.py .local/RESULTS');
mkdirSync(output, { recursive: true });
assert.equal(realpathSync(output), resolve(output));
const dataDir = mkdtempSync(join(output, 'session-'));
const folder = join(dataDir, 'dalkkot-quilt');
const save = join(folder, 'board.json');
const plan = { A1:24, A2:17, A3:71, A4:24, B1:17, B2:31, B3:31, B4:71,
  C1:24, C2:71, C3:17, C4:24 };
const initial = ['A1','A4','B2','C1','C4'];
const moves = [];
const record = steps => JSON.stringify({ version:1, placements:steps });
const small = [780,560], large = [1320,850];
let checks = 0, sessions = 0;

function button(nodes, key) {
  const matches = nodes.filter(w => w.type === 'GtkButton' && (
    key === 'undo' ? w.label?.includes('되돌리기') :
    Object.hasOwn(plan,key) ? w.tip?.startsWith(key + ' ·') :
    typeof key === 'number' ? w.tip?.startsWith(key + '번 ') : w.label === key));
  assert.equal(matches.length, 1, 'Expected one button for ' + key);
  return matches[0];
}

function geometry(nodes) {
  const [,,width,height] = nodes[0].rect;
  for (const w of nodes.filter(item => item.text)) {
    const [x,y,dx,dy] = w.rect;
    assert.ok(!w.ellipsized && x >= -1 && y >= -1 &&
      x+dx <= width+1 && y+dy <= height+1, 'Clipped ' + w.text);
  }
}

function verify(nodes, state, path) {
  const slots = new Set([...initial,...moves]);
  const basket = { 17:0, 71:0, 31:0, 24:0 };
  const labels = nodes.map(w => w.text);
  const locked = state !== 'board';
  for (const [id, n] of Object.entries(plan)) {
    const tile = button(nodes, id);
    assert.ok(tile.tip.includes(n + '번'));
    assert.equal(tile.tip.includes('놓음'), slots.has(id), id);
    assert.equal(tile.enabled, !locked && !slots.has(id), id);
    const tag = (slots.has(id) ? '✓ ' : '+ ') + id + ' · ' + n + '번';
    assert.equal(labels.includes(tag), state !== 'preview', tag);
    if (!slots.has(id)) basket[n]++;
  }
  for (const [id, qty] of Object.entries(basket)) {
    const swatch = button(nodes, Number(id));
    assert.ok(swatch.tip.endsWith(' ' + qty + '장'));
    assert.equal(swatch.enabled, !locked && qty > 0);
    const inside = nodes.filter(w => {
      let p = w.parent;
      while (p !== null) {
        if (nodes[p] === swatch) return true;
        p = nodes[p].parent;
      }
      return false;
    }).map(w => w.text);
    assert.ok(inside.includes(qty + '장'), 'Visible count for ' + id);
    if (id === '17') assert.ok(inside.includes('곧은 변 왼쪽'));
    if (id === '71') assert.ok(inside.includes('곧은 변 오른쪽'));
  }
  assert.ok(labels.includes(slots.size + ' / 12칸'));
  assert.ok(labels.includes(12 - slots.size + '장 남음'));
  assert.ok(labels.includes((state === 'preview' ? '실제 ' : '') + '빈칸 ' + (12 - slots.size) + '개'));
  if (state === 'failed') {
    assert.ok(labels.some(t => t?.startsWith('저장 실패 ·')));
    assert.ok(!labels.includes('열두 칸을 모두 채웠어요'));
    assert.ok(button(nodes,'다시 저장').enabled);
    assert.ok(button(nodes,'취소').enabled);
  } else {
    assert.equal(button(nodes,'undo').enabled, !locked && !!moves.length);
    if (!locked && slots.size === 12) assert.ok(labels.includes('열두 칸을 모두 채웠어요'));
  }
  if (moves.length || existsSync(path)) {
    assert.deepEqual(JSON.parse(readFileSync(path,'utf8')), JSON.parse(record(moves)));
  }
  geometry(nodes);
  checks++;
}

// This works even on systems that bypass permission bits. No user data is accessed.
async function blocked(fn) {
  renameSync(folder, folder + '.held');
  writeFileSync(folder, 'temporary test obstacle', {flag:'wx'});
  try {
    await fn(join(folder + '.held','board.json'));
  } finally {
    unlinkSync(folder);
    renameSync(folder + '.held', folder);
  }
}

async function session(run) {
  sessions++;
  await withGtk(file, async ({tree,page,click,capture,resize,until,warnings}) => {
    const size = async pair => assert.deepEqual(await resize(...pair), pair);
    const hit = async key => {
      const b = button(await tree(),key);
      assert.ok(b.enabled, 'Disabled ' + key);
      await click(b);
      await page.mouse.move(0,0);
      await delay(105);
    };
    const key = async code => {
      await page.keyboard.press(code);
      await delay(code === 'Enter' ? 370 : 110);
    };
    const focus = async target => {
      const nodes = await tree();
      const current = nodes.find(w => w.focus);
      assert.ok(button(nodes,target).focus, 'Expected ' + target + ', focused ' +
        (current?.label || current?.tip || 'none'));
    };
    const tabTo = async target => {
      for (let n=0; n<20; n++) {
        if (button(await tree(),target).focus) return n;
        await key('Tab');
      }
      throw Error('Cannot reach ' + target);
    };
    const expect = async value => {
      await until(async () => (await tree()).some(w => value.test(w.text || '')), String(value));
    };
    const shot = async name => {
      await delay(160);
      await capture(join(output, name + '.png'));
    };
    const check = async (name, state='board', path=save) => {
      await delay(65);
      const nodes = await tree();
      verify(nodes,state,path);
      if (name) await shot(name);
    };
    const select = async id => {
      await hit(id);
      await until(async () => button(await tree(),id).tip.includes('선택'), 'select ' + id);
    };
    const place = async (id, selected=false) => {
      if (!selected) await select(id);
      await hit(plan[id]);
      moves.push(id);
      await check();
    };
    await size(small);
    await run({tree, size, hit, key, focus, tabTo, expect, shot, check, select, place, keyboard:page.keyboard});
    assert.deepEqual(warnings, [], 'GTK warnings');
  }, {width:1500,height:980,dataDir});
}

try {
  await session(async ({size,hit,key,focus,expect,check,select,place}) => {
    await check('01-start');
    await select('B4');
    await hit(17);
    await expect(/고른 17번.*왼쪽.*71번.*오른쪽/);
    await check('02-wrong');
    await hit('완성 견본 보기');
    await key('Control+z');
    await check('03-preview','preview');
    await hit('작업판으로');
    await focus(71);
    await expect(/고른 17번.*왼쪽.*71번.*오른쪽/);
    await place('B4',true);
    await place('B3');
    await size(large);
    await check('04-large');
    await hit('undo');
    moves.pop();
    await focus('B3');
    await size(small);
    await check();
    await hit(71);
    await hit('C3');
    await expect(/고른 71번.*오른쪽.*17번.*왼쪽/);
    await focus(17);
    await check();
    await hit('선택 해제');
    await focus('C3');
    await check();
  });

  await session(async ({key,hit,focus,tabTo,expect,check,select,place}) => {
    await expect(/이어서 작업/);
    await check('05-resume');
    assert.equal(await tabTo('B3'),3);
    await key('Enter');
    await focus(31);
    await key('Space');
    moves.push('B3');
    await focus('C2');
    await check('06-depleted');
    await key('F2');
    await focus('작업판으로');
    await key('Escape');
    await focus('C2');
    await key('Control+z');
    moves.pop();
    await focus('B3');
    await check();
    await key('Enter');
    await key('Enter');
    moves.push('B3');
    await check();
    for (const id of ['C2','A2','B1','A3']) await place(id);
    await select('C3');
    await blocked(async original => {
      await hit(17);
      await focus('다시 저장');
      await check('07-final-save-failed','failed',original);
      await key('Space');
      await key('Control+z');
      await key('F2');
      await check(null,'failed',original);
      await key('Escape');
      await focus(17);
      await check(null,'board',original);
      await key('Enter');
      await focus('다시 저장');
      await check(null,'failed',original);
    });
    await key('Enter');
    moves.push('C3');
    await focus('완성 견본 보기');
    await check('08-complete');
    await key('Space');
    await check('09-whole','preview');
    await key('Escape');
    await focus('완성 견본 보기');
    await blocked(async original => {
      await key('Control+z');
      await focus('다시 저장');
      await expect(/C3.*되돌리기/);
      await check('10-undo-failed','failed',original);
    });
    await hit('다시 저장');
    moves.pop();
    await focus('C3');
    await check('11-retried');
    await key('Enter');
    await key('Space');
    moves.push('C3');
    await check();
    await blocked(async original => {
      await hit('undo');
      await check(null,'failed',original);
    });
    // Stop now, with no retry. The order must still include C3.
  });

  await session(async ({key,focus,tabTo,check}) => {
    await check('12-reopened');
    await focus('완성 견본 보기');
    await tabTo('undo');
    await key('Enter');
    moves.pop();
    await focus('C3');
    await check();
  });

  const saved = readFileSync(save);
  writeFileSync(save, '{');
  await session(async ({tree,hit,key,expect,shot,check}) => {
    await expect(/읽을 수 없어요/);
    await shot('13-recovery');
    for (const bytes of [Buffer.from('{'), Buffer.from([255]), record(['A1']),
      record(['B3','B3']), record(['D1']), record([null]), '{"version":2,"placements":[]}']) {
      writeFileSync(save, bytes);
      await hit('다시 읽기');
      await key('Control+z');
      await expect(/읽을 수 없어요/);
      const nodes = await tree();
      assert.ok(!nodes.some(w => w.text?.includes('/ 12칸')));
      assert.deepEqual(readFileSync(save), Buffer.from(bytes));
      geometry(nodes);
    }
    writeFileSync(save, saved);
    await hit('다시 읽기');
    await check();
    const changed = record(['A3']);
    writeFileSync(save, changed);
    await hit('undo');
    await expect(/바뀌었거나/);
    assert.equal(readFileSync(save,'utf8'), changed);
    await hit('다시 읽기');
    moves.splice(0,moves.length,'A3');
    await check();
  });
  await session(async ({keyboard,hit,key,focus,expect,check,select,size}) => {
    // An extra undo cannot remove any of the five original pieces.
    await keyboard.press('Control+z');
    await keyboard.press('Control+z');
    await delay(200);
    assert.equal(moves.pop(),'A3');
    await check();
    await select('B3');
    await hit(71);
    await expect(/고른 71번.*오른쪽.*31번.*마름모/);
    await focus(31);
    await key('Escape');
    await focus('B3');
    await check();
    // This time choose the fabric first. Deplete both moons before the final diamond.
    for (const id of ['C3','B1','A2','A3','C2','B4']) {
      await hit(plan[id]);
      await hit(id);
      moves.push(id);
      await check();
    }
    await focus('B3');
    await size(large);
    await key('Space');
    await focus(31);
    await key('Space');
    moves.push('B3');
    await focus('완성 견본 보기');
    await expect(/마지막 조각은 B3의 31번/);
    await check();
    await size(small);
    await key('Control+z');
    moves.pop();
    await focus('B3');
    await check();
  });
  console.log('Passed', checks, 'board checks in', sessions, 'sessions, no GTK warnings.');
} finally {
  rmSync(dataDir, {recursive:true,force:true});
}
