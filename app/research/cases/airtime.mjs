// From app/ run bash research/env.sh node research/cases/airtime.mjs .local/airtime-check
import assert from 'node:assert/strict';
import { mkdir, readFile, realpath } from 'node:fs/promises';
import { dirname,join,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { engines, mobile, inspectAxe, inspectLayout, stressText } from '../mobile.mjs';
import { fileApp } from '../file-app.mjs';

const root = resolve(fileURLToPath(new URL('../../',import.meta.url)));
assert.equal(process.cwd(), root);
const dir = resolve(process.argv[2] ?? '');
assert.equal(dirname(dir), join(root,'.local'), 'Use a fresh folder inside .local/');
assert.equal(await realpath(dirname(dir)), dirname(dir));
await mkdir(dir);
const path = join(root,'examples/yeoul/index.html');
assert.equal(await realpath(path),path);
const html = await readFile(path,'utf8');
const shifts = [
  ['08:00','08:30'], ['08:50','09:20'], ['10:00','10:30'], ['11:30','12:00'],
  ['12:10','12:40'], ['14:10','14:40'], ['15:30','16:00'],
];
const starts = [480,530,600,690,730,850,930];
const gaps = [20,40,60,10,90,50];
const sizes = [[390,844],[320,600],[812,430]];
const shot = (page,name) => page.screenshot({path:join(dir,name+'.png')});
const settle = page => page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
const closeEnough = (n,m,tolerance=.021) => assert(Math.abs(n-m)<=tolerance,`${n} differs from ${m}`);
const format = minutes => String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
const pluck = (page,sel) => page.locator(sel).innerText();
async function setMode(page,mode) {
  await page.evaluate(hash=>{ location.hash=hash },mode);
  await page.waitForSelector('html[data-spacing='+mode+']');
  await settle(page);
}
async function layout(page) {
  const {width,overflow,clipped,small,covered} = await inspectLayout(page);
  assert.deepEqual({overflow,clipped,small,covered},{overflow:0,clipped:[],small:[],covered:[]});
  assert.equal(width,page.viewportSize().width);
  const problems = await page.evaluate(()=>{
    const issues=[];
    for(const el of document.querySelectorAll('button,dialog,.sheet,.panel,.panel strong,.num,.show,.status')) {
      const r=el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (el.scrollWidth>el.clientWidth+1 || r.left<0 || r.right>innerWidth+.5)
        issues.push([el.className,'width',r.left,r.width,el.scrollWidth]);
      if (el.matches('button') && (r.height<44||r.width<44)) issues.push([el.className,'small target']);
    }
    return issues;
  });
  assert.deepEqual(problems,[]);
}
async function dimensions(page,mode,deltas,regular=true) {
  const data=await page.evaluate(()=>{
    const rows=[...document.querySelectorAll('.row')];
    const boxes=rows.map(row=>row.getBoundingClientRect());
    return {
      boxes:boxes.map(r=>[r.x,r.y,r.width,r.height]),
      intervals:boxes.slice(1).map((r,i)=>r.top-boxes[i].bottom),
      slots:rows.map(row=>[...row.querySelectorAll('time')].map(t=>t.textContent)),
      onScreen:boxes.filter(b=>b.top>=0&&b.bottom<=innerHeight).length,
      listHeight:document.getElementById('lineup').getBoundingClientRect().height,
      firstTop:boxes[0].top, lastBottom:boxes.at(-1).bottom,
      contents:document.querySelector('main').innerHTML,
      labels:document.querySelector('main').innerText,
      geometry:[...document.querySelectorAll('main,header,.row,.row *:not(use), .status')].map(el=>{
        const r=el.getBoundingClientRect(), style=getComputedStyle(el);
        const top=el.closest('.row')?.getBoundingClientRect().top;
        const dy=top && r.height ? (r.y-top) : 0;
        return [r.x,r.width,r.height,dy,style.fontFamily,style.fontSize,style.fontWeight,style.color,style.backgroundColor];
      })
    };
  });
  assert.equal(data.boxes.length,7);
  assert.equal(data.intervals.length,6);
  data.intervals.forEach((gap,i)=>closeEnough(gap,mode==='even'?18:deltas[i]*.4));
  closeEnough(data.intervals.reduce((x,y)=>x+y,0),108,.11);
  if (regular) {
    data.boxes.forEach(r=>closeEnough(r[3],76));
    assert.equal(data.slots.length,7);
    closeEnough(data.listHeight,640,.11);
    const goal=new Map([[390,7],[320,5],[812,3]]).get(page.viewportSize().width);
    if (goal) assert.equal(data.onScreen,goal);
  }
  return data;
}
async function center(page,n) {
  const row=page.locator('.row').nth(n);
  await row.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await settle(page);
  return row;
}
async function verifyGaps(page) {
  for(let i=0;i<6;i++) {
    const row=await center(page,i);
    const point=await row.evaluate(el=>{
      const lo=el.getBoundingClientRect().bottom;
      const hi=el.parentElement.nextElementSibling.firstElementChild.getBoundingClientRect().top;
      return [Math.floor(innerWidth/2),Math.floor((lo+hi)/2)];
    });
    assert(point[1]>0 && point[1]<page.viewportSize().height);
    await page.touchscreen.tap(...point);
    assert.equal(await page.locator('dialog').isVisible(),false);
  }
}
async function visit(page,n,minutes,source=starts,keyboard=false) {
  const row=await center(page,n);
  const offset=await page.evaluate(()=>scrollY);
  if (keyboard) { await row.focus(); await page.keyboard.press('Enter') }
  else await row.tap();
  await page.waitForSelector('dialog[open]');
  await settle(page);
  assert.equal(await pluck(page,'h2'),await row.locator('strong').innerText());
  assert((await pluck(page,'.where')).includes(format(source[n])+'–'+format(source[n]+30)));
  assert.equal(await page.locator('.next').isVisible(),minutes!==null);
  if (minutes!==null) assert((await pluck(page,'.next')).includes(format(source[n+1])));
  if (minutes===null) {
    assert.match(await pluck(page,'.panel'),/마지막 중계/);
    assert.match(await pluck(page,'.panel'),/이후 중계가 없어/);
    assert.equal(await pluck(page,'.action'),'목록으로');
  } else if (minutes<45) {
    const reason=await pluck(page,'.panel p');
    assert(reason.includes(minutes+'분이라 '+(45-minutes)+'분이 부족해요'),reason);
    assert.equal(await pluck(page,'.action'),'목록으로');
  } else {
    const text=await pluck(page,'.panel');
    assert(text.includes(format(source[n]+30)+'–'+format(source[n]+75)),text);
    assert(text.includes(minutes===45?'바로 다음':(minutes-45)+'분이 남아요'),text);
    const chosen=(await row.locator('.flag').textContent())==='지정';
    assert.equal(await pluck(page,'.action'),chosen?'대기 지정 취소':'45분 대기 지정');
  }
  return async (selector='.action')=>{
    if(selector==='Escape') await page.keyboard.press('Escape');
    else await page.locator(selector).tap();
    await page.waitForFunction(()=>!document.querySelector('dialog').open&&!document.querySelector('main').inert);
    await settle(page);
    closeEnough(await page.evaluate(()=>scrollY),offset,1);
    assert(await row.evaluate(el=>el===document.activeElement),'focus was not restored');
  };
}
async function savedRows(page,expected,allowed=[2,4,5]) {
  const actual=await page.locator('.row').evaluateAll(rows=>rows.flatMap((row,i)=>row.classList.contains('saved')?[i]:[]));
  assert.deepEqual(actual,expected);
  const flags=await page.locator('.row').evaluateAll(rows=>rows.map(row=>{
    const flag=row.querySelector('.flag');
    return [flag.hidden ? '' : flag.textContent, row.getAttribute('aria-label').split(', ')[1] || ''];
  }));
  assert.deepEqual(flags,starts.map((_,i)=>expected.includes(i)
    ? ['지정','종료 후 45분 대기 지정됨']
    : allowed.includes(i) ? ['가능','종료 후 45분 대기 가능'] : ['','']));
  assert.equal(await pluck(page,'.count'),'지정 '+expected.length+'건');
  assert.equal(await page.locator('.storage').isVisible(),false);
}
async function axeCheck(page) {
  const {violations,incomplete}=await inspectAxe(page);
  assert.deepEqual(violations,[]);
  if(incomplete.length) console.log('Manual checks',incomplete);
}
async function checkRealFile(browser,engine,width,height,mode) {
  const {context,page,issues}=await fileApp(browser,path,{width,height});
  const primary=engine==='chromium'&&width===390;
  const extra=primary&&mode==='time';
  try {
    await setMode(page,mode);
    const initial=await dimensions(page,mode,gaps);
    assert.deepEqual(initial.slots,shifts);
    assert(!/#time|#even/.test(initial.labels));
    assert.match(initial.labels,/종료 후 45분 대기/);
    await savedRows(page,[]);
    const status=await page.locator('.status').boundingBox();
    assert(status.y>=0 && status.y+status.height<initial.firstTop && initial.firstTop<height);
    await layout(page);
    if (primary) await shot(page,mode);
    if (engine==='chromium'&&mode==='time'&&!primary) await shot(page,'time-'+width);
    if(width===390) await axeCheck(page);
    await verifyGaps(page);
    for (let i=0;i<7;i++) {
      const leave=await visit(page,i,gaps[i]??null);
      await layout(page);
      if(extra&&[1,2,6].includes(i)) await shot(page,({1:'insufficient',2:'detail',6:'last'})[i]);
      if(width===390&&i===2) await axeCheck(page);
      await leave();
      await savedRows(page,[2,4,5].filter(n=>n<=i));
      await layout(page);
      if(extra&&i===2) await shot(page,'saved');
    }
    await settle(page);
    await page.reload();
    await setMode(page,mode);
    await savedRows(page,[2,4,5]);
    const escape=await visit(page,4,gaps[4],starts,true);
    await escape('Escape');
    await savedRows(page,[2,4,5]);
    const dismiss=await visit(page,2,gaps[2]);
    await dismiss('.close');
    await savedRows(page,[2,4,5]);
    for (const i of [4,5,2]) {
      const undo=await visit(page,i,gaps[i]);
      if (extra&&i===2) await shot(page,'undo');
      await undo();
      await savedRows(page,({4:[2,5],5:[2],2:[]})[i]);
    }
    await settle(page);
    await page.reload();
    await setMode(page,mode);
    await savedRows(page,[]);
    await page.evaluate(()=>scrollTo(0,0));
    await stressText(page);
    await page.waitForSelector('html[data-large]');
    await settle(page);
    await layout(page);
    const large=await dimensions(page,mode,gaps,false);
    assert(large.firstTop<height);
    if(engine==='chromium'&&mode==='time'&&width===320) await shot(page,'large-320');
    const apply=await visit(page,5,gaps[5]);
    await layout(page);
    await apply();
    await savedRows(page,[5]);
    const cancel=await visit(page,5,gaps[5]);
    await layout(page);
    await cancel();
    await savedRows(page,[]);
    assert.deepEqual(issues,[]);
    console.log(engine,width,mode,'visible',initial.onScreen,'top',initial.firstTop.toFixed(2),'bottom',initial.lastBottom.toFixed(2),'2x height',large.listHeight.toFixed(2));
    return initial;
  } finally { await context.close() }
}
async function checkChangedData(browser,engine,mode) {
  const shifted=[480,555,630,704,780,880,930];
  const gaps2=[45,45,44,46,70,20];
  const alternate=starts.reduce((text,now,i)=>text.replace('['+now+',', '['+shifted[i]+','),html);
  const {context,page,issues}=await mobile(browser,alternate);
  try {
    await setMode(page,mode);
    const measured=await dimensions(page,mode,gaps2);
    assert.deepEqual(measured.slots,shifted.map(start=>[format(start),format(start+30)]));
    const decisions=[];
    for(let i=0;i<7;i++){
      const leave=await visit(page,i,gaps2[i]??null,shifted);
      await leave();
      if(gaps2[i]>=45) decisions.push(i);
      await savedRows(page,decisions,[0,1,3,4]);
    }
    assert.deepEqual(decisions,[0,1,3,4]);
    await setMode(page,mode==='time'?'even':'time');
    await savedRows(page,[0,1,3,4],[0,1,3,4]);
    assert.deepEqual(issues,[]);
    console.log(engine,'changed',mode,measured.intervals.join(' '),'accepted',decisions.join(' '));
  } finally { await context.close() }
}
// Replay the first inputs predicted in the one-minute boundary study.
async function checkLabels(browser,engine) {
  const times=[480,554,629,705,765,860,930];
  const changed=starts.reduce((text,start,i)=>text.replace('['+start+',','['+times[i]+','),html);
  const plain=changed.replace('flag.hidden = !eligible(i);','flag.hidden = !chosen;');
  assert.notEqual(changed,plain);
  for (const [label,source] of [['marked',changed],['plain',plain]]) {
    const {page,context,issues}=await mobile(browser,source,{reducedMotion:'reduce'});
    try {
      await settle(page);
      const measured=await dimensions(page,'even',[44,45,46,30,65,40]);
      assert.deepEqual(measured.slots,times.map(t=>[format(t),format(t+30)]));
      const flagged=page.locator('.row').filter({has:page.locator('.flag:visible')});
      assert.deepEqual(await flagged.locator('.show strong').allTextContents(),
        label==='marked' ? ['포구 사람들','장날 라디오','두 바퀴 산책'] : []);
      if (engine==='chromium') await shot(page,label);
      if (label==='plain') {
        await page.touchscreen.tap(354,220);
        assert.equal(await pluck(page,'h2'),'아침을 여는 파도');
        assert.match(await pluck(page,'.panel p'),/44분이라 1분이 부족/);
        await page.locator('.action').tap();
        await page.waitForFunction(()=>!document.querySelector('main').inert);
      }
      await page.touchscreen.tap(354,314);
      assert.equal(await pluck(page,'h2'),'포구 사람들');
      assert.match(await pluck(page,'.panel strong'),/09:44–10:29/);
      assert.match(await pluck(page,'.panel p'),/바로 다음/);
      assert.equal(await pluck(page,'.count'),'지정 0건');
      assert.equal(await page.evaluate(()=>localStorage.length),0);
      await page.locator('.action').tap();
      await page.waitForFunction(()=>!document.querySelector('main').inert);
      assert.equal(await pluck(page,'.saved strong'),'포구 사람들');
      assert.equal(await pluck(page,'.saved .flag'),'지정');
      assert.equal(await pluck(page,'.count'),'지정 1건');
      assert.deepEqual(issues,[]);
    } finally {await context.close()}
  }
}
async function testEngine([engine,impl]) {
  const browser=await impl.launch();
  try {
    console.log(engine,browser.version());
    for (const [width,height] of sizes) {
      const even=await checkRealFile(browser,engine,width,height,'even');
      const time=await checkRealFile(browser,engine,width,height,'time');
      for(const key of ['contents','geometry','labels','slots','listHeight','firstTop','lastBottom']) assert.deepEqual(even[key],time[key],key);
    }
    for(const mode of ['even','time']) await checkChangedData(browser,engine,mode);
    await checkLabels(browser,engine);
  } finally { await browser.close() }
}
const results=await Promise.allSettled(Object.entries(engines).map(testEngine));
for (const result of results) if (result.status==='rejected') throw result.reason;
console.log('PASS');
