/** Touch calibration, independent of any app submission or preference. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {touch} from '../touch.mjs';

const fixture='tests/fixtures/step-pair.html';
const version=createRequire(import.meta.url)('playwright/package.json').version;
const [name,scenario='basic',passes='2']=process.argv.slice(2);
assert.ok(Object.hasOwn(engines,name)&&['1','2'].includes(passes));
const browser=await engines[name].launch();

function design(){
  const cases=[];
  const add=(xs,{gap=10,observe='trace',input='tap',mode='click',reverse=false}={})=>{
    for(const x of xs)cases.push({x,y:373,gap,input,observe,mode,reverse});
  };
  const some=[127,176,180,184,233];
  const row=[127,175,176,178,179,180,181,182,184,233];
  if(scenario==='basic'){
    add(row);
    add(row,{observe:'none'});
    add(some,{input:'mouse'});
    add([112,161,176,180,184,199,248],{gap:40});
    add([176,180,184],{reverse:true});
    add(some,{mode:'pointerup+click'});
    add(some,{mode:'pointerup'});
  }else if(scenario==='listeners'){
    for(const observe of ['none','click','pointerdown','pointerup','touchstart','touchend',
                           'mousedown','mouseup','empty','touch'])add([180],{observe});
  }else if(scenario==='reach'){
    // The edges of the buttons face one another at 160 and 200.
    const xs=Array.from({length:20},(_,i)=>[160+i,199-i]).flat();
    for(const observe of ['none','touch'])add(xs,{gap:40,observe});
  }else if(scenario==='tools'){
    for(const observe of ['none','evaluate','frames','picture','condition','locator','click','pointerdown','touchstart','touch']){
      add([170,188],{gap:40,observe});
    }
  }else throw Error('Use basic, listeners, reach or tools');
  return cases;
}

async function measure(test){
  const {page,context,issues}=await fileApp(browser,fixture,{width:360,height:760});
  try{
    const geometry=await page.evaluate(async ({x,y,gap,mode,observe,reverse})=>{
      window.setup(gap,mode,reverse);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const rects=Array.from(document.querySelectorAll('button')).map(b=>{
        const {left,right,top,bottom}=b.getBoundingClientRect();
        return [b.id,left,right,top,bottom];
      });
      window.records=observe==='trace'?[]:null;
      const types=['pointerdown','touchstart','pointerup','touchend','pointercancel',
        'touchcancel','mousedown','mouseup','click'];
      const names=['trace','empty'].includes(observe)?types:
        ['none','touch','evaluate','condition','locator','picture','frames'].includes(observe)?[]:[observe];
      for(const type of names){
        const note=observe==='trace'?e=>{
          const p=e.changedTouches?.[0]??e;
          window.records.push([type,e.target.id,p.clientX,p.clientY,e.isTrusted,e.pointerType??null,
            document.elementFromPoint(p.clientX,p.clientY)?.id??null]);
        }:()=>{};
        window.addEventListener(type,note,{capture:true,passive:true});
      }
      return {rects,hit:document.elementFromPoint(x,y).id,initial:document.querySelector('output').value,
        viewport:[innerWidth,innerHeight,visualViewport.scale,devicePixelRatio]};
    },test);
    const {x,y}=test;
    assert.deepEqual(geometry.viewport,[360,760,1,1]);
    assert.equal(geometry.initial,'8');
    const [a,b]=geometry.rects.slice().sort((a,b)=>a[1]-b[1]);
    assert.equal(b[1]-a[2],test.gap);
    for(const [,l,r,t,b] of geometry.rects)assert.deepEqual([r-l,b-t],[96,56]);
    assert.equal(geometry.hit,x<a[2]?a[0]:x>=b[1]?b[0]:'row');
    let captured=null;
    if(test.observe==='evaluate'){
      assert.equal(await page.evaluate(()=>document.querySelector('#minus').getBoundingClientRect().width),96);
    }
    if(test.observe==='picture')await page.screenshot({scale:'css',caret:'initial'});
    if(test.observe==='frames')await page.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    if(test.observe==='condition')await page.waitForFunction(()=>!!document.querySelector('#minus'));
    if(test.observe==='locator')assert.equal((await page.locator('#minus').boundingBox()).width,96);
    if(test.input==='tap'){
      const res=await touch(page,[[x,y]],{recordEvents:test.observe==='touch',settleMs:450});
      assert.deepEqual(res.start,[0,0]);
      assert.deepEqual(res.end,[0,0]);
      captured=res.events?.map(e=>[e.type,e.target,e.x,e.y,e.trusted])??null;
    }else{
      await page.mouse.click(x,y);
      await page.waitForTimeout(450);
    }
    const state=await page.evaluate(()=>({events:window.records,actions:window.actions,
      final:Number(document.querySelector('output').innerText)}));
    assert.deepEqual(issues,[]);
    assert.ok(state.actions.every(a=>a[4]));
    assert.equal(state.final,state.actions.reduce((n,a)=>n+(a[1]==='plus'?1:-1),8));
    return {...geometry,...state,captured};
  }finally{await context.close();}
}

try{
  const cases=design(),initial=new Map();
  for(let pass=1;pass<=Number(passes);pass++){
    for(const test of pass===1?cases:cases.toReversed()){
      const result=await measure(test);
      console.log(JSON.stringify({name,engine:browser.version(),version,scenario,pass,...test,...result}));
      if(pass===1)initial.set(test,result);
      else assert.deepEqual(result,initial.get(test));
    }
  }
}finally{await browser.close();}
