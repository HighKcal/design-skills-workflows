/** Diagnose quota failure and retry on synthetic data in a disposable offline file context. */
import assert from 'node:assert/strict';
import { mkdir, realpath } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { fileApp } from '../file-app.mjs';
import { engines } from '../mobile.mjs';
import { controls, tap, choose, book, draft, enter, original, fixed } from './dictionary.mjs';

const [source,folder]=process.argv.slice(2);
const base=resolve(folder);
assert.ok(base.startsWith(resolve('.local')+sep));
await mkdir(base,{recursive:true});
assert.equal(await realpath(base),base);

for (const [name,engine] of Object.entries(engines)) {
  const browser=await engine.launch();
  try {
    const {context,page,issues}=await fileApp(browser,source,{width:320,height:568});
    const ui=controls(page);
    await choose(page,'07');
    await draft(page,original[0]);
    await enter(ui.sense,fixed.sense);
    await tap(ui.review);
    const saved=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
    const prior=await saved();
    const reset=await page.evaluateHandle(()=>{
      const original=Storage.prototype.setItem;
      let attempts=0;
      Storage.prototype.setItem=function() {
        ++attempts;
        throw new DOMException('Test: no storage','QuotaExceededError');
      };
      return ()=>{ Storage.prototype.setItem=original; return attempts; };
    });
    await tap(ui.publish);
    const attempts=await reset.evaluate(restore=>restore());
    await reset.dispose();
    assert.ok(attempts>0,'No intercepted write');
    assert.equal(await saved(),prior);
    assert.equal(await ui.entry.count(),0,'unexpected reader view');
    const error=page.locator('[role=alert]:visible').filter({hasText:/저장|싣지/});
    await error.waitFor();
    const bounds=await error.boundingBox();
    console.log(name,'attempts',attempts,'notice in viewport',bounds.y>=0 && bounds.y+bounds.height<=568,
      'focus',await page.evaluate(()=>document.activeElement?.id));
    await page.screenshot({path:join(base,name+'-failure.png'),animations:'disabled'});
    await tap(ui.publish);
    await ui.entry.first().waitFor();
    await book(page,[fixed,original[1]],[original[0].sense]);
    await page.reload();
    if (!(await ui.entry.count())) await tap(ui.toggle);
    await book(page,[fixed,original[1]],[original[0].sense]);
    assert.deepEqual(issues,[]);
    console.log(name,'retry and publication verified after reload');
    await context.close();
  } finally {
    await browser.close();
  }
}
