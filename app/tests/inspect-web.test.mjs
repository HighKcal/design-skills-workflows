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
