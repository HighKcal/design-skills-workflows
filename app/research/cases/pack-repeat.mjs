/** Probe a repeat at the opening coordinates, then deliberate actions from the same state. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,realpath} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileApp} from '../file-app.mjs';
import {engines} from '../mobile.mjs';

const [source='examples/overnight/index.html', mode='check', series='matrix', ...extra]=process.argv.slice(2);
assert.ok(!extra.length && ['check','observe'].includes(mode));
assert.ok(['matrix','timing'].includes(series));
assert.match(source,/^(?:examples\/overnight\/index|\.local\/[\w-]+(?:\/[\w-]+)*)\.html$/);
assert.equal(await realpath(source),resolve(source));
const digest=createHash('sha256').update(await readFile(source)).digest('hex');
const sizes=[[320,568],[360,760],[375,667],[390,844],[430,932],[844,580],[844,390],[690,360]];
const row=i=>'[data-item="'+i+'"]';
const friday='button[data-phase="0"]', sunday='button[data-phase="1"]';

async function observe(page,index) {
  return page.evaluate(index=>{
    const get=s=>document.querySelector(s);
    const item=get('[data-item="'+index+'"]');
    const label=document.createRange();
    label.selectNodeContents(item.querySelector('.name'));
    const mark=(el)=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return [Math.round(x+width/2),Math.round(y+height/2)];
    };
    const controls={row:item,label,tick:item.querySelector('.tick'),yes:get('#yes'),cancel:get('#cancel')};
    const points=Object.fromEntries(Object.entries(controls).map(([key,el])=>[key,mark(el)]));
    const key='onecamp.kit.1';
    const copies=[localStorage.getItem(key),sessionStorage.getItem(key),history.state?.[key]];
    const saved=JSON.parse(copies.find(Boolean)??'null');
    const ui=Array.from(document.querySelectorAll('[data-item][aria-checked="true"]'),
                        n=>n.querySelector('.name').innerText);
    return {points,open:get('#confirm').open,ui,scroll:scrollY,
      copies,phase:saved?.phase,checked:saved?.checked,batch:saved?.batch};
  },index);
}

function verify(state,mask,prior) {
  const kits=[[mask,0,0],[mask,0,0]];
  const expected=prior??state.copies[0];
  assert.ok(expected);
  assert.ok(state.copies.some(copy=>copy===expected));
  if (!state.copies.every(copy=>copy===expected)) {
    // Preserve the failed read while checking the UI and remaining trials.
    console.error('storage mismatch',JSON.stringify(state));
    process.exitCode=1;
  }
  assert.equal(state.phase,0);
  assert.deepEqual(state.checked,kits);
  assert.deepEqual(state.batch,kits);
  assert.deepEqual(state.ui,['텐트 본체','텐트 폴대','텐트 말뚝','고무망치'].filter((_,i)=>mask&(1<<i)));
}

async function trial(browser,width,height,index,start,end,delay) {
  const {page,context,issues}=await fileApp(browser,source,{width,height});
  try {
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    for (const selector of ['#batch',sunday,'#batch',friday]) await page.locator(selector).tap();
    const trace=await page.evaluateHandle(()=>{
      const events=[];
      for (const type of ['pointerdown','pointerup','pointercancel','click']) {
        window.addEventListener(type,event=>{
          const b=event.target.closest('button');
          events.push({type,trusted:event.isTrusted,t:performance.now(),point:[event.clientX,event.clientY],
            target:b?.id||b?.dataset.item||event.target.id||event.target.localName});
        },{capture:true,passive:true});
      }
      return ()=>events;
    });
    const before=await observe(page,index);
    verify(before,15);
    assert.equal(before.open,false);
    const first=before.points[start];
    assert.ok(await page.locator(row(index)).evaluate((el,p)=>el.contains(document.elementFromPoint(...p)),first));
    await page.touchscreen.tap(...first);
    let second=first,under;
    if (series==='matrix') {
      const opened=await observe(page,index);
      verify(opened,15);
      assert.equal(opened.open,true);
      assert.equal(before.scroll,opened.scroll);
      second=end==='repeat'?first:opened.points[end];
      under=await page.evaluate(p=>{
        const el=document.elementFromPoint(...p);
        return el?.closest('button')?.id||el?.id||el?.localName;
      },second);
    }
    // The timing series puts no measurement or screenshot between taps.
    if (delay) await page.waitForTimeout(delay);
    await page.touchscreen.tap(...second);
    const after=await observe(page,index);
    const events=await trace.evaluate(fn=>fn());
    const clicks=events.filter(e=>e.type==='click');
    assert.ok(events.every(e=>e.trusted));
    assert.equal(clicks.length,2);
    assert.equal(clicks[0].target,String(index));
    assert.equal(before.scroll,after.scroll);
    const outcome=after.open?'open':after.checked[0][0]===15?'cancel':'yes';
    const expected=end==='repeat'?'open':end;
    const entry={engine:browser.browserType().name(),width,height,index,start,end,first,second,under,delay,
      ms:Math.round(clicks[1].t-clicks[0].t),events,outcome};
    if (mode==='check'||end!=='repeat') assert.equal(outcome,expected,JSON.stringify(entry));
    const mask=outcome==='yes'?15-(1<<index):15;
    verify(after,mask);
    await page.reload();
    const reopened=await observe(page,index);
    const encoded=after.copies.find(Boolean);
    entry.retained=reopened.copies.map(copy=>copy===encoded);
    console.log(JSON.stringify(entry));
    verify(reopened,mask,encoded);
    assert.equal(reopened.open,false);
    assert.deepEqual(issues,[]);
    return outcome;
  } finally {
    await context.close();
  }
}

for (const engine of Object.values(engines)) {
  const browser=await engine.launch();
  try {
    const results={};
    if (series==='timing') {
      for (const [width,height,index,point] of [[390,844,1,'tick'],[320,568,2,'row'],
                 [844,390,2,'label'],[844,390,3,'label']]) {
        for (const delay of [0,450]) {
          const outcome=await trial(browser,width,height,index,point,'repeat',delay);
          const key=delay+'→'+outcome;
          results[key]=(results[key]||0)+1;
        }
      }
    } else for (const [width,height] of sizes) {
      for (const index of [0,1,2,3]) {
        for (const [start,end] of [['tick','repeat'],['row','repeat'],['label','repeat'],['tick','yes'],['tick','cancel']]) {
          const outcome=await trial(browser,width,height,index,start,end,90);
          const key=end+'→'+outcome;
          results[key]=(results[key]||0)+1;
        }
      }
    }
    console.error(engine.name(),browser.version(),digest,results);
  } finally {await browser.close()}
}
