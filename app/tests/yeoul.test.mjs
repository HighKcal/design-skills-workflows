import assert from 'node:assert/strict';
import {test} from 'node:test';
import {engines, mobile, stressText, inspectLayout} from '../research/mobile.mjs';

const path='examples/yeoul/index.html';

async function settle(page) {
  await page.evaluate(async()=>{
    await document.fonts.ready;
    for(let i=0;i<4;i++) await new Promise(ok=>requestAnimationFrame(ok));
  });
}

async function lettering(page) {
  await settle(page);
  return page.evaluate(()=>{
    const van=document.querySelector('.van').getBoundingClientRect();
    const status=document.querySelector('.status').getBoundingClientRect();
    const clearance=[];
    if (van.width) {
      for(const el of document.querySelectorAll('h1,.summary b,.summary span')) {
        const range=document.createRange();
        range.selectNodeContents(el);
        for(const r of range.getClientRects()) {
          if(r.top<van.bottom && r.bottom>van.top) clearance.push(van.left-r.right);
        }
      }
    }
    return {van:van.width, gap:Math.min(...clearance),
      rule:status.y>=0 && status.bottom<innerHeight,
      visible:Array.from(document.querySelectorAll('.row'))
        .filter(row=>row.getBoundingClientRect().bottom<=innerHeight).length};
  });
}

for(const [name, engine] of Object.entries(engines)) {
  test(name+' · 여울라디오', async t=>{
    const browser=await engine.launch();
    t.after(()=>browser.close());

    await t.test('중간 배율의 제목과 건수 위로 중계차가 들어오지 않는다', async t=>{
      const {page,context,issues}=await mobile(browser,path);
      t.after(()=>context.close());
      for (const [width,height,scale] of [
        [320,600,1],[321,600,1.15],[361,844,1.25],[378,844,1.25],
        [390,844,1.2],[414,844,1.25],[320,600,2],[390,844,1],[812,430,1],
      ]) {
        await page.setViewportSize({width,height});
        await page.reload();
        if(scale!==1) await stressText(page,scale);
        const {van,gap,rule,visible}=await lettering(page);
        assert.ok(rule);
        if(scale===1) assert.equal(visible,({320:5,390:7,812:3})[width]);
        if(scale===2) assert.equal(van,0);
        else assert.ok(van>0 && gap>=7.9, JSON.stringify({width,scale,van,gap}));
        const {overflow,clipped,small,covered}=await inspectLayout(page);
        assert.deepEqual([overflow,clipped,small,covered],[0,[],[],[]]);
      }
      assert.deepEqual(issues,[]);
    });

    await t.test('빈 여백, 근처의 실제 행, 키보드 동작을 구분한다',async t=>{
      const {page,context,issues}=await mobile(browser,path);
      t.after(()=>context.close());
      await page.evaluate(()=>location.hash='time');
      await page.waitForSelector('html[data-spacing=time]');
      const row=page.locator('.row').nth(4);
      const {x,y,width}=await row.boundingBox();
      await page.touchscreen.tap(Math.round(x+width/2),Math.floor(y-2));
      await page.waitForTimeout(350);
      assert.equal(await page.locator('dialog').isVisible(),false);
      await row.focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('h2').innerText(),'두 바퀴 산책');
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>!document.querySelector('main').inert);
      await row.locator('.flag').tap();
      assert.equal(await page.locator('h2').innerText(),'두 바퀴 산책');
      assert.equal(await page.locator('.count').innerText(),'지정 0건');
      const before=await row.locator('.art').boundingBox();
      await page.locator('.action').tap();
      await page.waitForFunction(()=>!document.querySelector('main').inert);
      assert.equal(await page.locator('.count').innerText(),'지정 1건');
      assert.equal(await row.locator('.flag').innerText(),'지정');
      assert.deepEqual(await row.locator('.art').boundingBox(),before);
      await page.reload();
      assert.equal(await row.locator('.flag').innerText(),'지정');
      assert.equal(await page.locator('.flag:visible').count(),3);
      assert.deepEqual(issues,[]);
    });
  });
}
