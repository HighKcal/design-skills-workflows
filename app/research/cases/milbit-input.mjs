/** Replay the same screen point and an intentional next press in a fresh file context. */
import assert from 'node:assert/strict';
import {engines} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';

const [name='chromium']=process.argv.slice(2);
assert.ok(['chromium','webkit'].includes(name));
const views=[[320,568],[360,760],[375,667],[390,844],[430,910],[844,390],[568,320],[768,1024]];
const extra=[[620,320],[320,384]];
const shop=i=>'[data-site="'+i+'"]';
const item=key=>'#tickets [data-key="'+key+'"]';
const browser=await engines[name].launch();
let checks=0,errors=0;
async function tap(p,...steps){
  for(const selector of steps)await p.locator(selector).tap();
}
async function center(p,selector){
  const target=p.locator(selector);
  await target.scrollIntoViewIfNeeded();
  const box=await target.boundingBox();
  const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
  const {width,height}=p.viewportSize();
  assert.ok(x>=0&&x<width&&y>=0&&y<height);
  return [x,y];
}
function state(p){
  return p.evaluate(()=>({
    site:document.querySelector('.branch[aria-pressed=true]').dataset.site,
    tab:document.querySelector('.filters [aria-pressed=true]').dataset.filter,
    offset:[scrollX,scrollY,...['aside','.branches','#queue'].map(s=>document.querySelector(s).scrollTop)],
    orders:orders.map(o=>[o.key,o.seq]),open:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),
  }));
}
async function test(width,height,px,kind,ticket){
  const {context,page:p,issues}=await fileApp(browser,'examples/milbit/index.html',{width,height});
  checks++;
  try{
    await p.evaluate(px=>{document.documentElement.style.fontSize=px+'px'},px);
    await p.evaluate(()=>document.fonts.ready.then(()=>true));
    if(kind==='ticket'){
      await tap(p,shop(1));
      const from=await center(p,item(ticket));
      const before=await state(p);
      await p.touchscreen.tap(...from);
      await p.touchscreen.tap(...from);
      const question=await state(p);
      assert.deepEqual(question.orders,before.orders);
      assert.deepEqual(question.open,['decision']);
      assert.equal(await p.locator('#review article').getAttribute('aria-label'),'서림숲점 '+ticket.slice(2)+'번');
      await tap(p,'#cancel');
      assert.deepEqual(await state(p),before);
      await tap(p,item(ticket),'#confirm');
      const expected=before.orders.map(([id,n])=>[id,id===ticket?7:n]);
      assert.deepEqual((await state(p)).orders,expected);
      console.log(JSON.stringify({name,width,height,px,kind,ticket,from}));
    }else{
      for(const key of ['0-12','1-12','1-15']){
        await tap(p,shop(key[0]),item(key),'#confirm');
      }
      if(width===320&&height===384&&px===32){
        await p.evaluate(()=>scrollTo(0,49));
        assert.equal(await p.evaluate(()=>scrollY),49);
      }
      const enter=await center(p,'#records'),before=await state(p);
      await p.touchscreen.tap(...enter);
      await p.touchscreen.tap(...enter);
      assert.deepEqual((await state(p)).open,['history']);
      const exit=await center(p,'#back');
      await p.touchscreen.tap(...exit);
      assert.deepEqual(await state(p),before);
      await p.touchscreen.tap(...exit);
      assert.deepEqual(await state(p),before);
      console.log(JSON.stringify({name,width,height,px,kind,enter,exit}));
    }
    assert.deepEqual(issues,[]);
  }catch(error){
    errors++;
    console.error({width,height,px,kind,ticket,error});
  }finally{await context.close()}
}
try{
  for(const [w,h] of views)for(const key of ['1-12','1-15','1-16'])await test(w,h,16,'ticket',key);
  for(const [w,h] of [...views,...extra])for(const px of [16,24,32])await test(w,h,px,'panel');
}finally{await browser.close()}
console.log(JSON.stringify({name,checks,errors}));
assert.equal(errors,0);
