import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engines, mobile, stressText } from '../research/mobile.mjs';
import { contrast } from '../research/ink.mjs';
import { inspectWeb } from '../draft/design-app-flows/scripts/inspect-web.mjs';

const source = 'examples/overnight/index.html';
const row = '[data-item="0"]', tent = '[data-bag="0"]', kitchen = '[data-bag="1"]';
const view = {width:360, height:760, reducedMotion:'reduce'};

async function focusByTab(page, selector) {
  const target = page.locator(selector);
  for (let i = 0; i < 16; i++) {
    if (await target.evaluate(el => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail('No keyboard path to ' + selector);
}

async function hold(page, selector, center = false) {
  const r = await page.locator(selector).boundingBox();
  const point = [r.x + (center ? r.width / 2 : 9), r.y + r.height / 2];
  await page.mouse.move(...point);
  await page.mouse.down();
  return point;
}

async function state(page) {
  return page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('onecamp.kit.1'));
    return {
      bag:document.querySelector('[data-bag][aria-pressed=true]').dataset.bag,
      visible:[...document.querySelectorAll('[data-item][aria-checked=true]')]
        .filter(el => !el.hidden).map(el => el.querySelector('.name').innerText),
      checks:saved?.checked ?? [[0,0,0],[0,0,0]],
      batch:saved?.batch ?? [[0,0,0],[0,0,0]],
      dialog:document.querySelector('#confirm').open,
    };
  });
}

async function checkIndicator(page) {
  const image = (await page.screenshot()).toString('base64');
  const [ring, inside, outside] = await page.evaluate(async bytes => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + bytes;
    await img.decode();
    const c = document.createElement('canvas');
    c.width=img.width; c.height=img.height;
    const ctx=c.getContext('2d');
    ctx.drawImage(img,0,0);
    const rect=document.querySelector('#phases button:focus-visible').getBoundingClientRect();
    return [2,6,0].map(dy => Array.from(ctx.getImageData(
      Math.round(rect.x+rect.width/2),Math.round(rect.y)+dy,1,1).data).slice(0,3));
  },image);
  for (const bg of [inside, outside]) assert.ok(contrast(ring,bg) >= 3,
    JSON.stringify({ring,bg,ratio:contrast(ring,bg)}));
}

for (const [name,engine] of Object.entries(engines)) {
  test(name + ' · 산 너머 한 밤', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());

    await t.test('그림과 요일 사이에 밝은 가로줄이 생기지 않는다', async t => {
      const {page,context,issues} = await mobile(browser,source,view);
      t.after(() => context.close());
      for (const scale of [1,1.4]) {
        if (scale!==1) await stressText(page,scale);
        for (const phase of [0,1]) {
          await page.locator('button[data-phase="'+phase+'"]').tap();
          const {x,y,width}=await page.locator('#phases').boundingBox();
          const image=await page.screenshot({clip:{
            x:Math.ceil(x)+4, y:Math.floor(y)-1, width:Math.floor(width)-8, height:4,
          }});
          const solid=await page.evaluate(async bytes=>{
            const img=new Image();
            img.src='data:image/png;base64,'+bytes;
            await img.decode();
            const canvas=document.createElement('canvas');
            canvas.width=img.width; canvas.height=img.height;
            const c=canvas.getContext('2d');
            c.drawImage(img,0,0);
            const pixels=c.getImageData(0,0,img.width,img.height).data;
            return pixels.every((v,i)=>v===pixels[i%4]);
          },image.toString('base64'));
          assert.ok(solid,'phase='+phase+' scale='+scale);
        }
      }
      assert.deepEqual(issues,[]);
    });

    // The same element, coordinates and item index can now refer to a different bag.
    for (const selector of [row,'#batch','#undo','#clear']) {
      await t.test(selector + ' · 가방 이동 전부터 누르고 있던 자리와 새 클릭', async t => {
        const {page,context,issues}=await mobile(browser,source,view);
        t.after(() => context.close());
        if (['#undo','#clear'].includes(selector)) {
          for (const q of ['#batch',kitchen,'#batch',tent]) await page.locator(q).tap();
        }
        const point = await hold(page,selector);
        await focusByTab(page,kitchen);
        await page.keyboard.press('Enter');
        const expected = await state(page);
        assert.equal(expected.bag,'1');
        assert.equal((await page.evaluate(inspectWeb,{selector,point})).controls[0].point,'hit');
        await page.mouse.up();
        assert.deepEqual(await state(page),expected);
        await page.mouse.click(...point);
        const active = await state(page);
        if (selector === '#clear') {
          assert.equal(active.dialog,true);
          await page.keyboard.press('Escape');
          assert.deepEqual(await state(page),expected);
        } else {
          const values = selector === row ? [0,1,0] : selector === '#batch' ? [0,15,0] : [15,0,0];
          assert.deepEqual(active.checks,[values,[0,0,0]]);
          assert.deepEqual(active.visible, ['가스버너','코펠','법랑 컵','나무 수저'].slice(0,
            selector === row ? 1 : selector === '#batch' ? 4 : 0));
          await page.reload();
          assert.deepEqual(await state(page), active);
        }
        assert.deepEqual(issues,[]);
      });
    }

    await t.test('가방을 옮기지 않고 초점만 옮겼을 때와 밖에서 놓았을 때', async t => {
      const {page,context,issues} = await mobile(browser,source,view);
      t.after(() => context.close());
      await hold(page,row,true);
      await focusByTab(page,kitchen);
      await page.mouse.up();
      assert.deepEqual((await state(page)).visible,['텐트 본체']);
      await hold(page,row,true);
      await page.mouse.move(2,10);
      await page.mouse.up();
      assert.deepEqual((await state(page)).visible,['텐트 본체']);
      await page.locator(row).tap();
      assert.deepEqual((await state(page)).visible,[]);
      assert.deepEqual(issues,[]);
    });

    await t.test('같은 항목에서 키 입력으로 이미 바뀐 체크를 다시 뒤집지 않는다', async t => {
      const {page,context,issues}=await mobile(browser,source,view);
      t.after(() => context.close());
      await hold(page,row,true);
      await focusByTab(page,row);
      await page.keyboard.press('Enter');
      assert.deepEqual((await state(page)).visible,['텐트 본체']);
      await page.mouse.up();
      assert.deepEqual((await state(page)).visible,['텐트 본체']);
      await page.keyboard.press('Space');
      assert.deepEqual((await state(page)).visible,[]);
      assert.deepEqual(issues,[]);
    });

    if (name === 'chromium') await t.test('강제 색상에서 선택과 초점이 따로 보인다', async t => {
      const {page,context,issues}=await mobile(browser,source,{...view, forcedColors:'active'});
      t.after(() => context.close());
      assert.ok(await page.evaluate(() => matchMedia('(forced-colors:active)').matches));
      const phase=page.locator('button[data-phase="0"]');
      const bag=page.locator(tent);
      const initial=await phase.screenshot();
      const packed=await bag.screenshot();
      await page.keyboard.press('Tab');
      assert.ok(await phase.evaluate(el => el === document.activeElement));
      assert.ok(!initial.equals(await phase.screenshot()));
      await page.keyboard.press('Tab');
      assert.ok(initial.equals(await phase.screenshot()));
      const outlines=await page.locator('#phases button').evaluateAll(
        nodes=>nodes.map(el=>getComputedStyle(el).outlineStyle));
      assert.notEqual(outlines[0],outlines[1]);
      await page.keyboard.press('Tab');
      assert.ok(await bag.evaluate(el=>el===document.activeElement));
      assert.ok(!packed.equals(await bag.screenshot()));
      assert.deepEqual(issues,[]);
    });

    await t.test('낮과 밤의 선택 전후에 그려진 초점선', async t => {
      const {page,context,issues} = await mobile(browser,source,view);
      t.after(() => context.close());
      for (const key of ['Tab','Tab','Enter','Shift+Tab','Enter']) {
        await page.keyboard.press(key);
        await checkIndicator(page);
      }
      assert.deepEqual(issues,[]);
    });
  });
}
