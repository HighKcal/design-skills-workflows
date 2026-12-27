/** Replay either independent 0002 workbench with its own storage and Broadway display. */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { withGtk } from '../gtk.mjs';
import { checkQuilt, pattern, sequence } from './quilt-state.mjs';

const [file, output] = process.argv.slice(2);
const local = resolve('.local') + '/';
assert.ok(file && output && resolve(output).startsWith(local), 'Usage: quilt.mjs APP.py .local/result');
mkdirSync(output, { recursive: true });
assert.equal(realpathSync(output), resolve(output));
const dataDir = mkdtempSync(resolve('.local/quilt-'));
const stored = join(dataDir, 'quilt-workbench/progress.json');
const options = { width: 1500, height: 980, dataDir };
const moves = [], checks = [];
const small = [780,560], large = [1320,850];

function button(nodes, key) {
  const matches = nodes.filter(w => w.type === 'GtkButton' &&
    (key === 'undo' ? (w.label || w.tip || '').includes('되돌리기') :
      w.tip?.startsWith(typeof key === 'number' ? key + '번 ' : key + ' ·')));
  assert.equal(matches.length, 1, 'Expected one ' + key);
  return matches[0];
}

// Compare actual per-button labels, sensitivity, and the status bar to the saved file.
// A correct number does not prove a correct drawing. Review the captured motifs too.
function observe(nodes) {
  const basket = {}, placed = {};
  for (const id of Object.keys(pattern)) {
    const tile = button(nodes, id);
    const number = Number(tile.tip.match(/(\d+)번/)[1]);
    const filled = tile.tip.includes('놓음');
    assert.equal(number, pattern[id], id);
    assert.equal(tile.enabled, !filled, id);
    if (filled) placed[id] = number;
  }
  for (const id of [17, 71, 24, 31]) {
    const swatch = button(nodes, id);
    const qty = Number(swatch.tip.match(/(\d+)장$/)[1]);
    const labels = nodes.filter(w => {
      if (!w.text) return false;
      let parent = w.parent;
      while (parent !== null) {
        if (nodes[parent] === swatch) return true;
        parent = nodes[parent].parent;
      }
      return false;
    });
    assert.ok(labels.some(w => w.text === qty + '장'), 'Visible count for ' + id);
    if (!qty) assert.equal(swatch.enabled, false);
    basket[id] = qty;
  }
  const counter = nodes.find(w => /^\d+ \/ 12/.test(w.text));
  return { placed, basket, total: parseInt(counter.text, 10) };
}

async function session(task) {
  await withGtk(file, async ({tree, page, click, resize, capture, until, warnings}) => {
    async function size(pair) {
      assert.deepEqual(await resize(...pair), pair, 'Requested window size not available');
    }
    async function press(key) {
      const item = button(await tree(), key);
      assert.ok(item.enabled, 'Not enabled ' + key);
      await click(item);
      await page.mouse.move(0,0);
      await delay(100);
    }
    async function select(id) {
      await press(id);
      await until(async () => button(await tree(),id).tip.includes('선택'), id + ' selected');
    }
    async function record(label, shot) {
      await page.mouse.move(0,0);
      await delay(220);
      const nodes = await tree();
      const saved = existsSync(stored) ? JSON.parse(readFileSync(stored)) : [];
      assert.deepEqual(Array.isArray(saved) ? saved : saved.placements, moves, label);
      const status = observe(nodes);
      checkQuilt(status, moves);
      const [,,width,height] = nodes[0].rect;
      const clipping = nodes.filter(w => {
        const [x,y,dx,dy] = w.rect;
        return w.text && (w.ellipsized || x < -1 || y < -1 || x+dx > width+1 || y+dy > height+1);
      }).map(w => w.text);
      const f = nodes.find(w => w.focus);
      const focus = f?.label || f?.tip || f?.type || 'none';
      console.log(label, status.total, width, height, 'focus', focus, 'check clipping', clipping);
      checks.push(label);
      if (shot) await capture(join(output,shot + '.png'));
    }
    async function place(id, selected = false) {
      if (!selected) await select(id);
      await press(pattern[id]);
      await until(async () => !button(await tree(),id).enabled, 'place ' + id);
      moves.push(id);
      await record(id);
    }
    try {
      await task({size,tree,press,select,record,place});
    } finally {
      if (warnings.length) console.warn(warnings);
    }
  }, options);
}

try {
  await session(async ({size,tree,press,select,record,place}) => {
    await size(small);
    await record('start','01');
    await select('B4');
    await press(17);
    assert.ok((await tree()).some(w => w.text?.includes('고른 17번')));
    await record('wrong','02');
    await place('B4',true);
    await place('B3');
    await size(large);
    await record('large','03');
    await press('undo');
    assert.equal(moves.pop(),'B3');
    await record('undo');
  });
  await session(async ({size,record,place}) => {
    await size(large);
    await record('relaunch');
    for (const id of sequence.slice(1)) await place(id);
    await size(small);
    await record('complete','04');
  });
  assert.deepEqual(moves, sequence);
  console.log('checked',checks.length);
} finally {
  rmSync(dataDir, {recursive:true,force:true});
}
