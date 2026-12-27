/** Interaction sketch for 틈. A pair of handles and shared keys vs one stepper per field. */
import assert from 'node:assert/strict';
import { engines, mobile } from '../mobile.mjs';

const sketch = `<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{font-family:sans-serif;margin:24px}
button{min-width:44px;height:46px;touch-action:none;margin:0 10px}
#rail{position:relative;height:118px;margin-bottom:30px;background:#efefd9}
#rail button{position:absolute;margin:0;transform:translateX(-50%);width:58px}
#handle0{top:6px}#handle1{bottom:6px}
[aria-pressed=true]{background:#e95}
#rows{margin-top:30px}#rows div{margin:.8em 0}
</style>
<h3>도면 확인 끝 · 실측 시작</h3>
<div id="rail"><button id="handle0"></button><button id="handle1"></button></div>
<span id="pair"></span><button id="dec">−</button><button id="inc">+</button>
<div id="rows">
<div>도면 확인 끝<button id="dec0">−</button><span id="at0"></span><button id="inc0">+</button></div>
<div>실측 시작　<button id="dec1">−</button><span id="at1"></span><button id="inc1">+</button></div>
</div>`;

for (const [name, engine] of Object.entries(engines)) {
  const browser = await engine.launch();
  try {
    for (const width of [320,390,760]) {
      const { page, issues, context } = await mobile(browser,sketch,{width,height:640});
      await page.evaluate(() => {
        let picked, ends;
        const get = id => document.getElementById(id);
        function clock(n) {
          n += 13*60 + 50;
          return Math.floor(n/60) + ':' + String(n%60).padStart(2,'0');
        }
        function refresh() {
          for (const i of [0,1]) {
            const button = get('handle'+i);
            button.style.left = ends[i]*2.5 + '%';
            button.setAttribute('aria-pressed',picked===i);
            button.textContent = get('at'+i).textContent = clock(ends[i]);
          }
          get('pair').textContent = ['도면 확인 끝','실측 시작'][picked] + ' ' + clock(ends[picked]);
        }
        function set(i,n) {
          ends[i] = Math.max(1,Math.min(n,39));
          refresh();
        }
        for (const i of [0,1]) {
          const button = get('handle'+i);
          button.onpointerdown = e => {
            picked = i;
            refresh();
            const n = ends[i], x = e.clientX;
            button.setPointerCapture(e.pointerId);
            button.onpointermove = m => {
              if (m.buttons) set(i,n + Math.round((m.clientX-x)*40/get('rail').clientWidth));
            };
            button.onlostpointercapture = () => { button.onpointermove = null; };
          };
          get('dec'+i).onclick = () => set(i,ends[i]-1);
          get('inc'+i).onclick = () => set(i,ends[i]+1);
        }
        get('dec').onclick = () => set(picked,ends[picked]-1);
        get('inc').onclick = () => set(picked,ends[picked]+1);
        window.fresh = () => { picked=0; ends=[9,10]; refresh(); };
        window.readTimes = () => [...ends];
      });

      // Move the first endpoint ahead, the second ahead, then the first back.
      for (const list of [['inc','handle1','inc','handle0','dec'], ['inc0','inc1','dec0']]) {
        await page.evaluate(() => window.fresh());
        for (const id of list) await page.locator('#'+id).tap();
        assert.deepEqual(await page.evaluate(() => window.readTimes()), [9,11]);
      }
      const steps = [];
      for (const offset of [-4,0,4]) {
        await page.evaluate(() => window.fresh());
        const box = await page.locator('#handle0').boundingBox();
        const x = box.x+box.width/2, y = box.y+box.height/2;
        const rail = await page.locator('#rail').boundingBox();
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x+rail.width/40+offset,y);
        await page.mouse.up();
        const [end,start] = await page.evaluate(() => window.readTimes());
        assert.equal(start,10);
        steps.push(end-9);
      }
      assert.equal(steps[1],1);
      assert.deepEqual(issues,[]);
      console.log(name,width,'5 and 3 taps • minutes moved for −4, 0, +4px offsets',steps);
      await context.close();
    }
  } finally {
    await browser.close();
  }
}
