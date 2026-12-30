/** How a second contact reaches tomorrow's list. Additional diagnostic, separate from the decision. */
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {inputTrace, marketControls} from './market-controls.mjs';
import {point} from './market.mjs';
import {shopping, checkShopping} from './market-state.mjs';
import assert from 'node:assert/strict';

const squash = '애호박';
const move = ['move','내일',...shopping().filter(r=>r.day==='오늘' && !r.bought).map(r=>r.id)];

async function tap(page, target) {
  const xy = await point(target);
  assert.ok(xy);
  await page.touchscreen.tap(...xy);
  await page.waitForTimeout(330);
}

async function trial(browser, source, size, shot) {
  const {page, context, issues} = await fileApp(browser, source, size);
  try {
    await page.evaluate(() => document.fonts.ready.then(()=>true));
    await page.waitForTimeout(450);
    const ui = await marketControls(page);
    await tap(page,ui.start);
    await tap(page,page.locator('button').filter({visible:true,hasText:/전체 선택|모두 선택/}));
    assert.equal(await ui.selected.count(),5);
    if (ui.review) await tap(page,ui.review);
    const result = await shot(page,ui);
    assert.deepEqual(issues,[]);
    return result;
  } finally {await context.close();}
}

async function read(page, ui) {
  let panel = null;
  if (await ui.roster.count()) {
    panel = 'owner';
    await page.keyboard.press('Escape');
    await page.waitForTimeout(330);
  } else if (await ui.cancel.count()) {
    panel = 'selection';
    await tap(page,ui.cancel);
  }
  assert.equal(await ui.cancel.count(),0);
  assert.equal(await ui.roster.count(),0);
  const a = await ui.read();
  const next = a.day === '오늘' ? '내일' : '오늘';
  await tap(page,ui.tab(next));
  const b = await ui.read();
  assert.equal(b.day,next);
  const days = {[a.day]:a.items, [b.day]:b.items};
  const items = [...a.items,...b.items];
  const bought = items.filter(r=>r.bought).map(r=>r.id).sort();
  const undo = days.오늘.length === 6;
  const changes = undo ? [] : [move];
  for (const item of items) {
    if (item.bought !== (item.id==='들기름')) changes.push(['toggle',item.id]);
  }
  // Any other owner, quantity, item or date difference must be examined separately.
  checkShopping(days,...changes);
  return {panel, day:a.day, undo, bought};
}

async function replay(browser, source, size, first, second, trace) {
  return trial(browser,source,size, async (page,ui) => {
    const events = trace && await inputTrace(page);
    await page.touchscreen.tap(...first);
    await page.waitForTimeout(145);
    await page.touchscreen.tap(...second);
    await page.waitForTimeout(480);
    const seen = events ? await events.evaluate(get=>get()) : [];
    return {outcome:await read(page,ui), seen};
  });
}

async function examine(browser, source, size) {
  const [first, other] = await trial(browser,source,size,async (page,ui)=>{
    const first = await point(ui.commit);
    assert.ok(first);
    assert.ok(await ui.commit.evaluate((el,[x,y]) =>
      el.contains(document.elementFromPoint(x+16,y)),first));
    await page.touchscreen.tap(...first);
    await page.waitForTimeout(510);
    const other = await point(ui.buy(squash));
    assert.ok(other);
    assert.deepEqual(await read(page,ui),{panel:null,day:'내일',undo:false,bought:['들기름']});
    return [first,other];
  });
  for (const [intent,next] of [['center',first],['near',[first[0]+16,first[1]]],['squash',other]]) {
    const plain = await replay(browser,source,size,first,next,false);
    const {outcome,seen} = await replay(browser,source,size,first,next,true);
    const downs = seen.filter(e=>e.type==='pointerdown' && e.trusted);
    const interval = downs.length===2 ? downs[1].t-downs[0].t : null;
    console.log(JSON.stringify({source,engine:browser.browserType().name(),...size,
      intent,points:[first,next],requested:145,interval,plain:plain.outcome,outcome,seen}));
  }
}

const sources = process.argv.slice(2);
assert.ok(sources.length);
for (const engine of Object.values(engines)) {
  const browser = await engine.launch();
  try {
    for (const source of sources) for (const [width,height] of [[360,740],[412,820]]) {
      await examine(browser,source,{width,height});
    }
  } finally {await browser.close();}
}
