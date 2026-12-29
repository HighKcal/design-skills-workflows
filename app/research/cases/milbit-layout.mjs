/** A scripted placement survey, not touch input. */
import assert from 'node:assert/strict';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';

const file='examples/milbit/index.html';
const [engine='chromium']=process.argv.slice(2);
assert.ok(['chromium','webkit'].includes(engine));
const views=[[320,568],[360,760],[375,667],[390,844],[430,910],[844,390],[568,320],[768,1024],
  [320,320],[414,290],[480,270],[620,320],[675,320],[812,375],[1024,768],[1280,720]];
function measure(){
  const results=[];
  const get=s=>document.querySelector(s);
  const box=el=>{
    const {left,top,right,bottom}=el.getBoundingClientRect();
    return [left,top,right,bottom].map(Math.round);
  };
  function hit(el){
    const [x,y,w,h]=box(el);
    return el.contains(document.elementFromPoint((x+w)/2,(y+h)/2));
  }
  const overflows=()=>[...document.querySelectorAll('html,nav,aside,button,article,.actions,.paper,.pages,dialog,main,#queue')]
    .filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.className||e.tagName);
  const distance=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3]);
  const press=s=>get(s).click();
  function scan(root,kind){
    for(const el of document.querySelectorAll(root+' button[data-key]')){
      const id=el.dataset.key;
      for(const block of ['nearest','center','end']){
        el.scrollIntoView({block});
        const from=box(el);
        if(results.some(r=>r.kind===kind&&r.id===id&&r.from[1]===from[1]))continue;
        const seen=hit(el),before=overflows();
        el.click();
        if(!get('#decision').open)throw new Error('No question');
        const yes=get('#confirm'),no=get('#cancel'),body=get('.paper'),text=box(body);
        const record={kind,id,block,seen,from,yes:box(yes),no:box(no),
          visible:hit(yes)&&hit(no),bodyHeight:body.clientHeight,full:body.scrollHeight,
          firstLine:box(get('#question'))[1]-text[1],
          gap:Math.min(distance(from,box(yes)),distance(from,box(no))),
          overflow:[...new Set([...before,...overflows()])]};
        no.click();
        record.after=box(el);
        results.push(record);
      }
    }
  }
  press('[data-site="1"]');
  scan('#tickets','ready');
  for(const site of [0,1]){
    press('[data-site="'+site+'"]');
    press('#tickets [data-key="'+site+'-12"]');
    press('#confirm');
  }
  press('#tickets [data-key="1-15"]');
  press('#confirm');
  press('[data-filter="told"]');
  scan('#tickets','local');
  press('[data-site="2"]');
  press('[data-filter="booked"]');
  press('#records');
  scan('#recent','all');
  return results;
}
const browser=await engines[engine].launch();
let checked=0,failed=0,minGap=Infinity,scroll=0;
try{
  for(const [width,height] of views){
    const {context,page,issues}=await fileApp(browser,file,{width,height});
    try{
      for(const px of [16,20,24,28,32]){
        if(px!==16)await page.reload();
        await page.evaluate(px=>{document.documentElement.style.fontSize=px+'px'},px);
        await page.evaluate(()=>document.fonts.ready.then(()=>true));
        const results=await page.evaluate(measure);
        assert.equal(new Set(results.map(r=>r.kind+'/'+r.id)).size,11);
        for(const r of results){
          checked++;
          minGap=Math.min(minGap,r.gap);
          if(r.full>r.bodyHeight+1)scroll++;
          if(!r.seen||!r.visible||r.gap<18||r.firstLine<0||r.overflow.length||
              r.bodyHeight<=0||!r.after.every((v,i)=>v===r.from[i])){
            failed++;
            console.error(JSON.stringify({engine,width,height,px,...r}));
          }
        }
      }
      assert.deepEqual(issues,[]);
    }finally{await context.close()}
  }
}finally{await browser.close()}
console.log(JSON.stringify({engine,checked,minGap,scroll,failed}));
assert.equal(failed,0);
