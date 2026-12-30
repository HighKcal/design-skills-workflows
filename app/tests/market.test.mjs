/** Exercise all six shopping-list adapters and both sides of a second transfer.
 * The moved item changes lists twice. Nobody should silently reclaim it on return.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {engines} from '../research/mobile.mjs';
import {fileApp} from '../research/file-app.mjs';
import {point} from '../research/cases/market.mjs';
import {checkShopping} from '../research/cases/market-state.mjs';
import {marketControls} from '../research/cases/market-controls.mjs';

async function returnTrip(browser, path) {
  const {page, context, issues} = await fileApp(browser, path, {width:360, height:740});
  const expected = [];
  try {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const ui = await marketControls(page);
    const item = '애호박';
    async function tap(locator) {
      const p = await point(locator);
      assert.ok(p, 'unreachable ' + locator);
      await page.touchscreen.tap(...p);
      await page.waitForTimeout(300);
    }
    async function read(day) {
      if ((await ui.read()).day !== day) await tap(ui.tab(day));
      const visible = await ui.read();
      assert.equal(visible.day, day);
      return visible.items;
    }
    async function check(day) {
      const other = day === '오늘' ? '내일' : '오늘';
      checkShopping({[other]: await read(other), [day]: await read(day)}, ...expected);
      const row = ui.row(item);
      for (const field of ['name', 'qty', 'owner']) {
        assert.ok(await point(ui.single(row, field)), day + ' ' + field);
      }
    }
    async function move(to) {
      await tap(ui.start);
      await tap(ui.pick(item));
      if (ui.review) await tap(ui.review);
      await tap(ui.commit);
      expected.push(['move', to, item]);
      await check(to);
    }
    await check('오늘');
    await tap(ui.buy('찌개용 두부'));
    expected.push(['toggle', '찌개용 두부']);
    await tap(ui.start);
    const bought = ui.pick('찌개용 두부');
    assert.ok(!await bought.count() || await bought.isDisabled());
    await tap(ui.cancel);
    await check('오늘');
    await move('내일');
    await tap(ui.owner(item));
    await tap(ui.choose('준'));
    expected.push(['owner', item, '준']);
    await move('오늘');
    // A reload should restore the original family and remove the new purchase.
    await page.reload();
    expected.length = 0;
    await check('오늘');
    assert.deepEqual(issues, []);
  } finally {await context.close();}
}

for (const [name, engine] of Object.entries(engines)) {
  test(name + ' · two transfers and a fresh start', async t => {
    const browser = await engine.launch();
    try {
      for (const side of ['before','after','diagnostic']) for (const id of ['01','02']) {
        await t.test(side + ' ' + id, () => returnTrip(browser, 'runs/0013/' + side + '/out/' + id + '/index.html'));
      }
    } finally {await browser.close();}
  });
}
