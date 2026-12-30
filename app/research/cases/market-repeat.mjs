/** Compare repeating one purchase contact with asking for another item.
 * Locate points in one isolated context. Replay without reading geometry in between.
 */
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {marketControls, inputTrace} from './market-controls.mjs';
import {point} from './market.mjs';
import assert from 'node:assert/strict';

async function trial(browser, source, size, run) {
  const {page, context, issues} = await fileApp(browser, source, size);
  try {
    await page.evaluate(() => document.fonts.ready.then(()=>true));
    await page.waitForTimeout(400);
    const value = await run(page);
    assert.deepEqual(issues, []);
    return value;
  } finally {await context.close();}
}

async function probe(browser, source, size) {
  const [a,b] = await trial(browser, source, size, async page => {
    const ui = await marketControls(page);
    const a = await point(ui.buy('찌개용 두부'));
    assert.ok(a);
    await page.touchscreen.tap(...a);
    await page.waitForTimeout(500);
    const b = await point(ui.buy('대파'));
    assert.ok(b);
    return [a,b];
  });
  for (const [intent,next] of [['same',a],['other',b]]) {
    await twice(browser,source,size,intent,a,next,120,marketControls);
  }
}

async function twice(browser, source, size, intent, a, next, requested, prepare, expectedOwner) {
  const replay = async observed => trial(browser, source, size, async page => {
    const ui = await prepare(page);
    const trace = observed ? await inputTrace(page) : null;
    await page.touchscreen.tap(...a);
    await page.waitForTimeout(requested);
    await page.touchscreen.tap(...next);
    await page.waitForTimeout(460);
    const rows = await ui.read();
    assert.equal(rows.day, '오늘');
    if (expectedOwner) {
      const [item,person] = expectedOwner;
      assert.equal(rows.items.find(r => r.id === item)?.owner, person);
    }
    const bought = rows.items.filter(r => r.bought).map(r => r.id).sort();
    const events = trace ? await trace.evaluate(read => read()) : null;
    return {bought, events, oil:rows.items.find(r=>r.id==='들기름')?.owner};
  });
  const plain = await replay(false);
  const tracing = await replay(true);
  const down = tracing.events.filter(e => e.type === 'pointerdown' && e.trusted);
  const interval = down.length === 2 ? down[1].t-down[0].t : null;
  console.log(JSON.stringify({source, browser:browser.browserType().name(), ...size,
    intent, requested, points:[a,next], interval, plainOwner:plain.oil, unobserved:plain.bought,...tracing}));
}

async function afterSheet(browser, source, size, near) {
  const [item,person] = near ? ['애호박','나'] : ['들기름','소라'];
  async function open(page) {
    const ui = await marketControls(page);
    const pos = await point(ui.owner(item));
    assert.ok(pos);
    await page.touchscreen.tap(...pos);
    await page.waitForTimeout(450);
    return ui;
  }
  const [where, side] = await trial(browser,source,size,async page => {
    const ui = await open(page);
    const button = ui.choose(person);
    const where = await point(button);
    assert.ok(where);
    if (near) assert.ok(await button.evaluate((el,[x,y]) =>
      el.contains(document.elementFromPoint(x+16,y)), where));
    await page.touchscreen.tap(...where);
    await page.waitForTimeout(450);
    const actual = await ui.read();
    assert.equal(actual.items.find(r=>r.id===item).owner,person);
    assert.deepEqual(actual.items.filter(r=>r.bought).map(r=>r.id),['들기름']);
    const side = await point(ui.buy('대파'));
    assert.ok(side);
    return [where,side];
  });
  const test = near
    ? [['center',where,120],['near',[where[0]+16,where[1]],120],['leek',side,120]]
    : [['repeat',where,110],['delayed',where,420],['side',side,110]];
  for (const [intent,next,requested] of test) {
    await twice(browser,source,size,intent,where,next,requested,open,[item,person]);
  }
}

const sources = process.argv.slice(2);
const near = sources[0]==='--near';
const layer = sources[0]==='--sheet' || near;
if (layer) sources.shift();
assert.ok(sources.length);
for (const engine of Object.values(engines)) {
  const browser = await engine.launch();
  try {
    for (const source of sources) for (const [width,height] of [[360,740],[412,820]]) {
      if (layer && (near || width === 360)) await afterSheet(browser, source, {width,height}, near);
      if (!layer) await probe(browser, source, {width,height});
    }
  } finally { await browser.close(); }
}
