import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engines, mobile, stressText, inspectLayout, inspectAxe } from '../research/mobile.mjs';

const doc = `<!DOCTYPE html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>검사 대조군</title>
<style>body{margin:0}button{font:16px/1.4 sans-serif;padding:12px}
span{display:block;width:9em}</style>
<main><span>확인할 항목</span>
<button onclick="localStorage.setItem('x','1');this.textContent='완료'">적용</button></main></html>`;

for (const [name, engine] of Object.entries(engines)) {
  test(name + ' · 실제 탭과 저장, 새 세션 분리, 결함 대조', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const { page, issues } = await mobile(browser, doc, { width: 320, height: 568 });
    assert.deepEqual(await inspectLayout(page), { width: 320, overflow: 0, clipped: [], small: [], covered: [] });
    await page.getByRole('button', { name: '적용' }).tap();
    assert.equal(await page.locator('button').textContent(), '완료');
    await page.reload();
    assert.equal(await page.evaluate(() => localStorage.getItem('x')), '1');
    const fresh = await mobile(browser, doc);
    assert.equal(await fresh.page.evaluate(() => localStorage.getItem('x')), null);
    assert.deepEqual(issues, []);
    assert.deepEqual((await inspectAxe(page)).violations, []);
    await page.addStyleTag({ content: `
      span{white-space:nowrap;width:94px;overflow:hidden}
      button{position:absolute;top:80px;left:0;width:18px;height:18px;padding:0}
      main:after{content:"";position:absolute;left:0;top:80px;width:90px;height:30px;background:white}
      main{width:380px}` });
    await page.locator('button').evaluate(el => el.textContent = '');
    await stressText(page);
    const report = await inspectLayout(page);
    assert.ok(report.overflow >= 60);
    assert.ok(report.clipped.includes('확인할 항목'));
    assert.deepEqual(report.small, ['BUTTON']);
    assert.deepEqual(report.covered, ['BUTTON']);
    assert.ok((await inspectAxe(page)).violations.some(v => v.id === 'button-name'));
    const broken = await mobile(browser, '<script>throw Error("앱 오류")</script><img src="/external">');
    assert.ok(broken.issues.includes('앱 오류'));
    assert.ok(broken.issues.includes('Unexpected resource https://app.test/external'));
  });
}
