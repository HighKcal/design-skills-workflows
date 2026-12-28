import {setTimeout as wait} from 'node:timers/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {fixture,ready,peek} from './fixture.mjs';

// The unmodified page lacks a mobile viewport. research/touch.mjs intentionally only
// drives scale-one views. Keep native scale here, and verify each received contact.
export async function phone(browser,width,height) {
  const wk=browser.browserType().name()==='webkit';
  assert.equal(createRequire(import.meta.url)('playwright/package.json').version,'1.66.1');
  const {page,metrics,context,issues}=await fixture(browser,width,height,true);
  const [cx,cy]=metrics.center;
  const scale=metrics.viewport[2];
  const factor=wk?scale:1;
  let contact=0;
  const transfer=([x,y])=>[Math.round(x*factor),Math.round(y*factor)];
  const tap=async(x,y)=>page.touchscreen.tap(...transfer([x,y]));
  const cut=async()=>{
    const [x,y,w,h]=metrics.buttons['cut-button'];
    await tap(x+w/2,y+h/2);
  };
  const trace=async(fn)=>{
    await page.evaluate(()=>{window.events=[]});
    await fn();
    await wait(480);
    await ready(page);
    return {events:await page.evaluate(()=>window.events),state:await peek(page)};
  };
  const at=([dx,dy])=>[cx+dx,cy+dy];
  const drag=async(points,cancel=false)=>{
    const session=wk?page._connection?.toImpl?.(page)?.delegate?._pageProxySession:await context.newCDPSession(page);
    assert.equal(typeof session?.send,'function');
    const dispatch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    const id=++contact;
    let finger;
    try {
      for (const [i,p] of points.entries()) {
        const [x,y]=transfer(at(p));
        finger={x,y,id};
        await dispatch(i?'touchMove':'touchStart',[finger]);
        await wait(35);
      }
      await wait(90);
      await dispatch(cancel?'touchCancel':'touchEnd',wk?[finger]:[]);
      finger=null;
    } finally {
      if (finger) await dispatch('touchCancel',wk?[finger]:[]).catch(()=>{});
      if (!wk) await session.detach();
    }
  };
  const press=async p=>tap(...at(p));
  return {metrics,context,issues,page,at,drag,trace,cut,press};
}
