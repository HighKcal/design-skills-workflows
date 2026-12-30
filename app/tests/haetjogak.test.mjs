/** Application and cancel both need a second, independent edit. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { engines, stressText } from '../research/mobile.mjs';
import { fileApp } from '../research/file-app.mjs';
import { app, start, tap, pane, drop, toggle, ornament, verify, receipt } from '../research/cases/ornaments.mjs';

const histories = [
  {before:start, labels:['그대로','제외','물방울만','둘 다']},
  {before:[[0,0],[1,0],[2,0],[0,1]], labels:['그대로','제외','색유리만','물방울만']},
];
const after = [[0,0],[1,0],[0,0],[0,0]];
const all = [0,1,2,3];

async function readOrder(page, expected) {
  for (const i of all) {
    await tap(page, ornament(i));
    assert.equal(await verify(page, expected), i);
  }
}

async function tapPoint(page, [x,y], count=1) {
  for (let i=0; i<count; i++) await page.touchscreen.tap(x,y);
}

async function pairedOrders(page) {
  for (const [history,{before,labels}] of histories.entries()) {
    for (const apply of [false,true]) {
      await page.reload();
      await verify(page,start);
      if (history) {
        await tap(page,ornament(2),pane(2),drop(0),'#commit',
          ornament(3),pane(0),'#commit',ornament(0));
      }
      await verify(page,before);
      await tap(page,'#group',pane(0),drop(0),toggle(1));
      const ids=[0,2,3], values=[0,0];
      const edit=()=>verify(page,before,ids,values);
      assert.equal(await edit(),0);
      assert.deepEqual(await page.locator('.toggle small').allTextContents(),labels);
      assert.equal(await page.locator('#commit span').innerText(),'2점 변경');
      assert.equal(await page.locator('#commit small').innerText(),'서쪽·북쪽에 적용');
      await tap(page,ornament(2),'#old');
      for (const i of [2,3,1,0]) {
        if (i!==2) await tap(page,ornament(i));
        await verify(page,before,ids,values,{index:i,before:true});
        await tap(page,'#after');
        await verify(page,before,ids,values,{index:i,before:false});
        await tap(page,'#old');
      }
      await tap(page,'#show');
      assert.equal(await edit(),0);
      await tap(page,apply ? '#commit' : '#cancel');
      assert.equal(await page.locator('#idle').innerText(), apply ?
        '서쪽·북쪽 2점을 바꿨어요.' : '변경을 취소했어요. 주문은 그대로예요.');
      const result=apply ? after : before;
      await verify(page,result);
      if (apply) await receipt(page,before,after);
      else assert.equal(await page.locator('#details').innerText(),'');
      // South was excluded and both its material and its neighbours matter.
      await tap(page,ornament(1),drop(1));
      await verify(page,result,[1],[null,1]);
      await tap(page,'#commit');
      const last=[result[0],[1,1],result[2],result[3]];
      await receipt(page,result,last);
      await readOrder(page,last);
      assert.deepEqual(await page.locator('#details > *:visible').allTextContents(),['물방울','남쪽','맑음']);
    }
  }
}

async function edgeTouches(page, width) {
  const small = width===360;
  const gap = small ? [[99,694],[100,694]] : [[113,774],[114,774]];
  const seam = small ? [180,474] : [206,550];
  const glass = small ? [[119,432],[317,394]] : [[136,486],[363,464]];
  for (const xy of gap) {
    await page.reload();
    await tap(page,'#group',pane(0),drop(0),'#show','#old','#show');
    const zone=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName,xy);
    assert.equal(zone,'FOOTER');
    await tapPoint(page,xy);
    await verify(page,start,all,[0,0]);
  }
  for (const apply of [false,true]) {
    await page.reload();
    await tap(page,pane(2));
    assert.equal(await page.evaluate(([x,y])=>
      !!document.elementFromPoint(x,y)?.closest('button'),seam),false);
    await tapPoint(page,seam);
    await verify(page,start,[0],[2,null]);
    const {x,y,width:w,height:h}=await page.locator(apply?'#commit':'#cancel').boundingBox();
    await tapPoint(page,[x+w/2,y+h/2],2);
    await verify(page,apply?[[2,0],...start.slice(1)]:start);
  }
  for (const xy of glass) {
    await page.reload();
    await tap(page,pane(2),'#show');
    await tapPoint(page,xy,2);
    await verify(page,start,[0],[2,null],{before:false,index:0});
    await tap(page,'#show');
    await verify(page,start,[0],[2,null]);
    await tap(page,'#cancel');
    await verify(page,start);
  }
}

// One extra tap on the preview followed by the intended tap on South used
// to commit the West draft. Choose the last point in the actual new view.
async function openTwice(page, width) {
  const button=page.locator('#show');
  await tap(page,ornament(2),pane(1));
  await page.evaluate(()=>window.scrollTo(0,0));
  const r=await button.boundingBox();
  const center=[r.x+r.width/2,r.y+r.height/2];
  await tapPoint(page,center);
  await verify(page,start,[2],[1,null],{index:2,before:false});
  const s=await button.boundingBox();
  assert.ok(r.x+r.width<=s.x || s.x+s.width<=r.x ||
    r.y+r.height<=s.y || s.y+s.height<=r.y,'Open and back overlap');
  await tapPoint(page,center);
  await verify(page,start,[2],[1,null],{index:2,before:false});
  if (width===360) {
    assert.equal(await page.evaluate(()=>document.elementFromPoint(141,686)
      ?.closest('button')===document.querySelectorAll('.look')[1]),true);
    await tapPoint(page,[141,686]);
  } else {
    await tap(page,ornament(1));
  }
  await verify(page,start,[2],[1,null],{index:1,before:false});
  await tap(page,'#show');
  assert.equal(await verify(page,start,[2],[1,null]),2);
  await tap(page,'#cancel');
  await verify(page,start);
}

async function keyboard(page) {
  const press=async(...keys)=>{
    for (const name of keys) await page.keyboard.press(name);
  };
  const previous=n=>Array(n).fill('Shift+Tab');
  for (const explore of [[], previous(1), [...previous(5),'Enter']]) {
    await page.reload();
    // North, sunset, enlarge from the North drawing. Inspect or just move focus.
    await press(...Array(7).fill('Tab'),'Enter','Tab','Tab','Enter',...previous(4),'Enter');
    await verify(page,start,[3],[1,null],{index:3,before:false});
    await press(...explore);
    await verify(page,start,[3],[1,null],{index:3,before:explore.includes('Enter')});
    await press('Escape');
    assert.equal(await verify(page,start,[3],[1,null]),3);
    assert.ok(await page.locator(ornament(3)).evaluate(b=>b===document.activeElement));
    await press('Tab','Space');
    await verify(page,start,[],[1,null]);
    await press('Escape');
    await verify(page,start);
  }
}

async function resetPart(page) {
  await page.reload();
  await tap(page,'#group',pane(2),drop(1),'#glass');
  await verify(page,start,all,[null,1]);
  await tap(page,'#drop');
  await verify(page,start,all);
  await tap(page,pane(0),toggle(1));
  await verify(page,start,[0,2,3],[0,null]);
  await tap(page,'#commit');
  assert.equal(await page.locator('#idle').innerText(),'북쪽 1점을 바꿨어요.');
  await tap(page,ornament(1),'#show','#show');
  assert.deepEqual(await page.locator('#details > *:visible').allTextContents(),['색유리','북쪽','바다']);
  await readOrder(page, [start[0], start[1], start[2], [0,1]]);
  await page.reload();
  await verify(page,start);
}

function directionLines(){
  const bad=[];
  let seen=0;
  for (const e of document.querySelectorAll('#commit small,#idle,#details>span')){
    if(!e.getClientRects().length)continue
    const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT)
    for(let node;node=walker.nextNode();){
      for(const match of node.data.matchAll(/[동서남북]쪽/g)){
        seen++;
        const y=i=>{
          const range=document.createRange()
          range.setStart(node,i);range.setEnd(node,i+1)
          return Math.round(range.getBoundingClientRect().top)
        }
        if(y(match.index)!==y(match.index+1))bad.push(match[0])
      }
    }
  }
  return {bad,seen};
}

for (const [name,engine] of Object.entries(engines)) {
  test(name+' · 햇조각의 변경 범위, 복귀와 다음 한 점', async t=>{
    const browser=await engine.launch();
    t.after(()=>browser.close());
    for (const [width,height] of [[360,740],[412,820],[320,568],[280,620]]) {
      const {page,context,issues}=await fileApp(browser,app,{width,height});
      try {
        if (width>=360) {
          await t.test(width+' · 원주문이 다른 두 시안의 취소와 적용',()=>pairedOrders(page));
          await t.test(width+' · 여백과 반복 터치',()=>edgeTouches(page,width));
          await t.test(width+' · 부위별 초기화와 실제 한 점만 변경',()=>resetPart(page));
        }
        await t.test(width+' · 확대 열기를 두 번 눌러도 주문 유지',async()=>{
          await page.reload();
          if (width<360) await stressText(page,2);
          await openTwice(page,width);
        });
        if (width<360) await t.test(width+' · 큰 글자로 보아도 방향 이름 안에서 줄을 바꾸지 않는다', async()=>{
          // Start all four with sunset and amber, then change both parts on all four.
          await tap(page,'#group',pane(1),drop(0),'#commit','#group',pane(0),drop(1));
          assert.deepEqual(await page.evaluate(directionLines),{bad:[],seen:4});
          await tap(page,'#commit');
          await receipt(page,all.map(()=>[1,0]),all.map(()=>[0,1]));
          assert.deepEqual(await page.evaluate(directionLines),{bad:[],seen:12});
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
        });
        if (width===360) await t.test('키보드로 확대를 닫은 뒤 첫 선택',()=>keyboard(page));
      } finally {
        await context.close();
        assert.deepEqual(issues,[]);
      }
    }
  });
}
