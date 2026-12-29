/** Capture the working app. Two typography alternatives affect only these comparison pages. */
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {engines} from '../mobile.mjs';
import {touch} from '../touch.mjs';
import {center,draw,frame,openPaper,settled,state} from './snow.mjs';
import {directory} from './paper-contact.mjs';

async function compare(page,variant) {
  if(variant==='final')return;
  await page.addStyleTag({content:'main[data-view="quiet"] #seal{display:none}'});
  if(variant==='plain')return;
  await page.addStyleTag({content:`
    #poem svg:not(.column){display:none}
    #poem{height:min(90%,56dvh,500px);width:100%;min-height:0;flex:none}
    main[data-view="quiet"] .copy{align-self:stretch}
    main[data-view="quiet"] #poem{height:min(90%,68dvh,540px)}
    #poem .column{height:100%;width:100%;flex:none;display:block}
  `});
  await page.evaluate(()=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 119 358');
    svg.setAttribute('class','column');svg.setAttribute('aria-hidden','true');
    for(const [i,row] of document.querySelectorAll('#poem > span').entries()){
      const glyphs=row.nextElementSibling.children;
      let y=i?21:4,k=0;
      for(const char of row.textContent){
        if(char===' '){y+=11;continue}
        const letter=glyphs[k++].cloneNode(true);
        const shift='translate('+((i?6:72)+Math.sin(y)*.8)+' '+y+')';
        letter.setAttribute('transform',shift+'rotate('+(Math.sin(y*3)*2)+' 20 21)skewX(-3)');
        svg.append(letter);y+=42;
      }
    }
    svg.insertAdjacentHTML('beforeend','<g transform="translate(92 311)rotate(4)">'+
      '<path fill="#df7456" d="M-14-13Q-4-15 14-14L13 14Q0 13-14 15Z"/>'+
      '<g stroke="#ffdfad" stroke-width="1.6" fill="none" stroke-linecap="round">'+
      '<path d="M-11-11L11-12L11 11L-11 12Z M0-8V8M-7-4L7 4M-7 4L7-4M-3-6L0-4L3-6M-3 6L0 4L3 6"/></g></g>');
    document.getElementById('poem').append(svg);
  });
}

async function inspect(p,prefix,name,held=false) {
  if(!held)await p.waitForFunction(()=>!document.querySelector('button:active'));
  await settled(p);
  const before=await state(p);
  const file=prefix+'-'+name+'.png';
  const bytes=await p.screenshot({path:join(folder,file)});
  assert.deepEqual(await state(p),before,'Capture changed the sheet or controls');
  const shot=createHash('sha256').update(bytes).digest('hex');
  console.log(JSON.stringify({file,shot,...before}));
  return {...before,shot};
}
const tap=(p,id)=>p.locator('#'+id).tap();

async function history(browser,order) {
  const {page:p,close}=await openPaper(browser);
  try{
    const snap=(...args)=>inspect(p,order,...args);
    if(order==='AC')await snap('start');
    await draw(p,order[0]);
    const one=await state(p);
    await draw(p,order[1]);
    const two=await snap('free');
    await tap(p,'forward');await tap(p,'forward');
    const back=await snap('back');
    assert.equal(back.sheet,two.sheet);
    let preview;
    await touch(p,[await center(p,'back')],{stationary:true,onPoint:async()=>{
      preview=await snap('held',true);
    }});
    const after=await snap('restored');
    assert.equal(preview.sheet,two.sheet);
    assert.equal(preview.canvas,after.canvas);
    assert.equal(after.sheet,one.sheet);
    return {two,back,after};
  }finally{await close()}
}

async function keepsake(browser,width,height,variant) {
  const {page:p,close}=await openPaper(browser,width,height);
  try{
    const snap=name=>inspect(p,width+'-'+variant,name);
    await compare(p,variant);
    for(const key of 'ABR')await draw(p,key);
    const ready=await snap('cut');
    assert.equal(ready.past,3);
    await tap(p,'forward');
    const open=await snap('open');
    await tap(p,'keep');
    const quiet=await snap('quiet');
    assert.equal(quiet.view,'quiet');
    assert.equal(quiet.canvas,open.canvas);
    assert.equal(quiet.sheet,ready.sheet);
    assert.equal(await p.locator('#seal').isVisible(),width>height&&variant==='final');
    const lines=variant==='columns'?1:2;
    assert.equal(await p.locator('#poem svg:visible').count(),lines);
    await tap(p,'reveal');
    const again=await snap('again');
    assert.equal(again.shot,open.shot);
    return {ready,open,quiet};
  }finally{await close()}
}

// A longer, hand-plotted example. Units of 1/1000 radius, measured up from the folded tip.
const facets=[
  [[-284,863],[-228,766],[-140,697],[-133,775],[-99,762],[-66,662],[-20,714],[-75,852],[31,784],[150,940],[244,994]],
  [[260,939],[161,842],[38,704],[38,648],[124,723],[204,780],[249,828]],
  [[-217,708],[-131,646],[-63,598],[-6,660],[-6,548],[-123,562],[-178,516]],
  [[193,697],[130,636],[37,601],[45,531],[90,506],[167,526]],
  [[-154,536],[-107,475],[-25,505],[-7,436],[-45,368],[-119,331]],
  [[134,460],[86,436],[27,415],[30,308],[71,268],[118,228]],
  [[-115,335],[-7,279],[-48,203],[-83,171]],
  [[-55,113],[0,164],[59,104]]
];

async function winterStar(browser) {
  const {page:p,close}=await openPaper(browser,430,850);
  try{
    const {tip:[x,y],radius:r}=await frame(p);
    for(const [i,cut] of facets.entries()){
      const path=cut.map(([u,v])=>[Math.round(x+u*r/1000),Math.round(y-v*r/1000)]);
      await touch(p,path,{stepMs:51,holdMs:128,settleMs:40});
      assert.equal((await state(p)).past,i+1);
    }
    const last=await inspect(p,'star','cut');
    await tap(p,'forward');await tap(p,'keep');
    const portrait=await inspect(p,'star','quiet');
    assert.equal(portrait.sheet,last.sheet);
    await p.setViewportSize({width:844,height:390});
    const landscape=await inspect(p,'star','wide');
    assert.equal(landscape.sheet,portrait.sheet);
    await tap(p,'reveal');await tap(p,'forward');
    await p.setViewportSize({width:430,height:850});
    await tap(p,'back');await tap(p,'redo');
    await tap(p,'forward');await tap(p,'keep');
    const again=await inspect(p,'star','again');
    assert.equal(again.shot,portrait.shot);
  }finally{await close()}
}

const [out,engine='chromium',...extra]=process.argv.slice(2);
assert.ok(!extra.length&&Object.hasOwn(engines,engine));
const folder=await directory(out);
const browser=await engines[engine].launch();
try{
  await winterStar(browser);
  for(const order of ['AC','NE']){
    const a=await history(browser,order);
    const b=await history(browser,[...order].reverse().join(''));
    assert.equal(a.two.shot,b.two.shot);
    assert.notEqual(a.back.shot,b.back.shot);
    assert.notEqual(a.after.sheet,b.after.sheet);
  }
  for(const [width,height] of [[360,760],[430,850],[568,320],[844,390],[1024,768]]){
    const show=v=>keepsake(browser,width,height,v);
    const base=await show('final');
    if(width<height)continue;
    const plain=await show('plain');
    assert.equal(plain.open.shot,base.open.shot);
    assert.notEqual(plain.quiet.shot,base.quiet.shot);
    const vertical=await show('columns');
    for(const other of [plain,vertical]){
      assert.equal(other.ready.shot,base.ready.shot);
      assert.equal(other.quiet.canvas,base.quiet.canvas);
      assert.equal(other.quiet.sheet,base.quiet.sheet);
    }
  }
}finally{await browser.close()}
