/** Probe the drawn title and visible, opaque labels. Log unmeasured cases separately. */
import assert from 'node:assert/strict';
import {engines} from '../mobile.mjs';
import {ink} from '../ink.mjs';
import {draw,openPaper,settled} from './snow.mjs';

const [mode,...extra]=process.argv.slice(2);
assert.ok(!extra.length && ['chromium','whole','webkit'].includes(mode));
const sizes=[
  [360,760],[430,850],[320,568,200],[390,844,150],
  [568,320],[568,320,200],[844,390],[1024,768],
];

async function targets(page) {
  return page.evaluate(()=>{
    const text=[
      'header b','header span:last-child','#hint','#back:enabled span','#redo:enabled span',
      '#forward span.editing','#forward span.viewing','#keep span','#where',
      '.footnote>.viewing>.onWide','.footnote>.viewing>span:last-child',
    ];
    const svg=['#heading svg','#poem svg:nth-of-type(1)','#poem svg:nth-of-type(2)'];
    const shown=list=>list.filter(sel=>{
      const node=document.querySelector(sel);
      return node?.getBoundingClientRect().width && getComputedStyle(node).visibility==='visible';
    }).join(',');
    const out={text:shown(text),svg:shown(svg)};
    // ink returns a combined query in document order, not the order of the two arrays.
    const names=[...text,...svg];
    out.keys=[...document.querySelectorAll(out.text+','+out.svg)].map(el=>names.find(name=>el.matches(name)));
    return out;
  });
}

async function run(browser,width,height,font=100) {
  const {page:p,close}=await openPaper(browser,width,height);
  try{
    await p.evaluate(n=>{document.documentElement.style.fontSize=n+'%'},font);
    await settled(p);
    for(const c of 'AC')await draw(p,c,{stepMs:5,holdMs:25,settleMs:0});
    const tap=id=>p.locator('#'+id).tap();
    for(const stage of ['cut','return','open','quiet']){
      if(stage==='return'){await tap('forward');await tap('forward')}
      if(stage==='open')await tap('forward');
      if(stage==='quiet')await tap('keep');
      await p.waitForFunction(()=>!document.querySelector('button:active') &&
        [...document.querySelectorAll('button')].every(el=>getComputedStyle(el).transform==='none'));
      await settled(p);
      const opts=await targets(p);
      const info={mode,width,height,font,stage};
      assert.ok(opts.keys.includes(stage==='cut'||stage==='return'?'#hint':'#poem svg:nth-of-type(2)'));
      assert.equal(await p.evaluate(()=>register.length),2);
      let result;
      try{
        result=await ink(p,opts);
      }catch(e){
        if(!/Label area changed/.test(e.message))throw e;
        console.log(JSON.stringify({...info,error:e.message.split('\n')[0]}));
        process.exitCode=1;
        continue;
      }
      assert.equal(result.length,opts.keys.length);
      const labels=result.map(({reference,solid,edge},i)=>{
        const floor=reference??3;
        const status=!solid?'unmeasured':solid.ratio<floor?'low':edge?.ratio<floor?'edge':'sampled';
        if(status!=='sampled')process.exitCode=1;
        return {key:opts.keys[i],floor,status,solid,edge};
      });
      console.log(JSON.stringify({...info,labels}));
    }
  }finally{await close()}
}

const browser=mode==='whole'
  ? await engines.chromium.launch({args:['--disable-partial-raster']})
  : await engines[mode].launch();
try{
  for(const size of sizes)await run(browser,...size);
}finally{await browser.close()}
