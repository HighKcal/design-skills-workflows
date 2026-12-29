import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engines, mobile } from '../research/mobile.mjs';
import { inspectWeb } from '../draft/design-app-flows/scripts/inspect-web.mjs';

const body = `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
  <style>button{display:block;width:180px;height:48px}button[hidden]{display:none}
    #clip{overflow:hidden;white-space:nowrap;width:48px}
    aside{position:fixed;top:56px;left:8px;width:180px;height:48px}
    #away{position:absolute;left:10px;top:950px}</style>
  <button><span>개인용 표시</span></button><button>겹침</button>
  <button disabled>멈춤</button><button hidden>없음</button>
  <button id="clip">노을 계단과 지붕 책방</button>
  <input type="password" value="fixture-value"><aside></aside>
  <button id="away">더 아래</button>`;

for (const [name, engine] of Object.entries(engines)) {
  test(name + ' · 제작 도구가 초점, 가림, 화면 이탈과 잘림 후보를 구별한다', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const { page, issues } = await mobile(browser, body, {width:320,height:568});
    const initial = await page.evaluate(inspectWeb);
    const [first, second, third, hidden, clipped, , far] = initial.controls;
    assert.equal(initial.focusIndex,-1);
    assert.equal(first.center,'hit');
    assert.ok(first.withinViewport);
    assert.equal(second.center,'covered');
    assert.ok(third.disabled);
    assert.equal(hidden.center,'hidden');
    assert.ok(clipped.clipsX);
    assert.equal(far.center,'outside');
    assert.equal(initial.horizontalOverflow,0);
    assert.doesNotMatch(JSON.stringify(initial), /개인용|fixture-value/);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const focus = await page.evaluate(inspectWeb,'button');
    assert.equal(focus.focusIndex,1);
    assert.equal(focus.controls[1].center,'covered');
    await page.locator('#away').focus();
    // WebKit can focus before scrolling. Wait for geometry, never move the button ourselves.
    await page.waitForFunction(() => {
      const rect = document.getElementById('away').getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= window.visualViewport.height;
    }, undefined, {timeout:1500});
    const after = await page.evaluate(inspectWeb,'#away');
    assert.equal(after.focusIndex,0);
    assert.equal(after.controls[0].center,'hit');
    assert.deepEqual(issues,[]);
  });
}
for (const [name, engine] of Object.entries(engines)) {
  test(name+' · 가운데가 눌려도 고정 막대나 상위 클리핑으로 끝이 막힌다', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const demo = `<!doctype html><meta name="viewport" content="width=device-width">
      <style>
        body{margin:0}
        button{display:block;height:100px;width:200px}
        section{height:75px;overflow:hidden}
        aside{position:fixed;left:0;top:155px;height:20px;width:200px;background:black}
        #below{position:absolute;top:480px;height:110px}
      </style>
      <section><button>앞</button></section><button>뒤</button><aside></aside>
      <button id="below">아래</button>`;
    const {page,issues} = await mobile(browser,demo,{width:320,height:568});
    const {controls} = await page.evaluate(inspectWeb, 'button');
    assert.ok(controls.every(c => c.center === 'hit' && c.top === 'hit'));
    assert.deepEqual(controls.map(c => c.bottom),['covered','covered','outside']);
    assert.deepEqual(controls.map(c => c.withinViewport),[true,true,false]);
    assert.deepEqual(issues,[]);
  });

  test(name+' · 선택 방향을 요청할 때만 일반 입력에서 읽고 비밀번호와 내용은 제외한다', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const demo = `<!doctype html><meta name="viewport" content="width=device-width">
      <textarea>별을 보던 사람</textarea><input type="password" value="sample-password">`;
    const {page,issues} = await mobile(browser,demo);
    const text = page.locator('textarea');
    await text.focus();
    await text.evaluate(el => el.setSelectionRange(el.value.length,el.value.length));
    for (let i=0;i<2;i++) await page.keyboard.press('Shift+ArrowLeft');
    const anonymous = await page.evaluate(inspectWeb);
    assert.equal(anonymous.selection,undefined);
    const read = () => page.evaluate(inspectWeb,{selector:'textarea,input',selection:true});
    const first = await read();
    assert.deepEqual(first.selection,{start:6,end:8,direction:'backward'});
    await page.keyboard.press('Shift+ArrowLeft');
    assert.deepEqual((await read()).selection,{start:5,end:8,direction:'backward'});
    await page.locator('input').focus();
    await page.keyboard.press('Control+a');
    const password = await read();
    assert.equal(password.selection,undefined);
    assert.doesNotMatch(JSON.stringify([first,password,anonymous]),/별을|sample-password/);
    assert.deepEqual(issues,[]);
  });
}
for (const [name, engine] of Object.entries(engines)) {
  test(name+' · 이동한 버튼을 다시 찾으면 두 중심 모두 맞지만 같은 자리는 이웃을 누른다', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const demo = `<!doctype html><meta name="viewport" content="width=device-width">
      <style>
        body{margin:0;display:flex;flex-direction:column}
        button{height:64px;width:240px} span{display:block;height:100%}
        aside{position:fixed;left:0;top:192px;width:240px;height:64px}
      </style>
      <button onclick="this.style.order=1"><span>하나</span></button>
      <button onclick="this.disabled=true">둘</button>
      <button disabled>셋</button><button>넷</button><aside></aside>`;
    const {page,issues} = await mobile(browser,demo,{width:320,height:568});
    const [x,y,w,h] = (await page.evaluate(inspectWeb)).controls[0].rect;
    const point = [x+w/2,y+h/2];
    assert.equal(await page.evaluate(([x,y]) => document.elementFromPoint(x,y).tagName,point),'SPAN');
    const check = async point => (await page.evaluate(inspectWeb,{selector:'button',point})).controls;
    assert.deepEqual((await check(point)).map(c=>c.point),['hit','miss','miss','miss']);
    assert.equal((await check([20,224]))[3].point,'covered');
    assert.ok((await check([0,568])).every(c=>c.point==='outside'));
    assert.equal((await check([80,160]))[2].point,'hit');
    assert.ok((await check([80,160]))[2].disabled);
    await page.touchscreen.tap(...point);
    const next = await check(point);
    assert.equal(next[0].center,'covered');
    await page.locator('aside').evaluate(el => el.remove());
    const moved = await check(point);
    assert.ok(moved.every(c=>c.center==='hit'));
    assert.deepEqual(moved.map(c=>c.point),['miss','hit','miss','miss']);
    assert.ok(!moved[1].disabled);
    await page.touchscreen.tap(...point);
    assert.ok((await check(point))[1].disabled);
    assert.doesNotMatch(JSON.stringify(moved), /하나|둘/);
    assert.ok((await page.evaluate(inspectWeb)).controls.every(c=>!('point' in c)));
    for (const bad of [null,[10],['0',1],[0,0,0],[0,Infinity],[NaN,0],{x:5,y:10}]) {
      await assert.rejects(check(bad),/finite/);
    }
    assert.deepEqual(issues,[]);
  });
}

for (const [name, engine] of Object.entries(engines)) {
  test(name+' · 보이는 칸이 바뀌어도 투명한 이전 창으로 입력이 갈 수 있다', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const demo = `<!doctype html><meta name="viewport" content="width=device-width">
      <style>
        section{position:absolute;top:16px;left:16px;background:white;padding:8px}
        input{width:220px;height:48px;font-size:18px}
      </style>
      <section><input value="바다"></section><section><input value="숲길"></section>`;
    const {page,issues} = await mobile(browser,demo,{width:320,height:480});
    const fields = page.locator('input');
    const read = async () => (await page.evaluate(inspectWeb)).controls;
    const values = () => fields.evaluateAll(list => list.map(el => el.value));
    await fields.last().focus();
    const before = await read();
    assert.deepEqual(before.map(c => c.opacityZero),[false,false]);
    await page.locator('section').last().evaluate(el => el.style.opacity = '0');
    const after = await read();
    assert.deepEqual(after.map(c => c.opacityZero),[false,true]);
    assert.deepEqual(after.map(c => ({...c,opacityZero:false})),before);
    assert.deepEqual(after.map(c => [c.focused,c.center]),[[false,'covered'],[true,'hit']]);
    assert.doesNotMatch(JSON.stringify(after),/바다|숲길/);
    await page.keyboard.press('x');
    await page.touchscreen.tap(110,48);
    await page.keyboard.press('y');
    const [,ghost] = await values();
    assert.match(ghost,/x/);
    assert.match(ghost,/y/);
    assert.equal((await values())[0],'바다');
    await page.locator('section').last().evaluate(el => el.hidden = true);
    await fields.first().focus();
    assert.deepEqual((await read()).map(c => [c.focused,c.center]),[[true,'hit'],[false,'hidden']]);
    await page.keyboard.press('z');
    await page.touchscreen.tap(110,48);
    await page.keyboard.press('w');
    const [current,prior] = await values();
    assert.match(current,/z/);
    assert.match(current,/w/);
    assert.equal(prior,ghost);
    assert.deepEqual(issues,[]);
  });

  test(name+' · 양옆을 가리는 덮개와 상위 잘림, 클릭이 통과하는 경우를 대조한다', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const demo = `<!doctype html><meta name="viewport" content="width=device-width">
      <style>
        body{margin:0}
        section{width:164px;overflow:hidden}
        button{display:block;border:0;width:244px;height:60px}
        aside{position:absolute;left:0;width:74px;height:60px;background:white}
      </style>
      <section><button>앞</button></section>
      <button>뒤</button><aside style="top:60px"></aside>
      <button>아래</button><aside style="top:120px;pointer-events:none"></aside>
      <script>
        const choices = [];
        document.querySelectorAll('button').forEach((b,i) => b.onclick=()=>choices.push(i));
      </script>`;
    const {page,issues} = await mobile(browser,demo,{width:320,height:568});
    const {controls} = await page.evaluate(inspectWeb);
    assert.ok(controls.every(c => c.withinViewport && !c.clipsX &&
      [c.top,c.center,c.bottom].every(p => p === 'hit')));
    assert.deepEqual(controls.map(c=>[c.left,c.right]),
      [['hit','covered'],['covered','hit'],['hit','hit']]);
    for (const y of [30,90,150]) for (const x of [24,220]) await page.touchscreen.tap(x,y);
    assert.deepEqual(await page.evaluate(() => choices),[0,1,2,2]);
    assert.deepEqual(issues,[]);
  });

  test(name+' · 박스가 없는 부모, 이름만 투명한 경우와 누르는 동안을 구별한다', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const demo = `<!doctype html><meta name="viewport" content="width=device-width">
      <style>
        div{display:contents;opacity:0}
        button{width:200px;height:50px;display:block}
        button:active{color:blue}
        span{opacity:0}
        section{visibility:hidden}
        section button{visibility:visible}
      </style>
      <div><button onclick="this.disabled=true">하나</button></div>
      <button><span>둘</span></button>
      <section><button>셋</button></section>`;
    const {page,issues} = await mobile(browser,demo,{isMobile:false,hasTouch:false});
    const read = async () => (await page.evaluate(inspectWeb,'button,span')).controls;
    const controls = await read();
    assert.deepEqual(controls.map(c => c.opacityZero),[false,false,true,false]);
    assert.ok(controls.every(c => c.center==='hit' && !c.cssActive));
    const [x,y,w,h] = controls[0].rect;
    await page.mouse.move(x+w/2,y+h/2);
    await page.mouse.down();
    const pressed = (await read())[0];
    assert.ok(pressed.cssActive && !pressed.disabled);
    await page.mouse.up();
    const released = (await read())[0];
    assert.ok(!released.cssActive && released.disabled);
    assert.deepEqual(issues,[]);
  });
}
