/** A short stroke followed by one tap. No automatic retries or in-page mouse clicks. */
import assert from 'node:assert/strict';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {touch} from '../touch.mjs';

const tail=[[142,401],[139,406],[137,412],[135,417],[132,422],[127,423]];
const small=[[130,419],[127,423]],large=[[142,403],[127,423]];
const scenarios=[
  ['end of V',tail,60,0],['longer hold',tail,110,0],['later tap',tail,60,640],
  ['5px',small,43,0],['25px',large,43,0],['25px longer hold',large,60,0],
];
const policies=['baseline','listen','touchmove','touchend','touchstart'];

async function trial(browser,policy,path,holdMs,gap) {
  const {context,page,issues}=await fileApp(browser,'tests/fixtures/gesture.html',{width:360,height:760});
  try {
    const trace=await page.evaluateHandle(policy=>{
      let prevented=0;
      const canvas=document.querySelector('canvas'), button=document.querySelector('button');
      let moves=0;
      const type=policy==='listen'?'touchmove':policy;
      if (policy!=='baseline') canvas.addEventListener(type,e=>{
        if (e.type==='touchmove') moves++;
        if (policy!=='listen' && e.cancelable) {
          e.preventDefault();
          if (e.defaultPrevented) prevented++;
        }
      },{passive:false});
      const events=[];
      for (const type of ['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','click']) {
        button.addEventListener(type,e=>events.push({type,time:e.timeStamp,trusted:e.isTrusted}),{passive:true});
      }
      return ()=>({events,moves,prevented,...window.seen()});
    },policy);
    const line=await touch(page,path,{stepMs:16,holdMs,settleMs:0});
    if (gap) await page.waitForTimeout(gap);
    await page.touchscreen.tap(325,398);
    await page.waitForTimeout(640);
    const {events,moves,prevented,clicks,count,active,path:drawn}=await trace.evaluate(read=>read());
    assert.ok(!active && count>0);
    assert.deepEqual(drawn,path);
    assert.ok(line.events.every(e=>e.trusted) && events.every(e=>e.trusted));
    assert.equal(events.filter(e=>e.type==='pointerup').length,1);
    assert.equal(events.filter(e=>e.type==='pointerdown').length,1);
    assert.equal(events.filter(e=>e.type==='click').length,clicks);
    assert.deepEqual(issues,[]);
    const last=line.events.findLast(e=>e.type==='pointermove'), up=line.events.find(e=>e.type==='pointerup');
    const down=events.find(e=>e.type==='pointerdown');
    const round=t=>Math.round(t*10)/10;
    return {holdMs,gap,held:round(up.time-last.time),after:round(down.time-up.time),moves,prevented,
      events:events.map(e=>e.type),clicks};
  } finally {await context.close()}
}

for (const [engine,api] of Object.entries(engines)) {
  const browser=await api.launch();
  try {
    for (const order of [policies,policies.slice().reverse()]) {
      for (const [name,path,hold,gap] of scenarios) for (const policy of order) {
        const result=await trial(browser,policy,path,hold,gap);
        console.log(JSON.stringify({engine,version:browser.version(),order:order[0],name,policy,...result}));
      }
    }
  } finally {await browser.close()}
}
