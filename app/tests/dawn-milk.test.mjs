/** Check visible items and the opened bag separately, without reading the app's model. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { engines } from '../research/mobile.mjs';
import { fileApp } from '../research/file-app.mjs';
import { touch } from '../research/touch.mjs';

const app = 'examples/dawn-milk/index.html';

const goods = [
  ['저지방 우유','900 mL','팩'], ['저지방 멸균우유','900 mL','팩'],
  ['무유당 우유','900 mL','팩'], ['딸기우유','200 mL','팩'],
  ['플레인 요거트','90 g','개'], ['딸기 요거트','90 g','개']
];
const initial = [2,1,2,3,2,2];
const empty = [0,0,0,0,0,0];
const total = quantities => quantities.reduce((a,b)=>a+b,0);
const item = i => '#stock li:nth-child('+(i+1)+') ';
const pack = i => item(i)+'.pack';
const change = i => item(i)+'.qty';

async function center(page, selector, scroll=true) {
  const node = page.locator(selector);
  if (scroll) await node.scrollIntoViewIfNeeded();
  const {x,y,width,height} = await node.boundingBox();
  const point = [Math.round(x+width/2),Math.round(y+height/2)];
  assert.ok(await node.evaluate((el,p)=>el.contains(document.elementFromPoint(...p)),point),selector);
  return point;
}
async function tap(page,...selectors) {
  for (const selector of selectors) {
    await page.touchscreen.tap(...await center(page,selector));
  }
}
async function verifyList(page,plan,bag) {
  const rows = await page.locator('#stock li').evaluateAll(items=>items.map(row=>
    ['.title','.caption','.qty','.pack'].map(s=>row.querySelector(s).textContent.trim())));
  assert.deepEqual(rows,goods.map(([name,vol,unit],i)=>{
    const n = bag[i], d = plan[i]-n;
    const command = !n ? '담기' : !d ? '담기 취소' : Math.abs(d)+unit+(d>0 ? ' 추가' : ' 덜기');
    return [name, vol+(n ? ' · '+n+unit+' 담음' : ''),plan[i]+unit,command];
  }));
  const status = plan.every((q,i)=>q===bag[i]) ? '모두 담았어요' :
    total(plan)===total(bag) ? '수량이 달라요' : total(bag)+' / '+total(plan)+'개';
  assert.equal(await page.locator('.summary').innerText(),status);
}

async function verifyBag(page,plan,bag) {
  await verifyList(page,plan,bag);
  await tap(page,'#open');
  assert.equal(await page.locator('#bag-title').innerText(),'내 가방 · '+total(bag)+'개');
  const actual = await page.locator('#inside section').evaluateAll(groups=>groups.map(s=>({
    title:s.querySelector('h3').textContent,
    lines:[...s.querySelectorAll('li')].map(li=>li.textContent.trim().replace(/\s+/g,' '))
  })));
  const groups = {'수량 확인':[],'계획대로 담음':[],'아직 안 담음':[]};
  goods.forEach(([name,vol,unit],i)=>{
    const n = bag[i], d = plan[i]-n;
    const title = !n ? '아직 안 담음' : d ? '수량 확인' : '계획대로 담음';
    let line = name+' '+vol+' · 계획 '+plan[i]+unit+' '+(n ? n+unit+' 담음' : '안 담음');
    if (n && d) line += ' '+Math.abs(d)+unit+(d>0 ? ' 부족' : ' 많음');
    groups[title].push(line);
  });
  assert.deepEqual(actual,Object.entries(groups).filter(([,a])=>a.length)
    .map(([title,lines])=>({title:title+' '+lines.length+'가지',lines})));
  const explain = groups['수량 확인'].length && total(plan)===total(bag);
  assert.deepEqual(await page.locator('#inside p').allInnerTexts(),explain?['합계는 같아도 품목별 수량이 달라요.']:[]);
  await tap(page,'#close');
  await verifyList(page,plan,bag);
}

async function histories(page) {
  const plan = [...initial], bag = [...empty];
  await verifyBag(page,plan,bag);
  const memory = [];
  const mark = i => memory.push({plan:plan.slice(),bag:bag.slice(),i});
  async function put(i) {
    mark(i);
    await tap(page,pack(i));
    bag[i] = plan[i]===bag[i] ? 0 : plan[i];
  }
  async function edit(i,delta,save=true) {
    if (save) mark(i);
    await tap(page,change(i),delta>0 ? '#more' : '#less');
    const unit = goods[i][2];
    assert.equal(await page.locator('#future').textContent(),plan[i]+unit+' → '+(plan[i]+delta)+unit);
    assert.equal(await page.locator('#actual').textContent(),bag[i]+unit);
    if (!save) await page.keyboard.press('Control+z');
    await tap(page,save ? '#save' : '#cancel');
    if (save) plan[i] += delta;
    await verifyList(page,plan,bag);
  }
  await put(1);
  await put(5);
  await verifyBag(page,plan,bag);
  await edit(5,-1);
  await verifyBag(page,plan,bag);
  for (const i of [0,2,3,4]) await put(i);
  await edit(1,1);
  await verifyBag(page,plan,bag);
  await put(1);
  await put(5);
  await verifyBag(page,plan,bag);
  await put(1);
  await edit(2,1,false);
  await verifyBag(page,plan,bag);
  while (memory.length) {
    const old = memory.pop();
    if (memory.length % 2) await tap(page,'#undo');
    else await page.keyboard.press('Control+z');
    assert.equal(await page.locator(item(old.i)+'.product').evaluate(n=>n.parentElement.classList.contains('restored')),true);
    await verifyBag(page,old.plan,old.bag);
  }
  assert.equal(await page.locator('#undo').getAttribute('aria-disabled'),'true');
  await tap(page,'#undo');
  await page.keyboard.press('Control+z');
  await verifyBag(page,initial,empty);
  await tap(page,pack(2));
  await verifyBag(page,initial,[0,0,2,0,0,0]);
}

async function sameTotal(page) {
  for (const i of [0,1,2,3,4,5]) await tap(page,pack(i));
  await verifyList(page,initial,initial);
  await tap(page,change(0),'#less','#save',change(1),'#more','#save');
  const swapped = [1,2,2,3,2,2];
  await verifyBag(page,swapped,initial);
  await tap(page,pack(0));
  await verifyBag(page,swapped,[1,1,2,3,2,2]);
  await tap(page,pack(1));
  await verifyBag(page,swapped,swapped);
  await tap(page,pack(0));
  await verifyBag(page,swapped,[0,2,2,3,2,2]);
  await tap(page,'#undo');
  await verifyBag(page,swapped,swapped);
}

async function editing(page) {
  const press = key => page.keyboard.press(key);
  const focus = selector => page.locator(selector).evaluate(n=>n===document.activeElement);
  await tap(page,change(0),'#more');
  for (const next of ['#less','#edit .scroller','#save']) {
    await press('Shift+Tab');
    assert.ok(await focus(next),next);
  }
  await press('Enter');
  await verifyList(page,[3,1,2,3,2,2],empty);
  await tap(page,change(0));
  assert.ok(await focus('#edit .scroller'));
  await press('Tab');
  for (let i=0; i<3; i++) await press('Enter');
  assert.ok(await focus('#less'));
  assert.equal(await page.locator('#quantity').innerText(),'1팩');
  await press('Tab');
  for (let i=0; i<10; i++) await press('Enter');
  assert.ok(await focus('#more'));
  assert.equal(await page.locator('#quantity').innerText(),'9팩');
  await press('Tab');
  assert.ok(await focus('#cancel'));
  await press('Tab');
  assert.ok(await focus('#save'));
  await press('Enter');
  await verifyList(page,[9,1,2,3,2,2],empty);
  await tap(page,change(1),'#more');
  await press('Escape');
  await tap(page,pack(0),pack(1));
  await verifyBag(page,[9,1,2,3,2,2],[9,1,0,0,0,0]);
}

async function offscreen(page) {
  const keys = page.keyboard;
  for (const mode of ['Enter','Space','held']) {
    await page.locator(pack(0)).focus();
    if (mode === 'held') await keys.down('Space');
    await keys.press('PageDown');
    await page.waitForFunction(selector=>{
      const rect = s => document.querySelector(s).getBoundingClientRect();
      return rect(selector).bottom < rect('main').top;
    },pack(0));
    // Wait until inertial scrolling settles before testing a stationary keypress.
    await page.waitForTimeout(350);
    if (mode === 'held') await keys.up('Space');
    else await keys.press(mode);
    await verifyList(page,initial,empty);
    await center(page,pack(0),false);
    await keys.down('Enter');
    await keys.down('Enter');
    await keys.up('Enter');
    await verifyList(page,initial,[2,0,0,0,0,0]);
    await keys.press('Enter');
    await verifyList(page,initial,empty);
  }
}

async function interrupted(page, method) {
  for (const scenario of ['same','other','undo']) {
    await page.reload();
    const back = scenario === 'undo';
    const same = scenario === 'same';
    const selector = back ? '#undo' : pack(1);
    if (back) await tap(page,pack(0),pack(2));
    else await tap(page,pack(same?1:0));
    const point = await center(page,selector);
    const undo = () => page.keyboard.press('Control+z');
    if (method === 'mouse') {
      await page.mouse.move(...point);
      await page.mouse.down();
      await undo();
      await page.mouse.up();
    } else if (method === 'key') {
      await page.locator(selector).focus();
      await page.keyboard.down('Space');
      await undo();
      await page.keyboard.up('Space');
    } else {
      await touch(page,[point],{
        stationary:true, holdMs:80, settleMs:180, recordEvents:false, onPoint:undo,
      });
    }
    const second = [0,1,0,0,0,0];
    await verifyList(page,initial,back?[2,0,0,0,0,0]:same?empty:second);
    if (method === 'key') await page.keyboard.press('Space');
    else await page.touchscreen.tap(...point);
    await verifyBag(page,initial,same?second:empty);
  }
}

// WebKit did not click in the uninterrupted stationary-contact control.
// Keep its normal taps, mouse and keyboard paths, without counting that case as a pass.
async function closedLayer(page) {
  const point = await center(page,pack(1));
  const hold = onPoint => touch(page,[point],{
    stationary:true, holdMs:80, settleMs:310, recordEvents:false, onPoint,
  });
  const one = [0,1,0,0,0,0];
  await hold();
  await verifyList(page,initial,one);
  for (const opener of ['#open',change(0)]) {
    await tap(page,opener);
    await hold(async()=>{
      await page.keyboard.press('Escape');
      await page.waitForTimeout(50);
    });
    assert.equal(await page.locator('dialog[open]').count(),0);
    await verifyList(page,initial,opener==='#open'?one:empty);
    await page.touchscreen.tap(...point);
    await verifyBag(page,initial,opener==='#open'?empty:one);
  }
}

async function returnTrip(page) {
  await tap(page,pack(1),change(1),'#more','#save',pack(3),pack(5),'#open');
  await page.setViewportSize({width:568,height:320});
  await page.evaluate(()=>document.documentElement.style.fontSize='200%');
  const plan = [2,2,2,3,2,2];
  await tap(page,'#close');
  await verifyList(page,plan,[0,1,0,3,0,2]);
  const canRead = await page.evaluate(()=>{
    const view = document.querySelector('main').getBoundingClientRect();
    return [...document.querySelectorAll('#stock li')].slice(0,2).map(row=>
      ['.title','.caption','.qty','.pack'].every(s=>{
        const r = row.querySelector(s).getBoundingClientRect();
        return r.top>=view.top-1 && r.bottom<=view.bottom+1 && r.right<=view.right && r.left>=view.left;
      })
    );
  });
  assert.deepEqual(canRead,[true,true]);
  const point = await center(page,pack(1),false);
  await page.touchscreen.tap(...point);
  await verifyBag(page,plan,[0,2,0,3,0,2]);
  await tap(page,'#undo');
  await verifyBag(page,plan,[0,1,0,3,0,2]);
}

async function revised(page) {
  await tap(page,pack(0),change(0),'#less','#save','#open');
  await page.setViewportSize({width:568,height:320});
  await page.evaluate(()=>document.documentElement.style.fontSize='200%');
  await tap(page,'#close',change(0),'#more');
  assert.ok(await page.getByRole('dialog',{name:'저지방 우유'}).isVisible());
  for(const edge of [false,true]){
    if(edge) await page.locator('#edit .scroller').evaluate(n=>n.scrollTop=n.scrollHeight);
    assert.equal(await page.locator('#current-name').innerText(),'저지방 우유');
    assert.equal(await page.locator('#current-size').innerText(),'900 mL');
    assert.equal(await page.locator('#future').innerText(),'1팩 → 2팩');
    assert.equal(await page.locator('#actual').innerText(),'2팩');
    const visible = await page.evaluate(()=>{
      const region = document.querySelector('#edit .scroller').getBoundingClientRect();
      const seen = s=>{
        const el=document.querySelector(s), r=el.getBoundingClientRect();
        return r.height>1 && r.y>=region.top-1 && r.bottom<=region.bottom+1 && el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      };
      const label=document.querySelector('#current-name');
      const head=label?.getBoundingClientRect();
      return [!!(head?.height && label.contains(document.elementFromPoint(head.x+head.width/2,head.y+head.height/2)))||seen('#edit-title'),seen('#future'),seen('#actual')];
    });
    assert.deepEqual(visible,[true,true,true]);
  }
  await tap(page,'#save');
  await verifyBag(page,initial,[2,0,0,0,0,0]);
}

for (const [engine, launcher] of Object.entries(engines)) {
  test('새벽 우유 · '+engine,async t => {
    const browser = await launcher.launch();
    t.after(()=>browser.close());

    async function check(name, run, width=390, height=844, scale=1) {
      await t.test(name,async()=>{
        const {context,page,issues} = await fileApp(browser,app,{width,height});
        try {
          await page.evaluate(factor=>document.documentElement.style.fontSize=factor*16+'px',scale);
          await run(page);
          assert.deepEqual(issues,[]);
        } finally {
          await context.close();
        }
      });
    }

    await check('계획과 담은 수의 이력 11건을 거꾸로 따라간다',histories,360,740);
    await check('같은 용량의 우유 두 줄과 같은 합계',sameTotal,320,568);
    await check('가방에서 가로 전환과 글자 두 배 후 두 번째 우유 추가',returnTrip,320,568);
    await check('가로 전환 후 편집 중 이름과 비교 수량이 함께 보인다',revised,320,568);
    await check('터치 직후 역방향 Tab과 수량의 양 끝',editing);
    await check('글자를 키운 뒤 적용과 취소',editing,320,568,2);
    await check('화면 밖에 있는 단추의 첫 입력과 길게 누르기',offscreen,740,360);
    await check('누른 채 같은 줄과 다른 줄을 되돌림 · 마우스',p=>interrupted(p,'mouse'));
    await check('누른 채 같은 줄과 다른 줄을 되돌림 · Space',p=>interrupted(p,'key'));
    if (engine==='chromium') {
      await check('누른 도중 가방과 편집을 닫고 손을 뗌',closedLayer);
      await check('누른 채 같은 줄과 다른 줄을 되돌림 · 접촉',p=>interrupted(p,'touch'));
    }
  });
}
