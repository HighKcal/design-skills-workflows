/** Replay one reader's two scrolling attempts on a verified 0001 delivery. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, realpath} from 'node:fs/promises';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {engines} from '../mobile.mjs';
import {touch} from '../touch.mjs';
import {fileApp} from '../file-app.mjs';

const file = resolve('runs/0001/before/out/index.html');
assert.equal(await realpath(file),file);
assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'),
             '0646e29d88e782812f7f27f116c7f2a87312317f08489cbed3e43129c633ee03');
const movements = [
  [645,594,544,489,435,383,329,270,218,180].map(y=>[173,y]),
  [700,635,575,515,455,395,335,275,215].map(y=>[352,y]),
];
const view = page => page.evaluate(() => ({
  y:scrollY, limit:document.scrollingElement.scrollHeight-innerHeight,
  detail:Math.round(document.getElementById('detailsE').getBoundingClientRect().top)
}));

for (const [name, engine] of Object.entries(engines)) {
  const browser = await engine.launch();
  try {
    for (const path of movements) {
      const {page,context,issues} = await fileApp(browser,file,{width:360,height:760});
      try {
        const tap = async (x,y) => touch(page,[[x,y]]);
        await tap(229,544);
        const east = 'article[aria-labelledby="nameE"]';
        await page.locator(east+' [data-state="failed"]').waitFor();
        await tap(235,541);
        await page.locator(east+' [data-state="ready"]').waitFor();
        await tap(76,315);
        await tap(321,397);
        await page.locator('#detailsE').waitFor();
        await wait(350);
        assert.equal(await page.locator('[data-state="ready"]').count(),2);
        assert.equal(await page.locator('[aria-pressed="true"].heart').count(),1);
        const start = await view(page);
        assert.equal(start.y,0);
        assert.ok(start.limit>100);
        const trace = await touch(page,path,{onPoint:async i=>{
          if (i===path.length-1) await page.screenshot();
        }});
        await wait(650);
        const observed = await view(page);
        // Positive control for reachable content. Never count this as a touch.
        await page.evaluate(()=>window.scrollTo({top:200, behavior:'instant'}));
        await wait(180);
        const program = await view(page);
        const delivered = trace.events.filter(e=>e.trusted && e.type==='touchmove').length;
        assert.ok(delivered>0);
        assert.equal(program.y,200);
        assert.equal(start.detail-program.detail,200);
        assert.deepEqual(issues,[]);
        console.log(name,browser.version(),JSON.stringify({
          x:path[0][0], start, delivered, up:trace.events.find(e=>['pointerup','pointercancel'].includes(e.type))?.type,
          observed, program
        }));
      } finally {await context.close()}
    }
  } finally {await browser.close()}
}
