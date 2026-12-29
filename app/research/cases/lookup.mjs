/** Compare the next two ordinary taps after a stationary cancellation.
 * Measure geometry on a separate page. Opening a locator on the test page
 * may change the very result under observation.
 */
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {touch} from '../touch.mjs';

const fixtures={button:'tests/fixtures/next.html',app:'runs/0011/before/out/02/index.html'};
const size={width:360,height:760}, point=[252,712];
const expected={x:164.875,y:680.21875,width:174.25,height:63.453125};
const modes=['tap','tap-box','bare','object','rect','photo','box','count','missing',
             'condition','record-cancel','record-tap','box-after'];
const button=p=>p.locator('#next');
function box(rect,motion){
  // Only the delivery has a 2px, 90ms transform during :active.
  if(!motion)return assert.deepEqual(rect,expected);
  assert.equal(rect.x,expected.x);
  assert.equal(rect.width,expected.width);
  const dy=rect.y-expected.y,dh=rect.height-expected.height;
  assert.ok(dy>=0&&dy<=2,'unexpected movement '+dy);
  // During the transform the two fractional endpoints can round differently.
  assert.ok(Math.abs(dh)<=1/16384,'unexpected height change '+dh);
  motion.push({dy,dh});
}
const bounds=async (p,motion)=>box(await button(p).boundingBox(),motion);

async function reading(p,motion){
  const result=await p.evaluate(([x,y])=>{
    const row=document.getElementById('row');
    const b=document.elementFromPoint(x,y)?.closest('button');
    const {x:left,y:top,width,height}=b.getBoundingClientRect();
    return {id:b.id,value:row.innerText,rect:{x:left,y:top,width,height},scroll:[scrollX,scrollY]};
  },point);
  assert.equal(result.id,'next');
  assert.deepEqual(result.scroll,[0,0]);
  box(result.rect,motion);
  assert.match(result.value,/^(8|9|10)$/);
  return Number(result.value);
}

async function probe(p,mode){
  if(mode==='tap-box'||mode==='box')await bounds(p);
  if(mode==='object')button(p);
  if(mode==='count')assert.equal(await button(p).count(),1);
  if(mode==='missing')assert.equal(await p.locator('#nothingHere').count(),0);
  if(mode==='photo')await p.screenshot({scale:'css',caret:'initial'});
  if(mode==='condition')await (await p.waitForFunction(()=>true)).dispose();
  if(mode==='rect'){
    const result=await p.evaluate(()=>{
      const {x,y,width,height}=document.querySelector('#next').getBoundingClientRect();
      return {x,y,width,height};
    });
    assert.deepEqual(result,expected);
  }
}

async function contact(p,cancel,recordEvents){
  const {events,start,end}=await touch(p,[point],{stationary:cancel,cancel,recordEvents});
  assert.deepEqual(start,[0,0]);
  assert.deepEqual(end,start);
  if(!recordEvents){assert.equal(events,null);return null;}
  const types=events.filter(e=>e.trusted).map(e=>e.type);
  for(const kind of cancel?['pointercancel','touchcancel']:['pointerup','touchend']){
    assert.ok(types.includes(kind),kind);
  }
  return types;
}

export async function lookupTrial(browser,source,mode){
  assert.ok(Object.hasOwn(fixtures,source)&&[...modes,'calibrate'].includes(mode));
  const {context,page,issues}=await fileApp(browser,fixtures[source],size);
  try{
    if(mode==='calibrate'){
      await bounds(page);
      assert.equal(await reading(page),8);
      return;
    }
    await probe(page,mode);
    const cancel=!['tap','tap-box'].includes(mode);
    const down=cancel?await contact(page,true,mode==='record-cancel'):null;
    const motion=source==='app'?[]:undefined;
    if(mode==='box-after')await bounds(page,motion);
    const before=await reading(page,motion);
    assert.equal(before,8);
    const first=await contact(page,false,mode==='record-tap');
    const once=await reading(page,motion);
    await delay(350);
    const later=await reading(page);
    await contact(page,false,false);
    await delay(350);
    const twice=await reading(page);
    return {source,mode,cancel,before,once,later,twice,motion,down,first};
  }finally{
    await context.close();
    assert.deepEqual(issues,[]);
  }
}

async function main(){
  const [engine]=process.argv.slice(2);
  assert.ok(Object.hasOwn(engines,engine),'Use chromium or webkit');
  const browser=await engines[engine].launch();
  try{
    const initial=new Map();
    const pairs=[];
    for(const source of Object.keys(fixtures)){
      await lookupTrial(browser,source,'calibrate');
      for(const mode of modes)pairs.push([source,mode]);
    }
    const disagreements=[];
    for(const [pass,order] of [pairs,pairs.toReversed()].entries()){
      for(const [source,mode] of order){
        const run=await lookupTrial(browser,source,mode);
        console.log(JSON.stringify({engine,version:browser.version(),pass,...run}));
        const key=source+'/'+mode;
        const values=[run.once,run.later,run.twice].join('/');
        if(!pass)initial.set(key,values);
        else if(initial.get(key)!==values)disagreements.push([key,initial.get(key),values]);
      }
    }
    assert.deepEqual(disagreements,[],'outcomes changed on reversal');
  }finally{await browser.close();}
}

if(process.argv[1]===fileURLToPath(import.meta.url))await main();
