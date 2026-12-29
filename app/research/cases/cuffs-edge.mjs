/** Which action receives a contact near the seam next to the main action? */
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {engines} from '../mobile.mjs';
import {directory} from './paper-contact.mjs';
import {fileApp} from '../file-app.mjs';
import {source,openTrial,center,target} from './cuffs-play.mjs';
import {controls,displayed} from './cuffs-ui.mjs';

// Use screen coordinates even if the buttons trade places. Do not move
// a tap to the nearest control or wait for the application to accept it.
export function seam(a,b){
  for(const [x,y,w,h] of [['x','y','width','height'],['y','x','height','width']]){
    const [lo,hi]=a[x]<b[x]?[a,b]:[b,a];
    const start=lo[x]+lo[w],end=hi[x];
    const near=Math.max(lo[y],hi[y]),far=Math.min(lo[y]+lo[h],hi[y]+hi[h]);
    if(end<start||far<=near)continue;
    const cross=Math.round((near+far)/2);
    const unique=new Set([Math.floor(start)-1,Math.ceil(start),Math.round((start+end)/2),
      Math.ceil(end)-1,Math.ceil(end)+1]);
    const positions=Array.from(unique).sort((a,b)=>a-b).map(v=>x==='x'?[v,cross]:[cross,v]);
    return {axis:x,start,end,positions};
  }
  throw Error('Check diagonal, overlapping or concealed controls');
}

async function contact(p,points,record){
  const handle=record?await p.evaluateHandle(()=>{
    const events=[];
    const observe=e=>{
      const b=e.target.closest('button,[role=button],[role=tab]'),pt=e.changedTouches?.[0]??e;
      events.push({type:e.type,time:e.timeStamp,trusted:e.isTrusted,tag:e.target.localName,
        button:b?.id,text:b?.innerText,x:pt.clientX,y:pt.clientY});
    };
    const types=['touchstart','touchend','touchcancel','click'];
    for(const t of types)window.addEventListener(t,observe,{passive:true,capture:true});
    return ()=>{
      for(const t of types)window.removeEventListener(t,observe,true);
      return events;
    };
  }):null;
  try{
    for(const point of points)await p.touchscreen.tap(...point);
    await p.waitForTimeout(360);
    await ready(p);
    return handle?await handle.evaluate(get=>get()):null;
  }finally{await handle?.dispose();}
}

// A locator or waitForFunction can by itself affect the next tap in Chromium.
// Use separate documents, native DOM geometry and raw touch for the control.
async function simple(browser,file,width,selectors,points,record){
  const {context,page:p,issues}=await fileApp(browser,file,{width,height:width===360?760:840});
  try{
    await ready(p);
    const ui=await p.evaluate(controls);
    const boxes=await p.evaluate(list=>list.map(key=>{
      const {x,y,width,height}=document.querySelector(key).getBoundingClientRect();
      return {x,y,width,height};
    }),selectors);
    const {done,pressed}=await p.evaluate(displayed,ui);
    assert.deepEqual([done,pressed],[[7,15],['L']]);
    const over=await p.evaluate(target,points[0]);
    const events=await contact(p,points,record);
    const result=await p.evaluate(displayed,ui);
    const dialog=await p.evaluate(()=>document.querySelector('dialog[open]')?.id??null);
    const state={counts:result.done,hand:result.pressed,next:result.next,dialog};
    assert.deepEqual(issues,[]);
    return {boxes,over,events,state};
  }finally{await context.close();}
}

async function ready(p){
  await p.evaluate(async()=>{
    await document.fonts.ready;
    const start=performance.now();
    do{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      if(!document.querySelector('button:active')&&document.getAnimations()
        .every(a=>a.playState!=='running'&&!a.pending))return;
    }while(performance.now()-start<3000);
    throw Error('Check animation or active button');
  });
}

async function main([root,piece,env='all']){
  const file=source(piece);
  const settings=Object.keys(engines).flatMap(engine=>[360,412].map(width=>({engine,width})))
    .filter(({engine,width})=>env==='all'||env===engine+width);
  assert.ok(settings.length);
  const dest=await directory(root);
  for(const {engine,width} of settings){
    const browser=await engines[engine].launch();
    try{
      const trial=await openTrial({browser,file,width});
      const {p,ui,initial}=trial;
      try{
        const add=await center(p,ui.plus),undo=await center(p,ui.minus);
        const nearest=ui.kind==='tiers'?ui.edit:ui.minus;
        const boxes=async()=>Promise.all([ui.plus,nearest].map(s=>p.locator(s).boundingBox()));
        const original=await boxes(),boundary=seam(...original);
        const tests=[...boundary.positions.map(point=>[point]),[add,undo],[undo,add]];
        const samples=[];
        for(const points of tests){
          const sample={points};
          samples.push(sample);
          for(const record of [true,false]){
            const {boxes,over,events,state}=await simple(browser,file,width,[ui.plus,nearest],points,record);
            assert.deepEqual(boxes,original);
            if(record)Object.assign(sample,{over,events,state});
            else{
              assert.deepEqual(over,sample.over);
              sample.unobserved=state;
            }
          }
        }
        const report={initial,nearest,engine,version:browser.version(),width,original,boundary,samples};
        await writeFile(join(dest,engine+width+'.json'),JSON.stringify(report,null,1)+'\n',{flag:'wx'});
        console.log(JSON.stringify({engine,width,piece,gap:boundary.end-boundary.start,
          results:samples.map(v=>[v.over.id,v.events[0]?.button,v.state,v.unobserved])}));
        for(const sample of samples)assert.deepEqual(sample.state,sample.unobserved,
          'Observer changed state at '+JSON.stringify(sample.points));
      }finally{await trial.close();}
    }finally{await browser.close();}
  }
}
if(fileURLToPath(import.meta.url)===process.argv[1])await main(process.argv.slice(2));
