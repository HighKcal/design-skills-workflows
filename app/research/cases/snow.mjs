/** Offline helpers for the finished paper example. Geometry is in the current CSS viewport. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileApp} from '../file-app.mjs';
import {touch} from '../touch.mjs';
import {stroke} from './strokes.mjs';

export const source='examples/snowcut/index.html';
const hash=s=>createHash('sha256').update(s).digest('hex');

export async function openPaper(browser,width=360,height=760,reducedMotion='reduce') {
  const {page,context,issues}=await fileApp(browser,source,{width,height});
  try {
    await page.emulateMedia({reducedMotion});
    await settled(page);
    return {page,async close(){await context.close();assert.deepEqual(issues,[])}};
  } catch (e) {await context.close();throw e}
}

export async function settled(page) {
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
  });
}

export async function center(page,id) {
  const r=await page.locator('#'+id).boundingBox();
  assert.ok(r?.width && r.height,'Missing '+id);
  return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)];
}

export async function frame(page) {
  const {x,y,width,height}=await page.locator('#workspace').boundingBox();
  const wide=await page.locator('main').evaluate(b=>getComputedStyle(b).display==='grid');
  const radius=Math.min(height*(wide ? .757 : .813),width*1.18);
  return {tip:[x+width/2,y+height*(wide ? .448 : .47)+radius*.5],radius,angle:-105,turn:1};
}

// The two pairs below touch the same part of the 360×760 top edge in opposite orders.
const rim={
  N:[[160,176],[168,191],[174,203],[180,191],[186,176]],
  E:[[179,178],[182,189],[185,193],[188,189],[192,178]],
  H:[[186,176],[189,185],[192,191],[195,185],[198,178]],
};

export async function draw(page,key,options) {
  const ref=await frame(page);
  const shapes={A:'V',C:'near',B:'rim',R:'V',D:'U'};
  let path;
  if (Object.hasOwn(rim,key)) {
    assert.deepEqual(page.viewportSize(),{width:360,height:760});
    path=rim[key];
  } else {
    assert.ok(Object.hasOwn(shapes,key));
    const edge=key==='R'?{...ref,angle:-75,turn:-1}:ref;
    path=stroke(edge,shapes[key],{pad:5,reverse:key!=='B',steps:16});
  }
  return touch(page,path,options);
}

/** Distinguish the current drawing, its visible overlay and the unchanged folded sheet. */
export async function state(page) {
  const s=await page.evaluate(()=>{
    const q=id=>document.getElementById(id);
    const area=q('workspace');
    const work=area.getBoundingClientRect();
    return {
      view:q('book').dataset.view, label:area.getAttribute('aria-label'),
      cue:q('where').textContent, notice:q('hint').textContent, marked:q('book').hasAttribute('data-mend'),
      canvas:q('paper').toDataURL(), layer:q('trace').toDataURL(), sheet:folded.toDataURL(),
      point:[work.x,work.y,work.width,work.height],
      past:register.length, futureCount:future.length,
      preview:document.querySelector('[data-preview]')?.id??null, disabled:[q('back').disabled,q('redo').disabled],
      gesture:!!gesture,focus:document.activeElement.id,
    };
  });
  for (const k of ['canvas','layer','sheet']) s[k]=hash(s[k]);
  return s;
}
