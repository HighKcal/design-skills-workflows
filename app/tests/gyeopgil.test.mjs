import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { engines, mobile, inspectLayout } from '../research/mobile.mjs';

const source = 'examples/gyeopgil/index.html';
const viewport = {width:320, height:568};

async function visibleFocus(page, locator) {
  await page.waitForFunction(() => history.state?.sheet === undefined);
  await locator.evaluate(el => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => ok()))));
  const info = await locator.evaluate(el => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return {
      active: document.activeElement === el,
      visible: left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight,
      covered: !el.contains(document.elementFromPoint((left+right)/2, (top+bottom)/2)),
    };
  });
  assert.deepEqual(info, {active:true, visible:true, covered:false}, String(locator));
}

for (const [name, engine] of Object.entries(engines)) {
  test(name + ' · 겹길', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());

    await t.test('창 안에 동서 두 방향 조작부가 있고 글자와 아이콘이 한 줄에 맞는다', async t => {
      const { page, context, issues } = await mobile(browser, source, viewport);
      t.after(() => context.close());
      await page.evaluate(() => document.fonts.ready.then(() => true));
      for (const side of ['서쪽','동쪽']) {
        const course = page.getByRole('article',{name:new RegExp(side)});
        for (const selector of ['.mark', '.store']) {
          const bounds = await course.locator(selector).evaluate(el => {
            const {bottom, height} = el.getBoundingClientRect();
            const middle = item => {
              const rect = el.querySelector(item).getBoundingClientRect();
              return rect.y + rect.height/2;
            };
            return {bottom,height,misalignment:Math.abs(middle('span') - middle('svg'))};
          });
          assert.ok(bounds.bottom <= viewport.height && bounds.height >= 44 && bounds.misalignment < 1,
            JSON.stringify(bounds));
        }
      }
      assert.deepEqual(issues, []);
    });

    await t.test('저장 중 복귀, 실패와 재시도, 취소와 마지막 안내 삭제 후 다음 행동', async t => {
      const { page, context, issues } = await mobile(browser, source, viewport);
      t.after(() => context.close());
      const button = name => page.getByRole('button',{ name });
      const device = page.locator('#device');
      const dialog = page.getByRole('dialog');
      const west = button(/서쪽.*저장됨/);
      const retry = button(/동쪽.*다시 시도/);
      const east = button(/동쪽.*저장됨/);
      await button(/동쪽.*안내 저장/).tap();
      await button(/접힌.*안내 저장/).tap();
      assert.equal(await page.locator('.store[aria-busy=true]').count(), 2);
      await page.reload();
      await device.tap();
      await retry.waitFor();
      await button(/접힌.*저장됨/).waitFor();
      assert.equal(await page.locator('#deviceHint').innerText(), '저장 완료 2개 · 저장 실패 1개');
      await button(/접힌.*저장됨/).tap();
      await page.locator('#remove').tap();
      await visibleFocus(page,retry);
      await west.tap();
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
      await visibleFocus(page,west);
      await west.tap();
      await page.goBack();
      await dialog.waitFor({state:'hidden'});
      await visibleFocus(page,west);
      await page.addStyleTag({ content:'html{font-size:200%!important}' });
      await west.tap();
      assert.equal((await inspectLayout(page)).overflow, 0);
      await page.locator('#remove').tap();
      await visibleFocus(page,retry);
      assert.equal(await page.locator('#deviceHint').innerText(),'저장 완료 0개 · 저장 실패 1개');
      await page.keyboard.press('Enter');
      await button(/동쪽.*저장 중/).waitFor();
      await page.reload();
      await device.tap();
      await east.waitFor();
      assert.equal(await page.locator('#deviceHint').isVisible(),false);
      await east.tap();
      await page.locator('#remove').tap();
      await visibleFocus(page,page.locator('#browse'));
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('article:visible').count(), 4);
      await page.reload();
      assert.equal(await page.locator('.store[data-phase=available]').count(), 4);
      assert.equal(await page.locator('.mark[aria-pressed=true]').count(), 2);
      assert.deepEqual(issues, []);
    });

    await t.test('글자가 클 때 사라진 관심 항목에 이어 조작할 버튼을 보인다', async t => {
      const { page, context, issues } = await mobile(browser,source,viewport);
      t.after(() => context.close());
      await page.addStyleTag({ content:'html{font-size:200%!important}' });
      const mark = regex => page.getByRole('button',{name:regex});
      await mark(/접힌.*관심/).tap();
      await mark(/해가.*관심/).tap();
      await page.locator('#liked').tap();
      await mark(/접힌.*관심/).focus();
      await page.keyboard.press('Enter');
      await visibleFocus(page,mark(/해가.*관심/));
      await page.keyboard.press('Enter');
      await visibleFocus(page,mark(/동쪽.*관심/));
      assert.equal(await page.locator('article:visible').count(),2);
      assert.deepEqual(issues,[]);
    });

    await t.test('파일을 직접 열어 실행하고 저장 공간을 쓸 수 없을 때 알린다', async t => {
      const page = await browser.newPage({viewport});
      t.after(() => page.context().close());
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      const file = pathToFileURL(resolve(source)).href;
      await page.goto(file);
      assert.equal(await page.locator('article').count(),4);
      await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {get() { throw new Error('unavailable'); }});
      });
      await page.reload();
      assert.ok(await page.locator('#warning').isVisible());
      await page.getByRole('button',{name:/접힌.*관심/}).click();
      assert.equal(await page.locator('.mark[aria-pressed=true]').count(),3);
      assert.deepEqual(errors,[]);
    });
  });
}
