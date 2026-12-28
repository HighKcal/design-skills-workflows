/** Recheck input delivery and the next activation after an abrupt stop. No app ranking. */
import {setTimeout as pause} from 'node:timers/promises';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {touch} from '../touch.mjs';

const fixture = 'tests/fixtures/gesture.html';
const far = [[100,400],[200,250],[327,306],[100,290]];
const near = [[100,400],[110,404],[120,408],[128,411],[117,417],[105,422],[94,427]];

for (const [engine, api] of Object.entries(engines)) {
  const browser = await api.launch();
  console.log(engine, browser.version());
  try {
    for (const [width,height] of [[360,760],[430,850]]) {
      async function fresh(fn) {
        const {context, page, issues} = await fileApp(browser,fixture,{width,height});
        try {
          const result = await fn(page);
          if (issues.length) throw new Error(issues.join('\n'));
          console.log(width,JSON.stringify(result));
        } finally { await context.close() }
      }
      for (const path of [near,far]) {
        for (const holdMs of [25,55,110]) {
          await fresh(async page => {
            const drawing = await touch(page,path,{holdMs});
            const pointer = drawing.events.filter(e => e.type.startsWith('pointer'));
            const lastGap = Math.round(pointer.at(-1).time-pointer.at(-2).time);
            await pause(500);
            const tap = await touch(page,[[325,398]],{settleMs:400});
            const {clicks} = await page.evaluate(() => window.seen());
            return {end:path.at(-1),holdMs,lastGap,release:pointer.at(-1).type,
              tap:tap.events.filter(e=>['pointerdown','pointerup','click'].includes(e.type)).map(e=>e.type),clicks};
          });
        }
      }
      for (const path of [[[299,397]],[[60,380],[28,353],[65,339]]]) {
        await fresh(async page => {
          const t = await touch(page,path,{settleMs:400});
          const event = t.events.filter(e=>['pointerdown','pointermove','touchmove','click'].includes(e.type));
          const {clicks,path:drawn} = await page.evaluate(() => window.seen());
          return {path, drawn, clicks, event:event.map(e=>[e.type,e.x,e.y,e.target])};
        });
      }
      // Contrast with an in-page event: does a matching touchstart also create a pointer path?
      await fresh(async page => {
        const contacts = [{identifier:10,clientX:127,clientY:140}];
        await page.evaluate(() => {
          const pad = document.querySelector('canvas');
          pad.addEventListener('touchstart',event => { window.received = event.isTrusted },{once:true});
        });
        await page.locator('canvas').dispatchEvent('touchstart',
          {touches:contacts, changedTouches:contacts, targetTouches:contacts});
        return page.evaluate(() => ({trusted:window.received,drawn:window.seen().path}));
      });
    }
  } finally { await browser.close() }
}
