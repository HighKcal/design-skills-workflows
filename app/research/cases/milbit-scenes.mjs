/** Compare two histories in the offline sample. Only the last, labelled comparison changes data/CSS. */
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';
import {directory} from './paper-contact.mjs';

const [folder,engine='chromium',paint='default']=process.argv.slice(2);
assert.ok(['chromium','webkit'].includes(engine));
const output=await directory(folder);
assert.ok(paint==='default'||(paint==='whole'&&engine==='chromium'));
const browser=await engines[engine].launch(paint==='whole'?{args:['--disable-partial-raster']}:{});
const shop=i=>'[data-site="'+i+'"]';
const tab=key=>'[data-filter="'+key+'"]';
async function open(width,height,fn){
  const {context,page,issues}=await fileApp(browser,'examples/milbit/index.html',{width,height});
  async function tap(...selectors){
    for(const selector of selectors)await page.locator(selector).tap();
  }
  async function log(site,no){
    await tap(shop(site),tab('waiting'),'#tickets [data-key="'+site+'-'+no+'"]','#confirm');
    assert.match(await page.locator('#feedback').innerText(),new RegExp(no+'번'));
  }
  async function shot(name){
    // A tap may have returned while the browser still paints button:active.
    await page.waitForFunction(()=>!document.querySelector('button:active'));
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    });
    return page.screenshot({path:join(output,name+'.png')});
  }
  try{
    const result=await fn({page,tap,log,shot});
    assert.deepEqual(issues,[]);
    return result;
  }finally{await context.close()}
}

async function history(first){
  return open(360,760,async({page,tap,log,shot})=>{
    const frames=new Map();
    const save=async name=>frames.set(name,await shot((first?'forest':'station')+'-'+name));
    await log(first,12);
    await log(1-first,12);
    await log(1,15);
    await tap(shop(2),tab('booked'));
    await save('now');
    await tap('#records');
    await save('all');
    await page.keyboard.press('Escape');
    await page.locator('#history').waitFor({state:'hidden'});
    const queue=page.locator('#queue');
    for(const i of [0,1,2]){
      await tap(shop(i));
      for(const category of ['waiting','booked','told','picked']){
        const name=i+'-'+category;
        await tap(tab(category));
        await save(name);
        if(await queue.evaluate(q=>q.scrollHeight>q.clientHeight+1)){
          await queue.evaluate(q=>q.scrollTop=q.scrollHeight);
          await save(name+'-end');
        }
      }
    }
    return frames;
  });
}

async function compareCounts(){
  // A synthetic packaging update off the current reservation screen.
  for(const ready of [false,true]){
    await open(320,568,async({page,tap,log,shot})=>{
      for(const no of [12,15,16])await log(1,no);
      await tap(shop(0),tab('booked'));
      await page.evaluate(value=>{
        orders.find(o=>o.key==='1-17').packed=value;
        totals();
      },ready);
      const base=ready?'one':'none';
      numbers.push(await shot(base+'-both'));
      await page.addStyleTag({content:'.branch .available,.branch .word{display:none}'});
      single.push(await shot(base+'-total'));
      await tap(shop(1));
      assert.equal(await page.locator('#tickets article').count(),2);
      assert.equal(await page.locator('#tickets button').count(),Number(ready));
    });
  }
  assert.ok(single[0].equals(single[1]));
  assert.ok(!numbers[0].equals(numbers[1]));
}
const numbers=[],single=[];
try{
  const a=await history(0),b=await history(1);
  assert.deepEqual([...a.keys()],[...b.keys()]);
  const different=[...a.keys()].filter(key=>!a.get(key).equals(b.get(key)));
  console.log(JSON.stringify({engine,paint,pairs:a.size,different}));
  assert.ok(different.includes('all')&&different.includes('0-told')&&different.includes('1-told'));
  assert.ok(different.every(s=>/^(all|[01]-told(-end)?)$/.test(s)));
  await open(390,844,async({tap,shot})=>{
    await shot('start');
    await tap(shop(1),'#tickets [data-key="1-12"]');
    await shot('ask');
  });
  await open(844,390,async({tap,shot})=>{
    await tap(shop(1));
    await shot('wide');
  });
  await compareCounts();
  console.log(JSON.stringify({waiting:2,able:[0,1],totalOnly:'same',both:'different'}));
}finally{await browser.close()}
