/** Compare the requested point, the button result, and the effect of recording a prior contact. */
import assert from 'node:assert/strict';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {touch} from '../touch.mjs';

const center=[168,360], edge=[215,360], out=[216,360];
const point=[center];
const trials=[
  ['tap',point,{}],
  ...[0,110,750,1600].map(holdMs=>['hold '+holdMs,point,{stationary:true,holdMs}]),
  ...[1,15,16,24].map(dx=>['move '+dx,[center,[168+dx,360]],{}]),
  ['edge',[edge],{stationary:true}],['outside',[edge,out],{}],['return',[edge,out,edge],{}],
];
const probes=['none','click','pointerdown','touchstart','record','locator','innerText'];
const count=page=>page.evaluate(()=>Number(document.querySelector('button').textContent));

async function inspect(browser,path,options) {
  const {context,page,issues}=await fileApp(browser,'tests/fixtures/press.html',{width:360,height:760});
  try {
    const inside=await page.evaluate(points=>points.map(([x,y])=>
      document.elementFromPoint(x,y)?.localName==='button'),path);
    const t=await touch(page,path,{...options,settleMs:500});
    assert.ok(t.events.every(e=>e.trusted));
    const by=type=>t.events.filter(e=>e.type===type);
    const down=by('pointerdown'),up=by('pointerup'),click=by('click');
    assert.equal(down.length,1);
    assert.equal(up.length,1);
    assert.equal(click.length,await count(page));
    assert.deepEqual(issues,[]);
    return {path,inside,held:Math.round(10*(up[0].time-down[0].time))/10,
      moves:by('touchmove').length,up:[up[0].x,up[0].y,up[0].target],
      clicks:click.map(e=>[e.x,e.y,e.target])};
  } finally {await context.close()}
}

async function thenTap(browser,kind,cancel) {
  const {context,page,issues}=await fileApp(browser,'tests/fixtures/press.html',{width:360,height:760});
  try {
    if (kind==='locator') assert.equal(await page.locator('button').evaluate(b=>Number(b.textContent)),0);
    if (kind==='innerText') assert.equal(await page.locator('button').innerText(),'0');
    const remove=await page.evaluateHandle(kind=>{
      if (!['pointerdown','touchstart','click'].includes(kind)) return ()=>{};
      const empty=()=>{};
      window.addEventListener(kind,empty,{capture:true,passive:true});
      return ()=>window.removeEventListener(kind,empty,true);
    },kind);
    const first=await touch(page,point,{stationary:true,recordEvents:kind==='record',cancel,settleMs:300});
    await remove.evaluate(f=>f());
    if (kind==='record') {
      assert.ok(first.events.some(e=>e.trusted && e.type===(cancel?'pointercancel':'pointerup')));
    } else assert.equal(first.events,null);
    const before=await count(page);
    if (cancel) assert.equal(before,0);
    await touch(page,point,{recordEvents:false,settleMs:500});
    const after=await count(page);
    assert.deepEqual(issues,[]);
    return {kind,cancel,before,increase:after-before};
  } finally {await context.close()}
}

for (const [engine,api] of Object.entries(engines)) {
  const browser=await api.launch();
  try {
    for (const reverse of [false,true]) {
      const report=row=>console.log(JSON.stringify({engine,version:browser.version(),reverse,...row}));
      for (const [name,path,options] of reverse?trials.slice().reverse():trials) {
        report({name,...await inspect(browser,path,options)});
      }
      for (const cancel of [false,true]) for (const kind of reverse?probes.slice().reverse():probes) {
        report({name:'next',...await thenTap(browser,kind,cancel)});
      }
    }
  } finally {await browser.close()}
}
