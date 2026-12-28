import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cardFrames, shownAfterKey, verifyLayout } from '../research/cases/lineup-window.mjs';
import { engines, mobile, inspectAxe, stressText } from '../research/mobile.mjs';

const target = 'examples/soriseom/index.html';
const views = ['one','two'];
const programs = [
  '파도 수집가, 16:00–17:00, 여울 무대',
  '초록의 밤, 16:30–17:20, 돌담 무대',
  '소금 정원, 17:20–18:20, 여울 무대',
  '붉은 공전, 17:50–18:50, 돌담 무대',
  '긴 메아리, 18:40–19:40, 여울 무대',
  '달의 안쪽, 19:00–20:00, 돌담 무대',
];

async function navigate(page, view) {
  await page.goto('https://app.test/#' + view);
  await ready(page, view);
}
async function ready(page, view) {
  await page.locator('nav a[href="#'+view+'"][aria-current="page"]').waitFor();
  await page.locator(view === 'one' ? '.schedule' : '.gallery').waitFor();
  await page.evaluate(async () => { await document.fonts.ready; });
}
async function verifySelection(page, indices) {
  const picked = page.locator('.event[aria-pressed=true]');
  assert.deepEqual(await picked.evaluateAll(nodes => nodes.map(n => Number(n.dataset.index))), indices);
  assert.equal(await page.locator('#count').textContent(), String(indices.length));
  assert.equal(await page.locator('#clear').isDisabled(), !indices.length);
}
// The fixed header and footer are outside the scroller. Check each previously hidden
// label only when its text is in view and axe actually evaluates the same DOM node.
async function verifyContrast(page) {
  const audit = await inspectAxe(page);
  assert.deepEqual(audit.violations,[]);
  if (!audit.incomplete.length) return;
  assert.deepEqual(audit.incomplete.map(rule => rule.id),['color-contrast']);
  const results = await page.evaluate(async () => {
    const root = document.querySelector('main');
    const before = root.scrollTop;
    const contrast = () => window.axe.run(document,{runOnly:['color-contrast'],elementRef:true});
    const cases = (await contrast()).incomplete.flatMap(rule => rule.nodes.map(n => n.element));
    const reviewed = [];
    for (const el of cases) {
      if (!root.contains(el)) throw new Error('Unexpected contrast case');
      el.scrollIntoView({block:'center'});
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const area = root.getBoundingClientRect();
      const text = Array.from(el.childNodes).find(n => n.nodeType === 3 && n.textContent.trim());
      const range = document.createRange();
      range.selectNodeContents(text);
      const rect = range.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
      if (!el.contains(hit) || rect.y < area.y || rect.bottom > area.bottom)
        throw new Error('Text obscured after scroll');
      const result = await contrast();
      const match = result.passes.flatMap(rule => rule.nodes).find(n => n.element === el);
      reviewed.push(match?.any[0]?.data?.contrastRatio ?? null);
    }
    root.scrollTop = before;
    return reviewed;
  });
  assert.equal(results.length,audit.incomplete[0].count);
  assert.ok(results.length && results.every(value => value >= 4.5),JSON.stringify(results));
}

async function verifyData(page) {
  const data = await page.locator('.event').evaluateAll(nodes => nodes.map(n => ({
    name:n.getAttribute('aria-label'), art:n.querySelector('.art').outerHTML.replace(/grain-\d+/g,'grain'),
  })));
  assert.deepEqual(data.map(item=>item.name), programs);
  const descriptions = await page.locator('.event').evaluateAll(cards =>
    cards.map(el => el.getAttribute('aria-description')));
  assert.ok(descriptions.every(value => value?.startsWith('포스터 그림')));
  assert.equal(new Set(descriptions).size,6);
  const prints = data.map(item=>createHash('sha256').update(item.art).digest('hex'));
  assert.equal(new Set(prints).size,6);
  return prints;
}
async function geometry(page, view) {
  if(view === 'one') {
    const actual = await page.locator('.schedule').evaluate(chart => {
      const {top, height, left, width} = chart.getBoundingClientRect();
      return [...chart.querySelectorAll('.event')].map(node => {
        const r = node.getBoundingClientRect();
        return [Math.round((r.top-top)/height*240), Math.round((r.bottom-top)/height*240),
          Number(r.left >= left+width/2)];
      });
    });
    assert.deepEqual(actual,[[0,60,0],[30,80,1],[80,140,0],[110,170,1],[160,220,0],[180,240,1]]);
  } else {
    const sizes = await page.locator('.art').evaluateAll(arts => arts.map(n => {
      const {width,height} = n.getBoundingClientRect();
      return Math.round(width)+'x'+Math.round(height);
    }));
    assert.equal(new Set(sizes).size,1);
  }
}
async function exercise(page, view) {
  const tap = n => page.getByRole('button',{name:programs[n], exact:true}).tap();
  await tap(0);
  await verifySelection(page,[0]);
  await tap(1);
  await verifySelection(page,[0,1]);
  await tap(4);
  await verifySelection(page,[0,1]);
  assert.match(await page.locator('#notice').textContent(),/다시 눌러/);
  const notice = await page.locator('#notice').boundingBox();
  assert.ok(notice.y >= 0 && notice.y + notice.height <= page.viewportSize().height);
  await tap(1);
  await verifySelection(page,[0]);
  await tap(2);
  await verifySelection(page,[0,2]);
  assert.equal(await page.locator('#notice').textContent(),'');
  const next = view==='one' ? 'two' : 'one';
  await page.locator('nav a[href="#'+next+'"]').tap();
  await ready(page,next);
  await verifySelection(page,[0,2]);
  await page.locator('nav a[href="#'+view+'"]').tap();
  await ready(page,view);
  await verifySelection(page,[0,2]);
  await page.getByRole('button',{name:'모두 해제'}).tap();
  await verifySelection(page,[]);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.index),'2');
  await tap(3);
  await tap(5);
  await verifySelection(page,[3,5]);
  await tap(3);
  await tap(5);
  await verifySelection(page,[]);
}

async function visibleCard(page, index, keyboard = false) {
  const card = page.locator('.event').nth(index);
  if (keyboard) {
    const frames = await cardFrames(card);
    assert.ok(shownAfterKey(frames), JSON.stringify({index,frames}));
    return;
  }
  await card.evaluate(el => el.scrollIntoView({block:'center'}));
  const visible = await card.evaluate(el => {
    const r = el.getBoundingClientRect(), area = el.closest('main').getBoundingClientRect();
    const x = r.left + r.width / 2;
    const top = Math.max(r.top,area.top), bottom = Math.min(r.bottom,area.bottom);
    const label = el.querySelector('.name').getBoundingClientRect();
    return {
      center: bottom-top > 40 && el.contains(document.elementFromPoint(x,(top+bottom)/2)),
      label: label.bottom > area.top && label.top < area.bottom,
      focused: document.activeElement === el,
    };
  });
  assert.ok(visible.center && visible.label,
    JSON.stringify({index,keyboard,visible}));
}

for (const [name,engine] of Object.entries(engines)) {
  test(name + ' · 소리섬', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    await t.test('여섯 공연의 배치와 그림, 보기 왕복과 선택 제한', async () => {
      let prints;
      for (const [width,height] of [[390,844],[320,568],[375,667],[430,932]]) {
        for (const view of views) {
          const {context,page,issues} = await mobile(browser,target,{width,height,reducedMotion:'reduce'});
          await navigate(page,view);
          await verifySelection(page,[]);
          await verifyLayout(page,width,height >= 844);
          await geometry(page,view);
          const fingerprint = await verifyData(page);
          if (!prints) prints=fingerprint;
          assert.deepEqual(fingerprint,prints);
          await verifyContrast(page);
          for (let i=0; i<6; i++) await visibleCard(page,i);
          await exercise(page,view);
          assert.deepEqual(issues,[]);
          await context.close();
        }
      }
    });
    await t.test('관찰에서 짚은 원을 눌러 선택한 두 편과 해제 후 초점을 확인한다', async () => {
      for (const view of views) {
        const {context,page,issues} = await mobile(browser,target,{width:390,height:844,reducedMotion:'reduce'});
        await navigate(page,view);
        for (const index of [0,3]) {
          for (const choice of [2,index]) {
            const r = await page.locator('.event .select').nth(choice).boundingBox();
            await page.touchscreen.tap(r.x + r.width/2, r.y + r.height/2);
          }
          await verifySelection(page,[index,2].sort());
          await page.locator('#clear').focus();
          await page.keyboard.press('Enter');
          await verifySelection(page,[]);
          await visibleCard(page,index,true);
        }
        assert.deepEqual(issues,[]);
        await context.close();
      }
    });
    await t.test('두 공연을 앞뒤 순서로 선택한 경우와 보기 전환 뒤의 시간 간격', async () => {
      const {context,page,issues} = await mobile(browser,target,{width:320,height:568,reducedMotion:'reduce'});
      const expected = [[-30,20,50,100,120],[0,30,80,100],[-30,20,40],[-10,10],[-40]];
      await navigate(page,'one');
      const relation = page.locator('.picks strong');
      for (const [a,tail] of expected.entries()) {
        for (const [offset,minutes] of tail.entries()) {
          const b = a + 1 + offset;
          const answer = minutes === 0 ? '바로 이어짐' : Math.abs(minutes) + (minutes<0 ? '분 겹침':'분 여유');
          for (const order of [[a,b],[b,a]]) {
            for (const at of order) await page.locator('.event').nth(at).tap();
            await verifySelection(page,[a,b]);
            assert.equal(await relation.innerText(),answer);
            await page.locator('#clear').tap();
            await visibleCard(page,order[1],true);
          }
        }
      }
      await page.evaluate(() => document.documentElement.style.fontSize='200%');
      for (const i of [1,2]) await page.locator('.event').nth(i).tap();
      assert.equal(await relation.innerText(),'바로 이어짐');
      await page.getByRole('link',{name:'포스터'}).tap();
      await ready(page,'two');
      await verifySelection(page,[1,2]);
      await verifyLayout(page,320,false);
      assert.equal(await relation.textContent(),'선택한 공연');
      await page.getByRole('link',{name:'시간표'}).tap();
      await ready(page,'one');
      await verifyLayout(page,320,false);
      await verifySelection(page,[1,2]);
      assert.equal(await relation.innerText(),'바로 이어짐');
      assert.deepEqual(issues,[]);
      await context.close();
    });
    await t.test('글자 크기와 폭을 바꾸고 선택·입력 위치를 별도로 대조한다', async () => {
      for (const [width,height,scale] of [[320,568,1.3],[320,568,2],[390,844,2],[768,480,1.5]]) {
        for (const view of views) {
          const {context,page,issues} = await mobile(browser,target,{width,height,reducedMotion:'reduce'});
          await navigate(page,view);
          await stressText(page,scale);
          await verifyLayout(page,width,false);
          if (width < 400 && view === 'one')
            assert.equal(await page.locator('.schedule .tag:visible').count(),6);
          const first = page.locator('.event').first();
          await first.focus();
          await page.keyboard.press('Space');
          await verifySelection(page,[0]);
          for (let i=0; i<6; i++) {
            if (i) await page.keyboard.press('Tab');
            await visibleCard(page,i,true);
          }
          await page.keyboard.press('Enter');
          await verifySelection(page,[0,5]);
          await visibleCard(page,5,true);
          await page.locator('.event').nth(1).tap();
          await verifySelection(page,[0,5]);
          const notice = await page.locator('#notice').boundingBox();
          assert.ok(notice.y>0 && notice.y+notice.height<=height);
          await page.locator('#clear').tap();
          await verifySelection(page,[]);
          await visibleCard(page,5,true);
          assert.deepEqual(issues,[]);
          await context.close();
        }
      }
    });
    await t.test('초점을 옮긴 뒤 확대하거나 눕혀도 보고 있는 공연을 선택한다',async()=>{
      for (const [width,height,factor,turn] of [[390,844,1.3,false],[390,844,2,false],
             [320,568,2,true],[390,844,2,true]]) for (const view of views) {
        const {context,page,issues}=await mobile(browser,target,{width,height,reducedMotion:'reduce'});
        try {
          await navigate(page,view);
          if (turn) await stressText(page,factor);
          await page.locator('.event').first().focus();
          await page.keyboard.press('Space');
          for (let i=1;i<=4;++i) await page.keyboard.press('Tab');
          await visibleCard(page,4,true);
          if (turn) await page.setViewportSize({width:height,height:width});
          else await stressText(page,factor);
          await visibleCard(page,4,true);
          await page.keyboard.press('Enter');
          await verifySelection(page,[0,4]);
          await visibleCard(page,4,true);
          await page.keyboard.press('Tab');
          await visibleCard(page,5,true);
          await page.keyboard.press('Enter');
          await verifySelection(page,[0,4]);
          await visibleCard(page,5,true);
          const notice=await page.locator('#notice').boundingBox();
          assert.ok(notice.height && notice.y+notice.height<=page.viewportSize().height+.5);
          assert.deepEqual(issues,[]);
        } finally {await context.close();}
      }
    });
    await t.test('화면 밖의 초점과 가림, 잘못된 공연을 선택한 경우를 구별한다',async()=>{
      for (const cause of ['moved','covered','redirected']) {
        const {context,page,issues}=await mobile(browser,target,{width:390,height:844,reducedMotion:'reduce'});
        try {
          await navigate(page,'two');
          const cards=page.locator('.event');
          await cards.first().focus();
          await page.keyboard.press('Space');
          for (let i=1;i<=4;++i) await page.keyboard.press('Tab');
          await visibleCard(page,4,true);
          const targetCard=cards.nth(4);
          if (cause==='moved') await targetCard.evaluate(el=>el.style.transform='translateY(-300vh)');
          else if (cause==='covered') await page.evaluate(()=>{
            const cover=document.createElement('div');
            cover.style.cssText='position:fixed;inset:0;background:white;z-index:100';
            document.body.append(cover);
          });
          else await cards.nth(3).focus();
          const frames=await cardFrames(targetCard);
          assert.equal(shownAfterKey(frames),false);
          for (const f of frames) {
            assert.equal(f.focus,cause!=='redirected');
            if (cause!=='redirected') assert.ok(!f.center && !f.title);
          }
          await page.keyboard.press('Enter');
          await verifySelection(page,[0,cause==='redirected'?3:4]);
          assert.deepEqual(issues,[]);
        } finally {await context.close();}
      }
    });
  });
}
