import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspectWeb } from '../draft/design-app-flows/scripts/inspect-web.mjs';
import { engines, mobile, inspectAxe, inspectLayout, stressText } from '../research/mobile.mjs';

const source = 'examples/teum/index.html';

async function repeatTarget(page,x,y) {
  const {controls:[item]} = await page.evaluate(inspectWeb,{
    selector:'button[aria-label="도면 확인 종료 1분 늦추기"]', point:[x,y],
  });
  assert.equal(item.center,'hit');
  return item.point;
}

async function settled(page) {
  await page.evaluate(() => document.fonts.ready.then(() =>
    new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))));
}

async function onScreen(item) {
  const result = await item.evaluate(el => {
    const {x,y,width:w,height:h} = el.getBoundingClientRect();
    return [document.activeElement === el, x >= 0 && y >= 0 && x+w <= innerWidth && y+h <= innerHeight,
      el.contains(document.elementFromPoint(x+w/2, y+h/2))];
  });
  assert.deepEqual(result, [true,true,true]);
}

async function times(page, a, b, reading = false) {
  const data = await page.locator(reading ? '.times:visible time' : '.value:visible time')
    .evaluateAll(nodes => nodes.map(el => [el.textContent, el.dateTime]));
  assert.deepEqual(data, (reading ? ['13:50',a,b,'14:30'] : [a,b]).map(value => [value,value]));
}

// Read back a screenshot from the browser. The DOM coordinates alone do not prove it was painted.
async function measure(page, end, start) {
  const plot = page.locator('.drawing');
  const png = (await plot.screenshot()).toString('base64');
  const data = await page.evaluate(async base64 => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + base64;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const read = y => {
      const bytes = ctx.getImageData(0, Math.round(image.height * y/140), image.width, 1).data;
      return Array.from({length:image.width},(_,i) => {
        const [r,g,b] = bytes.slice(i*4,i*4+3);
        return b > r+42 && b > g+30 ? 'a' : r > b+50 && r > g+45 ? 'b' : '.';
      }).join('');
    };
    return {top:read(24), bottom:read(118), width:image.width};
  }, png);
  const {top,bottom,width} = data;
  const x = minute => width * minute / 40;
  assert.ok(Math.abs(top.lastIndexOf('a') + 1 - x(end)) <= 3, JSON.stringify(data));
  assert.ok(Math.abs(bottom.indexOf('b') - x(start)) <= 3, JSON.stringify(data));
  assert.ok(!top.slice(2, Math.floor(x(end))-2).includes('.'));
  assert.ok(!bottom.slice(Math.ceil(x(start))+2, -2).includes('.'));
}

for (const [name,engine] of Object.entries(engines)) {
  test(name + ' · 틈', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    await t.test('오류 대조 • 제목 줄만 늘어나도 요소를 다시 찾아 누르는 검사는 통과한다', async () => {
      for (const locateAgain of [true,false]) {
        const {page,context} = await mobile(browser,source,{width:360,height:640});
        await page.addStyleTag({content:'.headline .reserve{display:none}.headline{overflow-anchor:auto}'});
        await stressText(page,1.3);
        await settled(page);
        const plus = page.getByRole('button',{name:'도면 확인 종료 1분 늦추기'});
        const before = await plus.boundingBox();
        const tap = () => page.touchscreen.tap(before.x+before.width/2,before.y+before.height/2);
        await tap();
        await page.waitForTimeout(300);
        assert.ok((await plus.boundingBox()).y-before.y > before.height);
        assert.equal(await repeatTarget(page,before.x+before.width/2,before.y+before.height/2),'miss');
        if (locateAgain) await plus.tap();
        else await tap();
        await times(page,locateAgain ? '14:01' : '14:00','14:00');
        await context.close();
      }
    });
    await t.test('버튼을 다시 찾지 않고 같은 자리에서 두 번 누른다', async () => {
      for (const [width,height,scales] of [[320,568,[1,1.2,1.5,2]], [360,640,[1.25,1.3,2]], [390,844,[1.3,1.5]]]) {
        for (const factor of scales) {
          const {page,context,issues} = await mobile(browser,source,{width,height});
          await stressText(page,factor);
          await settled(page);
          const plus = page.getByRole('button',{name:'도면 확인 종료 1분 늦추기'});
          await plus.evaluate(el => el.scrollIntoView({block:'center'}));
          const box = await plus.boundingBox();
          const x = box.x + box.width/2, y = box.y + box.height/2;
          assert.ok(box.width >= 44 && box.height >= 44);
          for (const [at, text] of [['14:00','바로 이어져요'],['14:01','1분 겹쳐요']]) {
            await page.touchscreen.tap(x,y);
            await page.waitForTimeout(300);
            await times(page,at,'14:00');
            assert.equal((await page.locator('h1').innerText()).replace(/\s+/g,' '), text);
            assert.equal(await repeatTarget(page,x,y),'hit');
            const here = await plus.boundingBox();
            assert.ok(Math.abs(here.x-box.x) < 1 && Math.abs(here.y-box.y) < 1,
              JSON.stringify({width,height,factor,box,here}));
          }
          const top = () => page.locator('.drawing').evaluate(el => el.getBoundingClientRect().top + scrollY);
          const start = await top();
          await page.getByRole('button',{name:'시간표만 보기'}).tap();
          assert.ok(Math.abs((await top())-start) < 1);
          await times(page,'14:01','14:00',true);
          await onScreen(page.locator('h1'));
          assert.equal(await page.getByRole('button').count(),1);
          await page.keyboard.press('Escape');
          await onScreen(plus);
          await page.keyboard.press('Enter');
          await times(page,'14:02','14:00');
          await page.getByRole('button',{name:'원래대로'}).tap();
          await times(page,'13:59','14:00');
          await page.getByRole('button',{name:'되돌리기'}).tap();
          await times(page,'14:02','14:00');
          assert.deepEqual(await inspectLayout(page),{width,overflow:0,clipped:[],small:[],covered:[]});
          assert.deepEqual(issues,[]);
          await context.close();
        }
      }
    });
    await t.test('양쪽 시간과 그려진 막대의 끝, 보기·편집 전환 및 회전', async () => {
      const {page,context,issues} = await mobile(browser,source);
      const plus = page.getByRole('button',{name:'도면 확인 종료 1분 늦추기'});
      const move = page.getByRole('button',{name:'현장 실측 시작 1분 늦추기'});
      assert.deepEqual((await inspectAxe(page)).violations,[]);
      for (const [a,b] of [[9,10],[10,10],[11,10],[11,11]]) {
        if (b === 11) await move.tap();
        else if (a !== 9) await plus.tap();
        await measure(page,a,b);
      }
      await page.setViewportSize({width:1024,height:650});
      await measure(page,11,11);
      await page.getByRole('button',{name:'시간표만 보기'}).tap();
      await times(page,'14:01','14:01',true);
      assert.deepEqual((await inspectAxe(page)).violations,[]);
      await page.setViewportSize({width:320,height:568});
      await page.getByRole('button',{name:'시간 조정하기'}).tap();
      await onScreen(move);
      await times(page,'14:01','14:01');
      await measure(page,11,11);
      assert.deepEqual(issues,[]);
      await context.close();
    });
    await t.test('파일에서 열고 두 시각의 모든 조합을 데이터로 대조한다', async () => {
      const page = await browser.newPage({viewport:{width:320,height:568}});
      await page.goto(pathToFileURL(resolve(source)).href);
      const checked = await page.evaluate(() => {
        const buttons = document.querySelectorAll('.stepper button');
        const a = document.getElementById('bar-a'), b = document.getElementById('bar-b');
        const label = document.querySelector('h1');
        const expectTime = i => new Date((830+i) * 60000).toISOString().slice(11,16);
        const check = ok => { if (!ok) throw new Error('Mismatch ' + count); };
        let count = 0;
        for (const pos of [0,2]) for (let i=0; i<12; i++) buttons[pos].click();
        for (let i=1; i<=39; i++) {
          for (let k=1; k<=39; k++) {
            const j = i%2 === 1 ? k : 40-k;
            check(document.querySelectorAll('.value time')[0].dateTime === expectTime(i));
            check(document.querySelectorAll('.value time')[1].dateTime === expectTime(j));
            check(+a.getAttribute('width') === 10*i);
            check(+b.getAttribute('x') === 10*j && +b.getAttribute('width') === 10*(40-j));
            check(+document.querySelector('#between').getAttribute('width') === 10*Math.abs(j-i));
            check(label.querySelector('.num').textContent === String(Math.abs(i-j)));
            check(label.querySelector('.quantity').hidden === (i===j));
            check(label.querySelector('.state').textContent.trim() ===
              (i===j ? '바로 이어져요' : i>j ? '겹쳐요' : '비어요'));
            [i===1,i===39,j===1,j===39].forEach((blocked,n) =>
              check(buttons[n].getAttribute('aria-disabled') === String(blocked)));
            count++;
            if (k < 39) buttons[i%2 === 1 ? 3 : 2].click();
          }
          buttons[1].click();
        }
        buttons[3].click();
        return count;
      });
      assert.equal(checked,1521);
      await times(page,'14:29','14:29');
      await page.close();
    });
  });
}
