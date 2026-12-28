import assert from 'node:assert/strict';
import {engines,fixture,action,peek,ready} from './fixture.mjs';
import {phone} from './phone.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<0.00001,a+' vs '+b);
function expect(s,mode,level,count,area,undo) {
  assert.deepEqual([s.mode,s.level,s.polygons.length,s.undo],[mode,level,count,undo]);
  near(s.area,area);
}
const mask=s=>s.px.map(p=>p[3]===0?'·':p[3]===255?'#':'?').join('');
const report=(label,s)=>console.log(label,JSON.stringify([s.mode,s.level,s.polygons.length,+s.area.toFixed(4),s.undo,mask(s)]));
async function painting(page) {
  return page.evaluate(async()=>{
    const a=cutfold.canvas, g=a.getContext('2d');
    async function digest(x,y,w,h) {
      const pixels=g.getImageData(x,y,w,h).data;
      const hash=await crypto.subtle.digest('SHA-256',pixels);
      return [...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('');
    }
    const sheet=await digest(Math.floor(a.width/2)-204,Math.floor(a.height/2)-204,408,408);
    const label=await digest(0,a.height-32,75,32);
    return {sheet,label};
  });
}

// This test sees only painted alpha, independently of the app's polygon graph.
// The grid remains translucent. Flood the clear area from a point outside the sheet.
async function openings(page) {
  return page.evaluate(()=>{
    const a=document.querySelector('canvas'), g=a.getContext('2d');
    const n=424, c=n/2, limit=n*n;
    const rgba=g.getImageData(Math.floor(a.width/2)-c,Math.floor(a.height/2)-c,n,n).data;
    const marked=new Uint8Array(limit);
    const stack=[];
    const visit=i=>{if(!marked[i] && rgba[4*i+3]<240){marked[i]=1;stack.push(i);}};
    const flood=start=>{
      visit(start);
      let count=0;
      while(stack.length) {
        const i=stack.pop();
        count++;
        if(i>=n) visit(i-n);
        if(i+n<limit) visit(i+n);
        if(i%n) visit(i-1);
        if((i+1)%n) visit(i+1);
      }
      return count;
    };
    const outside=flood(0);
    const sample=[-177,-27,27,177].map(x=>{
      const i=(c+7)*n+c+x;
      return marked[i]?'outside':rgba[i*4+3]<240?'inside':'paper';
    });
    const holes=[];
    for(let i=0;i<limit;i++) {
      if(!marked[i] && rgba[i*4+3]<240) {
        const size=flood(i);
        if(size>=25) holes.push(size);
      }
    }
    return {outside,holes,sample};
  });
}

async function mouseTrial(browser) {
  const {page,context,metrics,issues}=await fixture(browser);
  try {
    const [x,y]=metrics.center;
    assert.deepEqual([x,y],[450,410]);
    const move=(dx,dy,steps=1)=>page.mouse.move(x+dx,y+dy,{steps});
    const click=(dx,dy)=>page.mouse.click(x+dx,y+dy);
    const draw=async(a,b)=>{await move(0,a);await page.mouse.down();await move(0,b,6);};
    const snap=async()=>{await ready(page);return peek(page);};
    const cmd=async id=>{await action(page,id);return peek(page);};
    const original=await snap();
    assert.deepEqual((await openings(page)).holes,[]);
    expect(original,'fold',0,1,10000,false);
    const origin=(await painting(page)).sheet;
    const fold=async (a,b,checkLabel=false)=>{
      await draw(a,b);
      const underFinger=await painting(page);
      await page.mouse.up();
      if (b>400) return snap();
      const axis=await snap();
      expect(axis,'confirm fold',0,1,10000,false);
      const released=await painting(page);
      assert.notEqual(released.sheet,origin);
      if (checkLabel) {
        assert.equal(released.label,underFinger.label);
        const help=await cmd('help');
        assert.equal(help.mode,axis.mode);
        assert.equal(help.help,axis.help);
        const repainted=await painting(page);
        assert.notEqual(repainted.label,released.label);
        assert.equal(repainted.sheet,released.sheet);
      }
      await click(100,7);
      return snap();
    };
    for (const side of [1,-1]) {
      if (side===-1) await cmd('reset');
      const edge=side===1?'crease':'rim';
      const folded=await fold(-230,230,side===1);
      expect(folded,'fold',1,2,10000,true);
      assert.equal(mask(folded),'·####·');
      const foldedImage=(await painting(page)).sheet;
      await cmd('cut');
      await click(side*140,-90);
      await click(side*40,0);
      const preview=await snap();
      expect(preview,'cutting',1,2,10000,true);
      assert.deepEqual(preview.polygons,folded.polygons);
      assert.notEqual((await painting(page)).sheet,foldedImage);
      await click(side*140,90);
      const split=await snap();
      expect(split,'discard',1,4,10000,true);
      assert.equal(mask(split),'·####·');
      assert.deepEqual((await openings(page)).holes,[]);
      const splitImage=(await painting(page)).sheet;
      assert.notEqual(splitImage,foldedImage);
      await click(side*77,7);
      const removed=await snap();
      expect(removed,'discard',1,2,9595,true);
      assert.equal(mask(removed),side===1?'·###··':'··###·');
      assert.deepEqual((await openings(page)).holes,[]);
      const removedImage=(await painting(page)).sheet;
      for (const [k,s] of Object.entries({preview,split,removed})) report(edge+' '+k,s);
      if (side===1) {
        const cleared=await cmd('clear');
        assert.deepEqual(cleared,removed);
        assert.equal((await painting(page)).sheet,removedImage);
        const restored=await cmd('undo');
        expect(restored,'',1,4,10000,false);
        assert.deepEqual(restored.polygons,split.polygons);
        assert.equal((await painting(page)).sheet,splitImage);
        report('undo removal',restored);
        await cmd('discard');
        await click(77,7);
        assert.deepEqual((await snap()).polygons,removed.polygons);
      }
      const unfolded=await cmd('unfold');
      expect(unfolded,'',0,2,9595,true);
      assert.equal(mask(unfolded),side===1?'##··##':'·####·');
      report(edge+' unfolded',unfolded);
      const gaps=await openings(page);
      console.log(edge+' transparency',JSON.stringify(gaps));
      assert.ok(gaps.outside>15000);
      assert.equal(gaps.holes.length,side===1?1:0);
      if (side===1) assert.ok(gaps.holes[0]>=6000 && gaps.holes[0]<=6900);
      assert.deepEqual(gaps.sample,side===1?['paper','inside','inside','paper']:['outside','paper','paper','outside']);
      if (side===1) {
        const back=await cmd('undo');
        expect(back,'',1,2,9595,false);
        assert.deepEqual(back.polygons,removed.polygons);
        assert.equal((await painting(page)).sheet,removedImage);
        report('undo unfold',back);
        assert.deepEqual((await cmd('unfold')).polygons,unfolded.polygons);
      }
      const refold=await cmd('fold');
      expect(refold,'',0,1,10000,false);
      assert.deepEqual(refold.polygons,original.polygons);
      assert.equal((await painting(page)).sheet,origin);
      report('fold button after unfolding',refold);
    }
    await cmd('reset');
    expect(await fold(30,-30),'fold',0,1,10000,false);
    expect(await fold(-30,30),'fold',1,2,10000,true);
    await cmd('reset');
    expect(await fold(-30,405),'folding',0,1,10000,false);
    await cmd('reset'); await cmd('cut');
    await move(240,-90);await page.mouse.down();
    await move(140,0,6);await move(240,90,6);await page.mouse.up();
    const drag=await snap();
    expect(drag,'cutting',0,1,10000,false);
    assert.equal(drag.pcut.length,1);
    await click(240,90);
    const falseSplit=await snap();
    expect(falseSplit,'discard',0,1,10000,true);
    assert.equal((await painting(page)).sheet,origin);
    for (const end of [199,200,201,240]) {
      await cmd('reset'); await cmd('cut');
      await click(end,-90);await click(140,0);await click(end,90);
      const s=await snap();
      report('flat edge '+end,s);
      expect(s,end<200?'cutting':'discard',0,end>200?2:1,10000,end>=200);
      if (end<200) continue;
      if (end===200) assert.equal((await painting(page)).sheet,origin);
      await click(177,7);
      const removed=await snap();
      report('flat edge '+end+' removed',removed);
      const remaining=end===200?0:10000-20250/(end-140);
      expect(removed,'discard',0,end===200?0:1,remaining,true);
      if (end===200) assert.equal(mask(removed),'······');
      if (end===201) assert.equal(mask(removed),'#####·');
      if (end===240) {
        await cmd('cut');await click(255,-90);await click(255,90);
        const emptyCut=await snap();
        assert.deepEqual(emptyCut.polygons,removed.polygons);
        const undone=await cmd('undo');
        expect(undone,'',0,1,9797.5,false);
        assert.deepEqual(undone.polygons,removed.polygons);
        report('undo after blank cut',undone);
      } else {
        const undone=await cmd('undo');
        expect(undone,'',0,s.polygons.length,10000,false);
        assert.deepEqual(undone.polygons,s.polygons);
      }
    }
    await cmd('reset');await cmd('cut');
    await click(240,-90);await click(140,0);await page.mouse.dblclick(x+240,y+90);
    expect(await snap(),'',0,2,10000,true);
    assert.deepEqual(issues,[]);
    // Deliberate counterexample. An interior double-click raises one page error.
    await cmd('reset');await cmd('cut');
    await click(60,-90);await click(140,0);await page.mouse.dblclick(x+60,y+90);
    expect(await snap(),'cutting',0,1,10000,true);
    assert.equal(issues.length,1);
    assert.match(issues[0],/undefined.*y/);
    console.log('interior double click',issues[0]);
  } finally {await context.close();}
}

async function phoneTrial(browser,w,h) {
  const {context,metrics,at,trace,drag,press,cut,issues}=await phone(browser,w,h);
  try {
    const scale=metrics.viewport[2];
    near(scale,w/980);
    const verifyContact=(events,path,cancel=false)=>{
      assert.ok(events.every(e=>e[1]),'untrusted event');
      const touches=events.filter(e=>e[0].startsWith('touch'));
      assert.equal(touches.at(0)[0],'touchstart');
      assert.equal(touches.at(-1)[0],cancel?'touchcancel':'touchend');
      assert.ok(touches.every(e=>e[2]==='cutfold'));
      for(const p of path) {
        const [x,y]=at(p);
        assert.ok(touches.some(e=>Math.abs(e[3]-x)<2 && Math.abs(e[4]-y)<2),'touch outside intended path');
      }
    };
    const stroke=async(path,mode,cancel=false)=>{
      const {events,state}=await trace(()=>drag(path,cancel));
      verifyContact(events,path,cancel);
      expect(state,mode,0,1,10000,false);
      assert.equal(state.pcut.length,0);
      assert.equal(events.filter(e=>e[0]==='mousedown').length,0);
      const pointer=events.find(e=>['pointercancel','pointerup'].includes(e[0]));
      return [events.filter(e=>e[0]==='touchmove').length,pointer?.[0]];
    };
    const axis=await stroke([[0,-230],[0,-120],[0,-50],[0,0],[0,50],[0,120],[0,230]],'fold');
    const button=await trace(cut);
    assert.ok(button.events.some(e=>e[0]==='click' && e[1] && e[2]==='cut-button'));
    expect(button.state,'cut',0,1,10000,false);
    const v=[[240,-90],[190,-45],[140,0],[190,45],[240,90]];
    const line=await stroke(v,'cut');
    const cancel=await stroke(v.slice(0,3),'cut',true);
    const expectedPointer=browser.browserType().name()==='webkit'?'pointerup':'pointercancel';
    assert.deepEqual(axis,[6,expectedPointer]);
    assert.deepEqual(line,[4,expectedPointer]);
    let result;
    for (const [i,p] of [v[0],v[2],v[4],[177,7]].entries()) {
      const {events,state}=await trace(()=>press(p));
      verifyContact(events,[p]);
      assert.equal(events.filter(e=>e[0]==='mousedown' && e[2]==='cutfold').length,1);
      if (i===3) {
        assert.ok(state.area>9700 && state.area<9900);
        expect(state,'discard',0,1,state.area,true);
        assert.equal(mask(state),'#####·');
      } else {
        expect(state,i<2?'cutting':'discard',0,i<2?1:2,10000,i===2);
        assert.equal(mask(state),'######');
      }
      result=state;
    }
    assert.deepEqual(issues,[]);
    console.log(w+'x'+h,JSON.stringify({scale,axis,line,cancel,remaining:+result.area.toFixed(4)}));
  } finally {await context.close();}
}

for (const [name,engine] of Object.entries(engines)) {
  const browser=await engine.launch();
  try {
    console.log(name,browser.version());
    await mouseTrial(browser);
    for (const [w,h] of [[360,760],[430,850]]) await phoneTrial(browser,w,h);
  } finally {await browser.close();}
}
console.log('All observed transitions and negative controls reproduced.');
