/** Check a local two-up comparison using simulated mobile input. Does not submit votes. */
import assert from 'node:assert/strict';
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { engines, inspectLayout, mobile } from './mobile.mjs';

export async function checkPreview(browser, source, width=320) {
  const { page, context, issues } = await mobile(browser, source, { width, height:568 });
  try {
    const button = name => page.getByRole('button', {name, exact:true});
    const decoded = async loc => loc.evaluate(async img => {
      await img.decode();
      return [img.naturalWidth,img.naturalHeight];
    });
    const sheet = page.locator('#page');
    const count = Number((await sheet.innerText()).split('/')[1]);
    assert.ok(Number.isInteger(count) && count > 0);
    assert.ok(await button('이전 페이지').isDisabled());
    const sizes = [];
    for (let i=1; i<=count; i++) {
      assert.equal(await sheet.innerText(),i+' / '+count);
      assert.equal(await page.locator('figure').count(),2);
      assert.equal(await page.locator('figure img').count(),2,'Both sides need a matching state');
      const pair = [];
      for (const letter of ['A','B']) {
        const full = page.locator('#large');
        const thumb = page.getByAltText(letter+' 시안 '+i+'쪽');
        const native = await decoded(thumb);
        assert.ok(native[0]>0 && native[1]>0);
        pair.push(native);
        await button(letter+' 확대').tap();
        assert.deepEqual(await decoded(full),native);
        await page.waitForFunction(() => document.querySelector('#large').style.width);
        const fit = await full.boundingBox();
        assert.ok(fit.width <= width+1 && fit.height <= 568+1);
        await button('확대').tap();
        assert.ok((await full.boundingBox()).width>fit.width);
        await button('화면에 맞추기').tap();
        assert.ok(Math.abs((await full.boundingBox()).width-fit.width)<1);
        await button('닫기').tap();
        await page.waitForFunction(() => !document.querySelector('#large').hasAttribute('src'));
      }
      sizes.push(pair);
      const layout = await inspectLayout(page);
      assert.equal(layout.overflow,0);
      if (i<count) await button('다음 페이지').tap();
    }
    assert.ok(await button('다음 페이지').isDisabled());
    if (count>1) {
      await page.keyboard.press('ArrowLeft');
      assert.equal(await sheet.innerText(), (count-1)+' / '+count);
    }
    for (const letter of ['B','A']) {
      await button(letter+'만').tap();
      assert.equal(await page.locator('figure').count(),1);
      assert.ok((await page.locator('figcaption').innerText()).startsWith(letter));
    }
    await button('나란히').tap();
    const copy = button('의견 복사');
    assert.ok(await copy.isDisabled());
    // Force the no-clipboard fallback. No real clipboard writes or feedback storage.
    await page.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:undefined}));
    await button('판단 유보').tap();
    await page.locator('#note').fill('연습용 문장');
    await copy.tap();
    const manual = page.locator('#manual');
    await manual.waitFor();
    const value = await manual.inputValue();
    assert.ok(value.includes('판단 유보') && value.includes('연습용 문장'));
    await page.reload();
    assert.ok(await copy.isDisabled());
    assert.equal(await page.locator('#note').inputValue(),'');
    assert.deepEqual(issues,[]);
    return sizes;
  } finally {
    await context.close();
  }
}

async function main() {
  const rounds = process.argv.slice(2);
  assert.ok(rounds.length && rounds.every(r => /^[0-9]+$/.test(r)), 'Supply one or more round numbers');
  for (const [name, engine] of Object.entries(engines)) {
    const browser = await engine.launch();
    try {
      for (const round of rounds) {
        const file = 'runs/'+round+'/compare.html';
        assert.equal(realpathSync(file),resolve(file));
        console.log(name,round,JSON.stringify(await checkPreview(browser,file)));
      }
    } finally {
      await browser.close();
    }
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
