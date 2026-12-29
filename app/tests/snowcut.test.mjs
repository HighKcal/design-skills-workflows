import {describe,test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {engines,inspectLayout} from '../research/mobile.mjs';
import {touch} from '../research/touch.mjs';
import {openPaper,settled,center,state,draw} from '../research/cases/snow.mjs';

async function open(t,browser,w,h) {
  const {page,close}=await openPaper(browser,w,h);
  t.after(close);
  return page;
}
const tap=(p,id)=>p.locator('#'+id).tap();
async function returns(p) {
  await tap(p,'forward');
  assert.equal(await p.locator('main').getAttribute('data-view'),'open');
  await tap(p,'forward');
  await settled(p);
}
function stack(s,past,future) {
  assert.deepEqual([s.past,s.futureCount],[past,future]);
  assert.deepEqual(s.disabled,[!past,!future]);
  assert.equal(s.gesture,false);
  assert.equal(s.label,(s.view==='cut'?'열두 겹으로 접은 종이':'둥글게 펼친 종이')+(past?', '+past+'번 오림':''));
}
function sameSheet(a,b) {
  assert.equal(a.sheet,b.sheet);
  assert.equal(a.canvas,b.canvas);
  assert.equal(a.layer,b.layer);
  assert.deepEqual(a.point,b.point);
  assert.equal(a.marked,b.marked);
}
const cutState=async(p,key)=>{await draw(p,key);return state(p)};

for (const [name,lib] of Object.entries(engines)) {
  describe(name+' · 밤여백의 한 장',()=>{
    let browser;
    before(async()=>{browser=await lib.launch()});
    after(async()=>{await browser?.close()});
    for (const order of ['AC','NE','NH']) {
      test(order+' · 같은 그림에 도착한 순서와 한 번 메울 자리',async t=>{
        const results=[];
        for (const path of [order,[...order].reverse().join('')]) {
          const p=await open(t,browser,360,760);
          const first=await cutState(p,path[0]);
          const second=await cutState(p,path[1]);
          stack(first,1,0);stack(second,2,0);
          assert.equal(second.marked,false);
          await returns(p);
          const before=await state(p);
          assert.equal(before.marked,true);
          assert.equal(before.canvas,second.canvas);
          assert.notEqual(before.layer,second.layer);
          const at=await center(p,'back');
          let held;
          await touch(p,[at],{stationary:true,onPoint:async()=>{held=await state(p)}});
          stack(held,2,0);
          assert.equal(held.preview,'back');
          assert.equal(held.sheet,second.sheet);
          assert.equal(held.canvas,first.canvas);
          assert.equal(held.layer,second.layer);
          assert.deepEqual(held.point,before.point);
          const afterUndo=await state(p);
          stack(afterUndo,1,1);
          sameSheet(first,afterUndo);
          await tap(p,'redo');
          const afterRedo=await state(p);
          stack(afterRedo,2,0);
          sameSheet(afterRedo,before);
          results.push({first,second,before});
        }
        const [one,two]=results;
        sameSheet(one.second,two.second);
        assert.notEqual(one.before.layer,two.before.layer);
        assert.notEqual(one.first.canvas,two.first.canvas);
      });
    }

    test('바로 앞의 큰 홈과 이번에 메울 작은 홈을 분리한다',async t=>{
      const p=await open(t,browser);
      await draw(p,'N');
      await draw(p,'E');
      await returns(p);
      const s=await state(p);
      assert.match(s.cue,/빗금/);
      for(const [x,y,wouldFill] of [[177,192,false],[185,189,true]]) {
        await p.touchscreen.tap(x,y);
        const after=await state(p);
        assert.equal(after.notice.includes('빗금'),wouldFill);
        sameSheet(after,s);
        stack(after,2,0);
      }
    });

    test('미리보다 나가기, 돌아와서 놓기, 반대 방향도 놓아야 실행',async t=>{
      const p=await open(t,browser);
      const first=await cutState(p,'A');
      await draw(p,'C');
      await returns(p);
      const both=await state(p);
      const b=await center(p,'back'),r=await center(p,'redo');
      const out=[b[0],b[1]-84];
      const stages=[];
      await touch(p,[b,out,b],{onPoint:async()=>stages.push(await state(p))});
      assert.deepEqual(stages.map(s=>s.preview),['back',null,'back']);
      assert.deepEqual(stages.map(s=>s.canvas),[first.canvas,both.canvas,first.canvas]);
      for(const s of stages)stack(s,2,0);
      sameSheet(stages[1],both);
      const one=await state(p);
      stack(one,1,1);sameSheet(one,first);
      let preview;
      await touch(p,[r,b],{onPoint:async i=>{if(i===0)preview=await state(p)}});
      assert.equal(preview.preview,'redo');stack(preview,1,1);
      assert.equal(preview.canvas,both.canvas);
      const skipped=await state(p);
      stack(skipped,1,1);sameSheet(skipped,one);
      await touch(p,[r],{stationary:true});
      sameSheet(await state(p),both);
    });

    test('잘못된 획과 중단은 다음 기록을 남긴다. 새 오림은 갈라진다',async t=>{
      const p=await open(t,browser,430,850);
      const first=await cutState(p,'A');
      const both=await cutState(p,'C');
      await tap(p,'back');
      await p.touchscreen.tap(...await center(p,'workspace'));
      const retry=await state(p);
      stack(retry,1,1);sameSheet(retry,first);
      assert.match(retry.notice,/떼지 말고/);
      await draw(p,'R',{cancel:true,recordEvents:false});
      const cancelled=await state(p);
      stack(cancelled,1,1);sameSheet(cancelled,first);
      await tap(p,'redo');
      assert.equal((await state(p)).sheet,both.sheet);
      await p.keyboard.press('Control+z');
      const branch=await cutState(p,'R');
      stack(branch,2,0);
      assert.notEqual(branch.sheet,both.sheet);
      await p.keyboard.press('Control+Shift+z');
      sameSheet(await state(p),branch);
      await p.keyboard.press('Control+z');
      sameSheet(await state(p),first);
      await p.keyboard.press('Control+Shift+z');
      assert.equal((await state(p)).sheet,branch.sheet);
    });


    test('손과 키를 섞거나 접는 중에 취소해도 오림 하나를 잃지 않는다',async t=>{
      const p=await open(t,browser);
      const k=p.keyboard;
      const first=await cutState(p,'A');
      const b=await center(p,'back');
      await p.locator('#back').focus();
      await k.down('Space');
      const held=await state(p);
      assert.equal(held.preview,'back');
      assert.match(held.cue,/Esc/);
      await p.mouse.move(...b);await p.mouse.down();
      await k.press('Escape');
      await p.mouse.move(b[0],b[1]-84);await k.up('Space');
      await p.mouse.up();
      const cancelled=await state(p);
      stack(cancelled,1,0);sameSheet(cancelled,first);
      assert.equal(cancelled.preview,null);
      for (const method of ['Space','mouse']) {
        await tap(p,'forward');
        if(method==='Space'){
          await p.locator('#forward').focus();await k.down('Space');
        }else{
          await p.mouse.move(...await center(p,'forward'));await p.mouse.down();
        }
        await k.press('Escape');
        assert.equal((await state(p)).view,'cut');
        if(method==='Space')await k.up('Space');else await p.mouse.up();
        const other=await state(p);
        stack(other,1,0);sameSheet(other,first);
        assert.equal(other.view,'cut');
        assert.equal(other.focus,'forward');
      }
      await p.locator('#back').focus();
      await k.press('Space');stack(await state(p),0,1);
      await p.locator('#redo').focus();
      await k.press('Enter');sameSheet(await state(p),first);
    });

    test('긴 대기 없이 첫 펼침, 버튼 밖으로 빠르게 밀거나 취소한 뒤 첫 탭',async t=>{
      const p=await open(t,browser,430,850);
      const f=await center(p,'forward');
      const now={stepMs:8,holdMs:20,settleMs:0,recordEvents:false};
      await draw(p,'A',now);
      await p.touchscreen.tap(...f);
      assert.equal((await state(p)).view,'open');
      await tap(p,'forward');
      const first=await state(p);
      stack(first,1,0);
      const [x,y]=await center(p,'back');
      for(const cancel of [false,true]){
        await touch(p,[[x,y],[x,y-8],[x,y-80]],{...now,stepMs:25,cancel});
        await p.touchscreen.tap(...f);
        const s=await state(p);
        stack(s,1,0);
        assert.equal(s.view,'open');
        assert.equal(s.sheet,first.sheet);
        await p.touchscreen.tap(...f);
        sameSheet(await state(p),first);
      }
    });

    test('편집과 무관한 자리의 반복, 바로 뒤 의도한 입력',async t=>{
      const p=await open(t,browser);
      const first=await cutState(p,'A');
      const f=await center(p,'forward'),b=await center(p,'back');
      for(const view of ['open','cut','open','cut']){
        await p.touchscreen.tap(...f);
        const current=await state(p);
        assert.equal(current.view,view);
        assert.equal(current.sheet,first.sheet);
        stack(current,1,0);
      }
      await p.touchscreen.tap(...b);
      stack(await state(p),0,1);
      await tap(p,'redo');
      sameSheet(await state(p),first);
    });

    test('글과 무늬, 낙관, 다시 손볼 곳 · 회전과 가리기, 같은 종이로 복귀',async t=>{
      const p=await open(t,browser);
      const first=await cutState(p,'A');
      const both=await cutState(p,'B');
      await tap(p,'forward');await tap(p,'keep');
      const seal=p.locator('#seal');
      const stamp=()=>seal.evaluate(el=>el.toDataURL());
      const quiet=await state(p);
      stack(quiet,2,0);assert.equal(quiet.view,'quiet');
      assert.equal(await seal.isVisible(),false);
      assert.deepEqual(await p.locator('#poem span').allTextContents(),['창에 귀를 대니','눈이 오기 한 장 전']);
      await p.setViewportSize({width:844,height:390});await settled(p);
      assert.equal(await seal.isVisible(),true);
      const wide=await state(p),print=await stamp();
      assert.equal(wide.sheet,both.sheet);
      assert.notEqual(wide.canvas,quiet.canvas);
      await p.touchscreen.tap(...await center(p,'seal'));
      const again=await state(p);
      assert.equal(again.view,'open');sameSheet(again,wide);
      assert.equal(await seal.isVisible(),false);
      await tap(p,'forward');await tap(p,'back');await tap(p,'forward');await tap(p,'keep');
      assert.equal((await state(p)).sheet,first.sheet);
      assert.ok((await stamp())!==print);
      await p.keyboard.press('Escape');
      assert.equal((await state(p)).focus,'keep');
      await p.keyboard.press('Escape');
      await tap(p,'redo');await tap(p,'forward');
      assert.ok((await stamp())===print);
      sameSheet(await state(p),wide);
      await p.locator('#keep').focus();
      await p.keyboard.press('Space');
      assert.equal((await state(p)).focus,'reveal');
      await p.setViewportSize({width:360,height:760});await settled(p);
      sameSheet(await state(p),quiet);
      await p.keyboard.press('Enter');
      assert.equal((await state(p)).focus,'keep');
      await tap(p,'forward');
      assert.equal((await state(p)).canvas,both.canvas);
    });

    test('크기가 바뀌면 누르던 미리보기와 선은 취소하고 원본은 보존한다',async t=>{
      const p=await open(t,browser);
      const first=await cutState(p,'A');
      await p.locator('#back').focus();await p.keyboard.down('Space');
      assert.equal((await state(p)).preview,'back');
      await p.setViewportSize({width:760,height:360});await settled(p);
      await p.keyboard.up('Space');
      const wide=await state(p);
      assert.equal(wide.preview,null);
      assert.equal(wide.sheet,first.sheet);stack(wide,1,0);
      await p.mouse.move(...await center(p,'workspace'));
      await p.mouse.down();
      assert.equal((await state(p)).gesture,true);
      await p.setViewportSize({width:360,height:760});await settled(p);
      await p.mouse.up();
      const after=await state(p);
      stack(after,1,0);sameSheet(after,first);
    });

    test('좁은 창과 큰 글자, 도구를 바꾼 뒤에도 손 닿는 위치와 종이의 자리',async t=>{
      const p=await open(t,browser);
      await draw(p,'A');await draw(p,'C');
      for(const [width,height,scale] of [
        [320,568,200],[360,760,100],[430,850,175],[568,320,200],[620,320,105],
        [667,320,100],[844,390,175],[1024,768,100],
      ]){
        await p.setViewportSize({width,height});
        await p.evaluate(s=>{document.documentElement.style.fontSize=s+'%'},scale);
        await settled(p);
        const {point}=await state(p),button=await center(p,'forward');
        assert.ok(point[2]>120&&point[3]>110);
        for(const [target,expected] of [[null,'cut'],['forward','open'],['keep','quiet'],['reveal','open'],['forward','cut']]){
          if(target){await tap(p,target);await settled(p)}
          const {view,point:frame}=await state(p);
          const here=[width,height,scale,expected].join(' ');
          assert.equal(view,expected,here);
          assert.deepEqual(frame,point,here);
          if(view!=='quiet')assert.deepEqual(await center(p,'forward'),button,here);
          const layout=await inspectLayout(p);
          // 그림 글자의 원문과 상태 낭독만 한 칸으로 줄인다. 실제로 그린 줄도 확인한다.
          const words=view==='cut'?['종이 눈꽃 오리기']:['창에 귀를 대니','눈이 오기 한 장 전'];
          const clipped=[...words,'2번 오렸어요.'];
          assert.deepEqual(layout,{width,overflow:0,clipped,small:[],covered:[]},here);
          const lines=await p.locator('h1:visible svg').evaluateAll(list=>list.map(e=>{
            const box=e.getBoundingClientRect();
            return box.width>70&&box.height>12&&box.left>=0&&box.right<=innerWidth
              &&box.top>=0&&box.bottom<=innerHeight;
          }));
          assert.deepEqual(lines,words.map(()=>true),here);
        }
      }
    });
  });
}
