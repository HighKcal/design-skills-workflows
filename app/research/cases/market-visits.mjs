/** Replay the 24 anonymized sequences. No reviewer identity, timing, or private logs needed.
 * Run after research.archive 0013 --rebuild from an archived checkout.
 */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileApp} from '../file-app.mjs';
import {engines} from '../mobile.mjs';
import {expectRecords} from '../records.mjs';
import {marketControls} from './market-controls.mjs';
import {shopping} from './market-state.mjs';

const source = 'runs/0013/';
const visits = JSON.parse(await readFile(source+'visits.json','utf8'));
const [squash,stew,leek,pan] = shopping().map(r=>r.id);
const transfer = ['move','내일',squash,stew,leek];
const assigned = ['owner',squash,'준'];
const buy = id => ['toggle',id];

async function run(browser, {id,work,steps}) {
  assert.match(work, /^[AB]0[12]$/);
  assert.match(id,/^[dr][12][12]-[12]-[12]$/);
  assert.equal(work[2],id[work[0]==='A' ? 1 : 2]);
  const path = source+'pair/'+work[0]+'/out/'+work.slice(1)+'/index.html';
  const {context,page,issues} = await fileApp(browser,path,{width:360,height:740});
  try {
    await page.evaluate(() => document.fonts.ready.then(()=>true));
    await page.waitForTimeout(400);
    const ui = await marketControls(page);
    async function match(day,...changes) {
      const display = await ui.read();
      assert.equal(display.day,day);
      const rows = shopping(...changes).filter(r=>r.day===day).map(({day,...fields})=>fields);
      expectRecords(display.items,rows,id+' '+day);
    }
    async function next(i) {
      const xy = steps[i];
      assert.ok(xy.length===2 && xy.every((n,j)=>Number.isInteger(n) && n>=0 && n<[360,740][j]));
      await page.touchscreen.tap(...xy);
      await page.waitForTimeout(320);
    }
    await match('오늘');
    if (id.startsWith('d')) {
      assert.equal(steps.length,3);
      await next(0);
      await match('오늘',buy(stew));
      await next(1);
      await match('오늘');
      await next(2);
      await match('오늘',buy(pan));
    } else {
      const last = steps.length-1;
      assert.ok(last >= 10 && last < 22);
      const picked = [];
      for (let i=0; i<last-4; i++) {
        await next(i);
        if (!await ui.pick(squash).count()) continue;
        const rows = await ui.selected.allInnerTexts();
        if (rows.length) {
          const selected = [squash,stew,leek,pan].filter(name=>rows.some(r=>r.includes(name)));
          assert.equal(rows.length,selected.length);
          picked.push(selected);
        }
      }
      const first = [squash,stew,leek];
      assert.deepEqual(picked,[[squash],[squash,stew],first,[...first,pan],first]);
      await next(last-4);
      await match('내일',transfer);
      await next(last-3);
      await next(last-2);
      await match('내일',transfer,assigned);
      await next(last-1);
      await match('내일',transfer,assigned,buy(stew));
      await next(last);
      await match('오늘',transfer,assigned,buy(stew));
    }
    assert.deepEqual(issues,[]);
  } finally {await context.close();}
}

assert.equal(new Set(visits.map(v=>v.id)).size,24);
assert.equal(visits.length,24);
const browser = await engines.webkit.launch();
try {
  let actions = 0;
  for (const visit of visits) {
    await run(browser,visit);
    actions += visit.steps.length;
    console.log(visit.id,visit.work,visit.steps.length);
  }
  console.log(browser.version(),visits.length,actions);
} finally {await browser.close();}
