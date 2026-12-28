/** Replay on the submitted HTML, keeping the actual coordinates and contacted frames. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { engines } from '../mobile.mjs';
import { fileApp } from '../file-app.mjs';
import { touch } from '../touch.mjs';
import { stroke } from './strokes.mjs';

async function inspect(page) {
  return page.evaluate(() => {
    const root=document.documentElement;
    const bounds=({x,y,width,height})=>[x,y,width,height].map(z=>Math.round(100*z)/100);
    const elements=[];
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    for(let t=walker.nextNode();t;t=walker.nextNode()){
      if(!t.data.trim() || ['SCRIPT','STYLE'].includes(t.parentNode.tagName)) continue;
      const r=document.createRange();
      r.selectNodeContents(t);
      const boxes=Array.from(r.getClientRects(),bounds).filter(b=>b[2] && b[3]);
      if(boxes.length) elements.push({text:t.data.trim(),boxes});
    }
    const ui=[...document.querySelectorAll('button,a,input,canvas,svg,[role=button]')].map(el=>{
      const r=el.getBoundingClientRect();
      const at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return {tag:el.localName,id:el.id,name:el.getAttribute('aria-label')||el.innerText,
        disabled:el.disabled,box:bounds(r),center:!!at && el.contains(at)};
    }).filter(b=>b.box[2] && b.box[3]);
    return {text:document.body.innerText, size:[root.scrollWidth,root.scrollHeight],
      scroll:[scrollX,scrollY], scale:visualViewport.scale,ui,elements};
  });
}

export async function directory(folder) {
  assert.match(folder,/^\.local\/[\w-]+(?:\/[\w-]+)*$/);
  const absolute=resolve(folder);
  assert.equal(await realpath(resolve(folder,'..')),resolve(folder,'..'));
  await mkdir(absolute);
  return absolute;
}

async function center(page,target) {
  if (Array.isArray(target)) return target;
  const box=await page.locator(target).boundingBox();
  assert.ok(box && box.width && box.height,'Missing target '+target);
  return [Math.round(box.x+box.width/2),Math.round(box.y+box.height/2)];
}

/** One fresh file context for a single history. Names refer to the scene after each action. */
export async function record({browser,source,folder,width,wait=1200,execute}) {
  const height=new Map([[360,760],[430,850]]).get(width);
  assert.ok(height);
  const output=await directory(folder);
  const {page,context,issues}=await fileApp(browser,source,{width,height});
  const actions=[];
  const seen=new Set();
  const files={flag:'wx'};
  const json=(name,value)=>writeFile(join(output,name+'.json'),JSON.stringify(value,null,1)+'\n',files);
  const shot=async (name,delay=0)=>{
    assert.match(name,/^[A-Za-z0-9_-]+$/);
    assert.ok(!seen.has(name) && name!=='record');
    seen.add(name);
    if(delay) await page.waitForTimeout(delay);
    await writeFile(join(output,name+'.png'),await page.screenshot({scale:'css'}),files);
    const view=await inspect(page);
    await json(name,view);
    return view;
  };
  async function act(name,path,ms,opts={}) {
    const {cancel=false,pause=0,...description}=opts;
    const info={name,cancel,pause,...description};
    const drag=path.length>1;
    info.request=path;
    await shot(name+'-before');
    actions.push(info);
    const onPoint=drag ? async index=>{
      if(index===Math.floor((path.length-1)/2)) {
        await shot(name+'-mid');
        if(pause) await shot(name+'-pause',pause);
      }
      if(index===path.length-1) await shot(name+'-held');
    }:undefined;
    info.observed=await touch(page,path,{cancel,onPoint,settleMs:drag?0:90});
    await shot(name+'-released');
    return shot(name,ms);
  }
  try {
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    const initial=await shot('entry',wait);
    const tap=async(name,target,ms=700)=>act(name,[await center(page,target)],ms,{target});
    const pen=(name,frame,kind,{pad=0,reverse=false,ms=700,pause=0,cancel=false}={})=>{
      const points=stroke(frame,kind,{pad,reverse});
      const path=cancel ? points.slice(0,Math.floor(points.length/2)+1) : points;
      return act(name,path,ms,{frame,kind,pad,reverse,cancel,pause});
    };
    await execute({page,width,height,initial,shot,tap,pen,act});
  } finally {
    try {
      await json('record',{sha256:createHash('sha256').update(await readFile(source)).digest('hex'),
        engine:browser.browserType().name(),version:browser.version(),width,height,wait,actions,issues});
    } finally {
      await context.close();
    }
  }
  assert.deepEqual(issues,[]);
  return actions;
}

export async function each(options) {
  const {source,root,execute,names=['chromium','webkit'],widths=[360,430],wait}=options;
  await directory(root);
  for(const name of names) {
    const browser=await engines[name].launch();
    try {
      for(const width of widths) {
        const folder=root+'/'+name+width;
        const a=await record({browser,source,width,folder,execute,wait});
        console.log(folder,a.length);
      }
    } finally {
      await browser.close();
    }
  }
}
