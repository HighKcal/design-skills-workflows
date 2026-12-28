import assert from 'node:assert/strict';
import { test } from 'node:test';
import { engines, mobile, inspectLayout, inspectAxe, stressText } from '../research/mobile.mjs';
import { fileApp } from '../research/file-app.mjs';
import { displayed } from '../research/cases/editions.mjs';
import { controls, choose, enter, tap, book, draft, original, fixed, first, revised } from '../research/cases/dictionary.mjs';

const app = 'examples/housewords/index.html';

async function open(t, engine, method = fileApp) {
  const browser = await engine.launch();
  t.after(() => browser.close());
  const {page, context, issues} = await method(browser, app, {width:320,height:568});
  t.after(async () => {
    await context.close();
    assert.deepEqual(issues,[]);
  });
  return {page, context, ui:controls(page)};
}

const selection = field => field.evaluate(el => [
  document.activeElement === el, el.selectionDirection, el.selectionEnd - el.selectionStart,
]);

async function fullyVisible(node) {
  return node.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight &&
      [r.top + 5, r.bottom - 5].every(y => el.contains(document.elementFromPoint(r.x+r.width/2,y)));
  });
}

async function inspect(page) {
  assert.equal((await inspectLayout(page)).overflow,0);
  const checks = await inspectAxe(page);
  assert.deepEqual(checks.violations,[]);
  assert.deepEqual(checks.incomplete,[]);
}

for (const [name, engine] of Object.entries(engines)) {
  test(name+' · 기록자만 보는 작업 목록과 역방향 선택을 다른 집의 정정 뒤에도 유지한다', async t => {
    const {page,ui} = await open(t,engine);
    await inspect(page);
    await choose(page,'21');
    await enter(ui.word,first.word);
    await page.keyboard.press('Tab');
    await page.keyboard.insertText(revised.sense);
    await page.waitForTimeout(350);
    assert.ok(await fullyVisible(ui.sense));
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    assert.deepEqual(await selection(ui.sense),[true,'backward',2]);
    await choose(page,'07');
    await enter(ui.sense,fixed.sense);
    await tap(ui.review);
    await tap(ui.toggle);
    await book(page,original,[first.word,'두부네',fixed.sense,'대조','초안','이어 쓰기','정정']);
    await inspect(page);
    await tap(ui.toggle);
    assert.equal(await page.locator('blockquote:visible,input:visible,textarea:visible').count(),0);
    assert.match(await ui.tab('07').innerText(),/대조 계속/);
    assert.match(await ui.tab('21').innerText(),/이어 쓰기/);
    assert.ok(await fullyVisible(ui.tab('24')));
    await inspect(page);
    await tap(ui.tab('07'));
    assert.match(await page.locator('#old').innerText(),/하나 남은 간식/);
    await tap(ui.publish);
    await book(page,[fixed,original[1]],['두부네',first.word]);
    await page.setViewportSize({width:900,height:660});
    await tap(ui.toggle);
    await draft(page,revised);
    assert.doesNotMatch(await displayed(page),/사전이 바뀌었습니다/);
    assert.deepEqual(await selection(ui.sense),[true,'backward',2]);
    await page.keyboard.press('Shift+ArrowLeft');
    assert.deepEqual(await selection(ui.sense),[true,'backward',3]);
    await tap(page.locator('#discard'));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    assert.deepEqual(await selection(ui.sense),[true,'backward',3]);
    await tap(page.locator('#discard'));
    await tap(page.locator('#forget'));
    assert.equal(await ui.sense.inputValue(),'');
    await tap(ui.toggle);
    await book(page,[fixed,original[1]],[first.word]);
  });

  test(name+' · 한 집을 수정한 다른 창의 공개본을 덮어쓰지 않고 다시 대조한다', async t => {
    const {page,context,ui} = await open(t,engine,mobile);
    await enter(ui.sense,fixed.sense);
    await tap(ui.review);
    const other = await context.newPage();
    other.setDefaultTimeout(3500);
    await other.goto(page.url());
    const elsewhere = controls(other);
    const alternate = {...fixed,sense:'접시 끝에 남은 간식은 나눠 준 사람 몫'};
    await enter(elsewhere.sense,alternate.sense);
    await tap(elsewhere.review);
    await tap(elsewhere.publish);
    await book(other,[alternate,original[1]]);
    await page.bringToFront();
    await page.locator('#retry').waitFor();
    await tap(ui.publish);
    assert.equal(await ui.entry.count(),0);
    await tap(page.locator('#retry'));
    await draft(page,fixed);
    assert.match(await displayed(page),/사전이 바뀌었습니다/);
    await tap(ui.review);
    assert.ok((await page.locator('#old').innerText()).includes(alternate.sense));
    await tap(ui.publish);
    await book(page,[fixed,original[1]],[alternate.sense]);
    await other.bringToFront();
    await other.locator('.definition').filter({hasText:fixed.sense}).waitFor();
    await book(other,[fixed,original[1]],[alternate.sense]);
  });
}
for (const [name, engine] of Object.entries(engines)) {
  test(name+' · 재로드에서 저장된 판이 누락될 때 마지막 판을 보여 주고 빈 초기화 쓰기를 하지 않는다', async t => {
    const {page,ui} = await open(t,engine,mobile);
    await enter(ui.sense,fixed.sense);
    await tap(ui.review);
    await tap(ui.publish);
    await book(page,[fixed,original[1]]);
    const before = await page.evaluate(() => Object.entries(localStorage));
    assert.equal(before.length,1);
    await page.addInitScript(() => {
      const read = Storage.prototype.getItem;
      const write = Storage.prototype.setItem;
      window.writes = 0;
      window.unavailable = true;
      Storage.prototype.getItem = function(...args) {
        if (this === localStorage && window.unavailable) return null;
        return read.apply(this,args);
      };
      Storage.prototype.setItem = function(...args) {
        if (this === localStorage) window.writes++;
        return write.apply(this,args);
      };
    });
    await page.reload();
    await book(page,[fixed,original[1]],[original[0].sense]);
    assert.match(await displayed(page),/마지막으로 확인한 판/);
    await choose(page,'21');
    await enter(ui.word,first.word);
    await enter(ui.sense,first.sense);
    await tap(ui.review);
    assert.equal(await ui.publish.count(),0);
    assert.equal(await page.evaluate(() => window.writes),0);
    await page.evaluate(() => { window.unavailable = false; });
    await tap(page.locator('#retry'));
    await draft(page,first);
    assert.deepEqual(await page.evaluate(() => Object.entries(localStorage)),before);
    await tap(ui.review);
    await tap(ui.publish);
    await book(page,[fixed,original[1],first]);
    assert.equal(await page.evaluate(() => window.writes),1);
  });

  test(name+' · 임시 저장 실패와 사전 발행 실패를 분리하고 줄바꿈과 원문을 보존한다', async t => {
    const {page,ui} = await open(t,engine);
    await choose(page,'21');
    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      window.fail = 'session';
      Storage.prototype.setItem = function(...args) {
        if ((this === localStorage ? 'local' : 'session') === window.fail) {
          throw new DOMException('No space','QuotaExceededError');
        }
        return write.apply(this,args);
      };
    });
    const edited = {...first,sense:'얘기를 멈추며\n\n“여기 <말핀> 하나 꽂아 두자.”\n다시 돌아올 자리.'};
    await enter(ui.word,edited.word);
    await enter(ui.sense,edited.sense);
    assert.match(await displayed(page),/임시 저장 실패/);
    await tap(ui.toggle);
    await book(page,original,[edited.word,'<말핀>','두부네']);
    await tap(ui.toggle);
    await draft(page,edited);
    await page.evaluate(() => { window.fail = 'local'; });
    await tap(ui.review);
    await tap(ui.publish);
    assert.equal(await ui.entry.count(),0);
    assert.ok(await fullyVisible(page.locator('#notice')));
    assert.equal(await page.evaluate(() => document.activeElement.id),'notice');
    assert.equal(await page.evaluate(() => localStorage.length),0);
    await page.evaluate(() => { window.fail = ''; });
    await tap(ui.publish);
    const definition = ui.entry.filter({hasText:edited.home}).locator('.definition');
    assert.equal(await definition.innerText(),edited.sense);
    await page.reload();
    if (!await ui.entry.count()) await tap(ui.toggle);
    assert.equal(await definition.innerText(),edited.sense);
    await definition.scrollIntoViewIfNeeded();
    assert.ok(await fullyVisible(definition));
    await choose(page,'21');
    await draft(page,edited);
  });

  test(name+' · 글자가 커져도 새로 연 집과 대조 단계의 초점이 실제 창 안에 온다', async t => {
    const {page,ui} = await open(t,engine);
    await stressText(page,2);
    await choose(page,'21');
    const source = page.locator('#home'), stage = page.locator('#stage');
    assert.equal(await page.evaluate(() => document.activeElement.id),'home');
    assert.ok(await fullyVisible(source),'selected house is not visible');
    await enter(ui.word,first.word);
    await enter(ui.sense,revised.sense);
    await tap(ui.review);
    assert.equal(await page.evaluate(() => document.activeElement.id),'stage');
    assert.ok(await fullyVisible(stage),'review heading is not visible');
    assert.equal((await inspectLayout(page)).overflow,0);
    await tap(page.locator('#revise'));
    await page.waitForTimeout(200);
    assert.ok(await fullyVisible(ui.sense));
    const jump = page.getByRole('button',{name:'21 두부네 · 집 고르기'});
    assert.ok(await fullyVisible(jump));
    await tap(jump);
    assert.ok(await fullyVisible(ui.tab('21')));
    assert.ok(await ui.tab('21').evaluate(el => el === document.activeElement));
    await tap(ui.tab('07'));
    assert.equal(await page.locator('#home').innerText(),'07 다람쥐집');
    assert.ok(await fullyVisible(source));
  });

  test(name+' · 작은 창과 글자 확대를 따로 점검하고 비어 있는 입력란으로 초점을 옮긴다', async t => {
    const {page,ui} = await open(t,engine);
    await choose(page,'24');
    await tap(ui.review);
    assert.equal(await page.evaluate(() => document.activeElement.id),'word');
    await enter(ui.word,'짝방');
    await tap(ui.review);
    assert.equal(await page.evaluate(() => document.activeElement.id),'gloss');
    await enter(ui.sense,'양말 한 짝이 기다리는 바구니');
    await page.setViewportSize({width:390,height:410});
    await page.waitForTimeout(250);
    assert.ok(await fullyVisible(ui.sense));
    assert.match(await page.locator('header').innerText(),/24 모과집/);
    await page.setViewportSize({width:320,height:568});
    await stressText(page,2);
    await tap(ui.sense);
    await page.waitForTimeout(250);
    assert.ok(await fullyVisible(ui.sense));
    assert.equal((await inspectLayout(page)).overflow,0);
    await tap(ui.review);
    assert.equal((await inspectLayout(page)).overflow,0);
    await tap(page.locator('#revise'));
    await page.waitForTimeout(250);
    assert.ok(await fullyVisible(ui.sense));
  });
}

for (const [name, engine] of Object.entries(engines)) {
  test(name+' · 다른 집을 열어 보기만 한 뒤에는 하나 남은 초안으로 돌아간다', async t => {
    const {page,ui} = await open(t,engine);
    await choose(page,'21');
    await enter(ui.word,first.word);
    await enter(ui.sense,first.sense);
    await choose(page,'17');
    await tap(ui.toggle);
    await book(page,original,[first.word]);
    await tap(ui.toggle);
    assert.equal(await page.locator('#home').innerText(),'21 두부네');
    await draft(page,first);
    assert.ok((await selection(ui.sense))[0]);
  });
}
for (const [name, engine] of Object.entries(engines)) {
  test(name+' · 같은 저장 안내를 반복 삽입하지 않고 발행한 마지막 풀이를 바로 보여 준다', async t => {
    const {page,ui} = await open(t,engine);
    const last = {id:'24', home:'모과집', word:'짝방', sense:'양말 한 짝을 넣어 두는 작은 바구니.'};
    for (const row of [first,last]) {
      await choose(page,row.id);
      await enter(ui.word,row.word);
      await tap(ui.sense);
      const observe = await page.evaluateHandle(() => {
        let repeats = 0;
        const observer = new MutationObserver(list => { repeats += list.length; });
        observer.observe(document.querySelector('#status'),{childList:true,characterData:true,subtree:true});
        return () => {observer.disconnect(); return repeats;};
      });
      for (const letter of row.sense) await page.keyboard.insertText(letter);
      const repeats = await observe.evaluate(stop => stop());
      await observe.dispose();
      await tap(ui.review);
      await tap(ui.publish);
      const entry = ui.entry.filter({hasText:row.home});
      const feedback = await entry.evaluate(el => el.contains(document.activeElement));
      assert.deepEqual({repeats,feedback,visible:await fullyVisible(entry.locator('.definition'))},
        {repeats:0,feedback:true,visible:true});
    }
    await book(page,[...original,first,last]);
    await tap(ui.toggle);
    await tap(ui.toggle);
    assert.ok(await fullyVisible(page.locator('#bookTitle')));
  });
}

for(const [name,engine] of Object.entries(engines)) {
  test(name+' · 세 사전의 첫 행에서만 제목이 사라지면 다른 행의 같은 단어로 통과할 수 없다',async t=>{
    const browser=await engine.launch();
    t.after(()=>browser.close());
    for(const source of ['runs/0004/before/out/index.html','runs/0004/after/out/index.html',app]) {
      const {page,context,issues}=await fileApp(browser,source,{width:320,height:568});
      try {
        const ui=controls(page);
        if (!await ui.entry.count()) await tap(ui.toggle);
        await ui.entry.first().waitFor();
        await book(page,original,[]);
        const title=ui.entry.first().locator('h3');
        for (const css of ['display:none','visibility:hidden','opacity:0']) {
          await title.evaluate((el,css)=>el.style.cssText=css,css);
          assert.ok((await displayed(page)).includes(original[0].word));
          await assert.rejects(book(page,original,[]),/unrendered publication field/);
        }
        await title.evaluate(el=>el.removeAttribute('style'));
        await book(page,original,[]);
        assert.deepEqual(issues,[]);
      } finally {await context.close();}
    }
  });
}
