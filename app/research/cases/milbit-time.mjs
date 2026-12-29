/** Observe, without suppressing, the pressed state a browser can leave after a tap. */
import assert from 'node:assert/strict';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';

const [engine='chromium',probe,...rest]=process.argv.slice(2);
assert.ok(!rest.length && (probe===undefined || probe==='--inspect'));
const inspect=probe && (await import('../../draft/design-app-flows/scripts/inspect-web.mjs')).inspectWeb;
assert.ok(['chromium','webkit'].includes(engine));
const browser=await engines[engine].launch();
try{
  const {page,context,issues}=await fileApp(browser,'examples/milbit/index.html',{width:360,height:760});
  try{
    const state=()=>page.evaluate(()=>{
      const sel=document.querySelector('.filters button[aria-pressed=true]');
      return {
        time:Math.round(performance.now()),active:sel.matches(':active'),paint:getComputedStyle(sel).filter,
        tab:sel.dataset.filter,tickets:[...document.querySelectorAll('#tickets article')].map(n=>n.ariaLabel),
      };
    });
    // Optional extra samples can change the timing. Keep the original path intact.
    const sample=async()=>{
      const {controls}=await page.evaluate(inspect,'.filters button[aria-pressed=true]');
      assert.equal(controls.length,1);
      assert.equal(controls[0].opacityZero,false);
      return controls[0].cssActive;
    };
    for(let round=0;round<2;round++){
      for(const frames of [0,2,4,6,8,10]){
        const tab=(await state()).tab==='waiting'?'booked':'waiting';
        await page.locator('[data-filter="'+tab+'"]').tap();
        const initial=inspect && await sample();
        const start=await state();
        await page.evaluate(async n=>{
          for(let i=0;i<n;i++)await new Promise(done=>requestAnimationFrame(done));
        },frames);
        const ready=inspect && await sample();
        const before=await state(),a=await page.screenshot(),after=await state();
        await page.waitForTimeout(220);
        const settled=inspect && await sample();
        const later=await state(),b=await page.screenshot();
        for(const point of [start,before,after,later]){
          assert.equal(point.tab,tab);
          assert.deepEqual(point.tickets,start.tickets);
          assert.ok(point.tickets.every(Boolean));
        }
        console.log(JSON.stringify({engine,round,frames,start,before,after,later,equal:a.equals(b),
          ...(inspect && {cssActive:{initial,ready,settled}})}));
      }
    }
    assert.deepEqual(issues,[]);
  }finally{await context.close()}
}finally{await browser.close()}
