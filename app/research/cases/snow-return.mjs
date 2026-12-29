/** Fold at a fixed point, then repeat, change method or intentionally change the paper. */
import assert from 'node:assert/strict';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {touch} from '../touch.mjs';
import {stroke} from './strokes.mjs';
import {center,frame,settled,source} from './snow.mjs';

const [mode='example',...extra]=process.argv.slice(2);
assert.ok(!extra.length&&['example','original'].includes(mode));
const old=mode==='original';
const fold=old?'back':'forward';
const sample=old?'runs/0010/after/out/02/index.html':source;
const probes=[
  ['repeat',65],['repeat',290],['repeat',570],['enter',65],['held',410],
  ['shortcut',65],['edit',65],['another',65],
];
let failures=0;
async function run(p,info) {
  const edge=await frame(p);
  const cut=kind=>touch(p,stroke(edge,kind,{reverse:kind==='V'}),{
    stepMs:15,holdMs:65,settleMs:0,recordEvents:false,
  });
  const read=()=>p.evaluate(()=>({view:book.dataset.view,count:register.length,
    label:work.getAttribute('aria-label')}));
  const finish=async()=>{
    await p.waitForFunction(()=>!anim&&!document.querySelector('button:active'));
    await settled(p);
  };
  const events=await p.evaluateHandle(()=>{
    const log=[];
    for(const type of ['pointerdown','pointerup','keydown']) {
      addEventListener(type,e=>log.push({type,t:performance.now(),key:e.key,trusted:e.isTrusted}),
        {capture:true,passive:true});
    }
    return ()=>log.splice(0);
  });
  const collect=()=>events.evaluate(f=>f());
  const tap=at=>p.touchscreen.tap(...at);
  const open=await center(p,'forward');
  for(const [action,delay] of probes) {
    if(!(await read()).count)await cut('V');
    await finish();
    const ready=await read();
    assert.equal(ready.count,1);
    assert.match(ready.label,/1번/);
    assert.equal(ready.view,'cut');
    const undo=await center(p,'back');
    await tap(open);
    await finish();
    const retry=(await read()).view!=='open';
    if(retry){
      console.error(JSON.stringify({...info,action,delay,missed:'open'}));
      if(!old)failures++;
      await p.waitForTimeout(640);
      await tap(open);await finish();
    }
    assert.equal((await read()).view,'open');
    const at=await center(p,fold);
    if(action==='enter')await p.locator('#'+fold).focus();
    await collect();
    if(action==='held') {
      await p.mouse.move(...at);await p.mouse.down();await p.keyboard.press('Escape');
    }else if(action==='enter')await p.keyboard.press('Enter');
    else await tap(at);
    await p.waitForTimeout(delay);
    if(action==='held')await p.mouse.up();
    else if(action==='enter')await p.keyboard.press('Enter');
    else if(action==='shortcut')await p.keyboard.press('Control+z');
    else if(action==='edit')await cut('rim');
    else await tap(action==='another'?undo:at);

    const log=await collect();
    const marks=log.filter(e=>action==='held'?e.type==='pointerup'||e.key==='Escape'
      :action==='enter'?e.key==='Enter':e.type==='pointerup'||e.key==='z');
    assert.equal(marks.length,2);
    assert.ok(marks.every(e=>e.trusted));
    const gap=Math.round(marks[1].t-marks[0].t);
    await finish();
    const next=await read();
    const count=action==='edit'?2:['shortcut','another'].includes(action)?0:1;
    const view=action==='repeat'||action==='enter'?'open':'cut';
    const ok=next.count===count&&next.view===view;
    if(!old&&!ok)failures++;
    console.log(JSON.stringify({...info,action,delay,retry,gap,at,undo,next}));
    if(next.view!=='cut')await p.keyboard.press('Escape');
    if(next.count===2)await p.keyboard.press('Control+z');
    await finish();
  }
  await events.dispose();
}

for(const [engine,lib] of Object.entries(engines)){
  const b=await lib.launch();
  try{
    for(const [width,height] of [[360,760],[430,850]])for(const reducedMotion of ['reduce','no-preference']){
      const info={mode,engine,width,reducedMotion};
      const {context,page,issues}=await fileApp(b,sample,{width,height});
      try{
        await page.emulateMedia({reducedMotion});await settled(page);
        await run(page,info);
      }finally{await context.close();assert.deepEqual(issues,[])}
    }
  }finally{await b.close()}
}
assert.equal(failures,0,'Example action or view changed unexpectedly');
