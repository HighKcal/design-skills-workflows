import {test} from 'node:test';
import assert from 'node:assert/strict';
import {engines, inspectAxe, mobile} from '../research/mobile.mjs';

const source = 'examples/overnight/index.html';
const item = i => '[data-item="'+i+'"]';
const fri = 'button[data-phase="0"]', sun = 'button[data-phase="1"]';
const views = {phone:[390,844], landscape:[844,390], narrow:[320,568], short:[320,248], squat:[380,290]};
async function start(t,browser,view,actions) {
  const [width,height]=views[view];
  const {page,context,issues}=await mobile(browser,source,{width,height,reducedMotion:'reduce'});
  t.after(async()=>{await context.close();assert.deepEqual(issues,[])});
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  for (const selector of actions) await page.locator(selector).tap();
  return page;
}
async function state(page) {
  const s=await page.evaluate(()=>{
    const key='onecamp.kit.1', raw=localStorage.getItem(key), data=JSON.parse(raw);
    return {same:raw===sessionStorage.getItem(key)&&raw===history.state?.[key],day:data.phase,
      bag:data.bag[data.phase],checks:data.checked.map(day=>day[0]),batch:data.batch.map(day=>day[0]),
      visible:[...document.querySelectorAll('[data-item][aria-checked="true"]')].filter(n=>!n.hidden)
        .map(n=>n.querySelector('.name').textContent),
      open:document.querySelector('#confirm').open};
  });
  assert.equal(s.same,true);
  return s;
}
const tap = (page,point)=>page.touchscreen.tap(...point);

for (const [engine,lib] of Object.entries(engines)) {
  test(engine+' · 금요일 짐과 일요일의 해제 기록',async t=>{
    const browser=await lib.launch();
    t.after(()=>browser.close());
    await t.test('새로고침 때 세션 또는 방문 기록만 남겨 본다',async t=>{
      const page=await start(t,browser,'phone',['#batch',sun,item(1),item(3),fri]);
      const key='onecamp.kit.1';
      const original=await page.evaluate(k=>localStorage.getItem(k),key);
      assert.deepEqual((await state(page)).checks,[15,10]);
      // Simulate absent copies on a disposable origin. No writes on load.
      for (const remaining of ['session','history']) {
        await page.evaluate(({key,original,remaining})=>{
          localStorage.removeItem(key);
          if (remaining==='session') {
            sessionStorage.setItem(key,original);
            history.replaceState(null,'');
          } else {
            sessionStorage.removeItem(key);
            history.replaceState({[key]:original},'');
          }
        },{key,original,remaining});
        await page.reload();
        const summary=await page.evaluate(k=>({
          permanent:localStorage.getItem(k),
          copies:[sessionStorage.getItem(k),history.state?.[k]??null],
          names:[...document.querySelectorAll('[data-item][aria-checked=true] .name')].map(n=>n.textContent),
        }),key);
        assert.equal(summary.permanent,null);
        assert.deepEqual(summary.copies,remaining==='session'?[original,null]:[null,original]);
        assert.deepEqual(summary.names,['텐트 본체','텐트 폴대','텐트 말뚝','고무망치']);
      }
      await page.locator(sun).tap();
      assert.deepEqual((await state(page)).visible,['텐트 폴대','고무망치']);
    });
    await t.test('같은 금요일 그림과 폴대 표시, 다른 일요일',async t=>{
      let initial;
      for (const which of [0,1]) {
        const page=await start(t,browser,'phone',[item(0),item(1),sun,item(which),fri]);
        await page.reload();
        const before=await state(page);
        assert.deepEqual(before.checks,[3,1<<which]);
        const shot=await page.screenshot();
        if (initial) assert.ok(shot.equals(initial),'The two Friday states should look alike');
        initial=shot;
        const p=[349,486];
        await tap(page,p);
        const next=await state(page);
        assert.equal(next.open,which===1);
        assert.deepEqual(next.checks,which===1?[3,2]:[1,1]);
        await tap(page,p);
        assert.deepEqual(await state(page),which===1?next:before);
        await page.reload();
        assert.deepEqual(await state(page),before);
        await page.locator(sun).tap();
        assert.deepEqual((await state(page)).visible,[which?'텐트 폴대':'텐트 본체']);
      }
    });
    await t.test('이전 행의 끝, 여백과 살짝 벗어난 세 번째 접촉',async t=>{
      const page=await start(t,browser,'phone',[item(1),sun,item(1),fri]);
      for (const p of [[361,486],[178,486],[362,486]]) {
        await tap(page,p);
        const pending=await state(page);
        assert.equal(pending.open,true);
        await tap(page,p);
        assert.deepEqual(await state(page),pending);
        if (p[0]===362) {
          await tap(page,[364,487]);
          assert.deepEqual(await state(page),pending);
        }
        await page.keyboard.press('Escape');
        assert.deepEqual((await state(page)).checks,[2,2]);
      }
    });
    await t.test('해제 직후 같은 접촉과 의도한 이웃',async t=>{
      for (const [name,dst,bag,checks] of [
        ['repeat',[280,286],0,[0,0]], ['next',[280,305],2,[0,0]], ['label',[497,283],0,[8,0]],
      ]) {
        const page=await start(t,browser,'landscape',[item(2),sun,item(2),fri]);
        await tap(page,[799,223]);
        assert.equal((await state(page)).open,true);
        const point=[280,286];
        assert.ok(await page.locator('#yes').evaluate((el,p)=>el.contains(document.elementFromPoint(...p)),point));
        await tap(page,point);
        assert.deepEqual((await state(page)).checks,[0,0]);
        const selectors={repeat:sun,next:'button[data-bag="2"]',label:item(3)};
        assert.ok(await page.locator(selectors[name]).evaluate((el,p)=>el.contains(document.elementFromPoint(...p)),dst));
        await tap(page,dst);
        const final=await state(page);
        assert.equal(final.day,0);
        assert.equal(final.bag,bag);
        assert.deepEqual(final.checks,checks);
        if (name==='label') assert.deepEqual(final.visible,['고무망치']);
        await page.reload();
        assert.deepEqual(await state(page),final);
      }
    });
    await t.test('두 배 글자와 짧은 창에서 행 끝을 두 번 짚어도 승인하지 않는다',async t=>{
      const page=await start(t,browser,'short',['#batch',sun,'#batch',fri]);
      await page.addStyleTag({content:':root{font-size:200%}'});
      const row=page.locator(item(1));
      for (const edge of ['top','bottom']) {
        const point=await row.evaluate((el,edge)=>{
          el.scrollIntoView({block:'center'});
          const rect=el.getBoundingClientRect();
          return [250, Math.round(edge==='top'?rect.top+4:rect.bottom-4)];
        },edge);
        assert.ok(await row.evaluate((el,p)=>el.contains(document.elementFromPoint(...p)),point));
        await tap(page,point);
        const before=await state(page);
        assert.equal(before.open,true);
        assert.deepEqual(before.checks,[15,15]);
        await tap(page,point);
        assert.deepEqual(await state(page),before);
        await page.keyboard.press('Escape');
      }
      await row.tap();
      await page.locator('#yes').tap();
      await page.reload();
      assert.deepEqual((await state(page)).checks,[13,13]);
    });
    await t.test('손을 놓기 전에 질문을 취소해도 이웃 항목을 바꾸지 않는다',async t=>{
      const page=await start(t,browser,'narrow',['#batch',sun,item(1),fri]);
      await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
      const before=await state(page);
      await page.locator(item(1)).tap();
      const button=page.locator('#yes');
      const area=await button.boundingBox();
      const point=[Math.round(area.x+area.width/2),Math.round(area.y+area.height/2)];
      await page.mouse.move(...point);
      await page.mouse.down();
      await page.keyboard.press('Escape');
      await page.mouse.up();
      assert.deepEqual(await state(page),before);
      await page.locator(item(1)).tap();
      await tap(page,point);
      const result=await state(page);
      assert.deepEqual(result.checks,[13,0]);
      await tap(page,[point[0],point[1]+1]);
      assert.deepEqual(await state(page),result);
      await page.reload();
      assert.deepEqual(await state(page),result);
    });
    await t.test('해제 버튼 아래의 두 행 경계를 1px 건넌 경우와 새로 누른 경우',async t=>{
      const page=await start(t,browser,'squat',['#batch',sun,item(1),fri]);
      await page.locator(item(1)).evaluate(el=>el.scrollIntoView({block:'center'}));
      const y=await page.locator(item(3)).evaluate(el=>{
        // Fractional row bounds and the first hit pixel can differ.
        const top=Math.floor(el.getBoundingClientRect().top);
        return [top-1,top,top+1].find(y=>el.contains(document.elementFromPoint(273,y)));
      });
      assert.ok(Number.isInteger(y));
      await page.locator(item(1)).tap();
      const startPoint=[273,y-1], endPoint=[273,y];
      const covers=(selector,point)=>page.locator(selector).evaluate((el,p)=>
        el.contains(document.elementFromPoint(...p)),point);
      assert.ok(await covers('#yes',startPoint) && await covers('#yes',endPoint));
      await tap(page,startPoint);
      const removed=await state(page);
      assert.deepEqual(removed.checks,[13,0]);
      assert.ok(await covers(item(2),startPoint) && await covers(item(3),endPoint));
      await tap(page,endPoint);
      assert.deepEqual(await state(page),removed);
      await page.waitForTimeout(420);
      await tap(page,endPoint);
      assert.deepEqual((await state(page)).checks,[5,0]);
    });
    await t.test('일괄 취소는 직접 넣은 짐을 지키고 확인표는 일부만 두 날에 표시한다',async t=>{
      const page=await start(t,browser,'narrow',[item(0),'#batch',sun,item(0),item(2),fri]);
      const before=await state(page);
      assert.deepEqual(before.checks,[15,5]);
      assert.deepEqual(before.batch,[14,0]);
      await page.addStyleTag({content:':root{font-size:200%}'});
      await page.locator('#clear').tap();
      const label=page.locator('#confirm');
      const snapshot=await label.ariaSnapshot();
      for (const line of ['텐트 본체 금요일과 일요일','텐트 폴대 금요일만',
                         '텐트 말뚝 금요일과 일요일','고무망치 금요일만']) assert.ok(snapshot.includes(line),snapshot);
      const full=await page.locator('#receipt').evaluate(el=>({
        size:parseFloat(getComputedStyle(document.documentElement).fontSize),
        last:document.querySelector('#removing li:last-child').getBoundingClientRect().bottom,
        edge:el.getBoundingClientRect().bottom,
      }));
      assert.equal(full.size,32);
      assert.ok(full.last<=full.edge+1);
      assert.deepEqual((await inspectAxe(page)).violations,[]);
      await page.keyboard.press('Escape');
      assert.deepEqual(await state(page),before);
      assert.equal(await page.evaluate(()=>document.activeElement.id),'clear');
      await page.locator('#undo').tap();
      const undo=await label.ariaSnapshot();
      assert.match(undo,/일괄 체크 3개/);
      assert.match(undo,/말뚝 금요일과 일요일/);
      assert.doesNotMatch(undo,/텐트 본체/);
      await page.locator('#yes').tap();
      assert.deepEqual((await state(page)).checks,[1,1]);
      assert.deepEqual((await state(page)).batch,[0,0]);
      assert.equal(await page.evaluate(()=>document.activeElement.id),'batch');
      await page.locator(sun).tap();
      assert.deepEqual((await state(page)).visible,['텐트 본체']);
    });
    await t.test('질문을 연 채 회전하고 큰 글자를 끝까지 읽은 뒤 키보드로 돌아온다',async t=>{
      const page=await start(t,browser,'landscape',['#batch',sun,item(1),item(3),fri]);
      const before=await state(page);
      await page.addStyleTag({content:':root{font-size:200%}'});
      await page.locator('#clear').tap();
      await page.setViewportSize({width:380,height:290});
      await page.waitForFunction(()=>{
        const el=document.querySelector('#receipt');
        return el.tabIndex===0 && el.scrollHeight>el.clientHeight && el.getBoundingClientRect().x>2;
      });
      const check=async()=>page.evaluate(()=>['#yes','#cancel'].every(sel=>{
        const el=document.querySelector(sel),r=el.getBoundingClientRect();
        return r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
          el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }));
      assert.ok(await check());
      const receipt=page.locator('#receipt');
      assert.ok(await receipt.evaluate(el=>el.scrollTop===0 && el.scrollWidth<=el.clientWidth+1));
      await receipt.focus();
      await page.keyboard.press('End');
      await page.waitForFunction(()=>{
        const el=document.querySelector('#receipt');
        return el.scrollTop+el.clientHeight>=el.scrollHeight-1;
      });
      assert.ok(await check());
      await page.setViewportSize({width:844,height:390});
      await page.waitForFunction(()=>document.querySelector('#confirm').getBoundingClientRect().right<390);
      assert.ok(await check());
      await page.keyboard.press('Escape');
      assert.deepEqual(await state(page),before);
      await page.waitForFunction(()=>{
        const el=document.activeElement,r=el.getBoundingClientRect();
        return el.id==='clear' && r.top>=0 && r.bottom<=innerHeight &&
          el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      });
      await page.keyboard.press('Enter');
      assert.equal((await state(page)).open,true);
    });
  });
}

// Emulation.setPageScaleFactor changes the visible area. The layout and
// pointer events still use layout coordinates. Input.dispatchTouchEvent does not.
test('chromium · 확대 상태로 이동한 창에서 결정하고 돌아온다',async t=>{
  const browser=await engines.chromium.launch();
  t.after(()=>browser.close());
  const settle=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const position=(page,sel)=>page.locator(sel).evaluate(el=>{
    const r=el.getBoundingClientRect(),v=visualViewport;
    const x=Math.max(0,r.left-v.offsetLeft),right=Math.min(v.width,r.right-v.offsetLeft);
    const y=Math.max(0,r.top-v.offsetTop),bottom=Math.min(v.height,r.bottom-v.offsetTop);
    return {scale:v.scale,point:[Math.round((x+right)/2),Math.round((y+bottom)/2)],
      full:right-x>=r.width-1 && bottom-y>=r.height-1,seen:right>x && bottom>y};
  });
  for (const view of ['narrow','landscape']) await t.test(view+' 두 배 글자와 세 배 화면',async t=>{
    const page=await start(t,browser,view,['#batch',sun,item(1),item(3),fri]);
    const before=await state(page);
    await page.addStyleTag({content:':root{font-size:200%}'});
    await page.locator('#clear').tap();
    const cdp=await page.context().newCDPSession(page);
    const receipt=page.locator('#receipt');
    for (const pageScaleFactor of [2,3,1]) {
      await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor});
      await settle(page);
      for (const selector of ['#confirm','#yes','#cancel']) {
        const info=await position(page,selector);
        assert.ok(Math.abs(info.scale-pageScaleFactor)<.01);
        assert.ok(info.full);
      }
      const layout=await receipt.evaluate(el=>{
        const question=document.querySelector('#question'),modal=el.closest('dialog');
        return el.scrollWidth<=el.clientWidth+1 &&
          modal.scrollHeight<=modal.clientHeight+1 && modal.scrollWidth<=modal.clientWidth+1 &&
          el.clientHeight>=parseFloat(getComputedStyle(question).lineHeight);
      });
      assert.ok(layout);
      await receipt.focus();
      await page.keyboard.press('End');
      await page.waitForFunction(()=>{
        const el=document.querySelector('#receipt'),last=el.querySelector('li:last-child');
        return last.getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom+1 &&
               el.scrollTop+el.clientHeight>=el.scrollHeight-1;
      });
    }
    await page.keyboard.press('Escape');
    assert.deepEqual(await state(page),before);
  });
  for (const view of ['phone','landscape']) for (const opener of [item(1),'#clear']) {
    await t.test(view+' '+opener,async t=>{
      const page=await start(t,browser,view,['#batch',sun,item(1),item(3),fri]);
      const before=await state(page);
      const cdp=await page.context().newCDPSession(page);
      await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:2});
      await page.locator(opener).scrollIntoViewIfNeeded();
      await settle(page);
      const first=await position(page,opener);
      assert.ok(first.seen);
      await tap(page,first.point);
      await settle(page);
      const during=await state(page);
      assert.equal(during.open,true);
      for (const selector of ['#confirm','#question','#yes','#cancel']) {
        const info=await position(page,selector);
        assert.equal(info.scale,2);
        assert.ok(info.full,selector);
      }
      const message=await page.locator('#consequence').evaluate(el=>{
        const r=el.getBoundingClientRect(), body=el.closest('#receipt').getBoundingClientRect();
        return r.top>=body.top && r.bottom<=body.bottom+1 && el.innerText.includes('일요일');
      });
      assert.ok(message);
      await tap(page,first.point);
      assert.deepEqual(await state(page),during);
      const action=await position(page,opener==='#clear'?'#cancel':'#yes');
      await tap(page,action.point);
      await settle(page);
      const after=await state(page);
      assert.equal(after.open,false);
      if (opener==='#clear') assert.deepEqual(after,before);
      else assert.deepEqual(after.checks,[13,8]);
      const back=await position(page,opener);
      assert.ok(back.seen);
      assert.equal(back.scale,2);
      await tap(page,action.point);
      assert.deepEqual(await state(page),after);
      await page.reload();
      assert.deepEqual(await state(page),after);
    });
  }
});
