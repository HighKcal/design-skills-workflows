/** Consequence of cancelling one contact in a disposable drawing fixture. */
import assert from 'node:assert/strict';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {touch} from '../touch.mjs';

const [mode='record',prior='detach',...extra]=process.argv.slice(2);
assert.ok(!extra.length && ['record','minimal','locator'].includes(mode) && ['detach','clear'].includes(prior));
const recordEvents=mode==='record';
const fixture='tests/fixtures/gesture.html';
const first=[[143,332],[140,324],[148,306],[152,299]];
const second=[[167,156],[174,180],[187,189],[203,160]];
const center=[[330,367]];

for(const [engine,api] of Object.entries(engines)) {
  const browser=await api.launch();
  try {
    for(const [width,height] of [[360,760],[430,850]]) {
      for(const handlers of [false,true]) for (const cancel of [false,true]) {
        const {page,context,issues}=await fileApp(browser,fixture,{width,height});
        try {
          await page.evaluate(({keep,recordEvents,prior})=>{
            const pad=document.querySelector('canvas');
            if(!keep) {
              // The script still holds a reference to the old canvas after replaceWith.
              if (prior==='clear') {
                for (const type of ['pointerdown','pointermove','pointerup','pointercancel']) pad['on'+type]=null;
              }
              const plain=pad.cloneNode(true);
              pad.replaceWith(plain);
            }
            window.seenEvents=[];
            if (!recordEvents) return;
            for(const type of ['pointerdown','pointerup','mousedown','mouseup','click']) {
              window.addEventListener(type,e=>{
                if(e.target.localName==='button') window.seenEvents.push([type,e.isTrusted]);
              },true);
            }
          },{keep:handlers,recordEvents,prior});
          // A prior locator read is itself an experimental condition.
          const total=()=>mode==='locator'?page.locator('button').evaluate(b=>Number(b.textContent)):
            page.evaluate(()=>Number(document.querySelector('button').textContent));
          async function tap() {
            const before=recordEvents?null:await total();
            const t=await touch(page,center,{settleMs:400,recordEvents});
            if (!recordEvents) return (await total())-before;
            for(const type of ['pointerdown','pointerup','touchstart','touchend']) {
              assert.ok(t.events.some(e=>e.type===type && e.target==='button' && e.trusted));
            }
            return t.events.filter(e=>e.type==='click').length;
          }
          const initial=await tap();
          assert.equal(initial,1);
          const stop=await touch(page,first,{cancel,recordEvents});
          if (recordEvents) assert.equal(stop.events.filter(e=>e.type===(cancel?'touchcancel':'touchend')).length,1);
          const next=await touch(page,second,{recordEvents});
          if (recordEvents) {
            const target=next.events.filter(e=>e.type==='pointermove');
            assert.deepEqual(target.map(e=>[e.x,e.y]),second.slice(1));
          }
          const drawn=await page.evaluate(()=>window.seen().path);
          assert.deepEqual(drawn,handlers?second:[]);
          const a=await tap(),b=await tap();
          const observed=await page.evaluate(()=>({count:Number(document.querySelector('button').innerText),events:window.seenEvents}));
          assert.equal(observed.count,initial+a+b);
          if (recordEvents) assert.ok(observed.events.every(e=>e[1]));
          const mice=recordEvents?observed.events.filter(e=>e[0]==='mouseup').length:null;
          // Only for diagnosis, never as a substitute for a touch result.
          await page.mouse.click(...center[0]);
          await page.waitForTimeout(400);
          const mouseOnly=(await page.evaluate(()=>Number(document.querySelector('button').innerText)))-observed.count;
          await page.reload();
          const reload=await tap();
          assert.deepEqual(issues,[]);
          const row={engine,version:browser.version(),width,handlers,cancel,initial,a,b,mice,mouseOnly,reload};
          if (!recordEvents) row.measurement=mode;
          if (prior==='clear') row.cleared=!handlers;
          console.log(JSON.stringify(row));
        } finally {
          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
}
