/** Re-create the radio study. The old spacing study preceded the typesetting change. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,readFile,realpath,writeFile} from 'node:fs/promises';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {engines,mobile} from '../mobile.mjs';

const root=resolve(fileURLToPath(new URL('../../',import.meta.url)));
const local=join(root,'.local');
assert.equal(process.cwd(),root);
const out=resolve(process.argv[2] ?? '');
assert.equal(dirname(out),local);
assert.equal(await realpath(local),local);
async function historicalSource(path) {
  if (!path) return execFileSync('git',['show','e8f47a0e7fe8f54d551b5b29a7bf73d25f67a2ab:app/examples/yeoul/index.html'], {encoding:'utf8'});
  const file=resolve(path);
  assert.ok(dirname(dirname(file))===local && file.endsWith('.html'));
  assert.equal(await realpath(file),file);
  return readFile(file,'utf8');
}
const source=await historicalSource(process.argv[3]);
const digest=s=>createHash('sha256').update(s).digest('hex');
assert.equal(digest(source),'4938576a2f029588c973dcdadd9691e9fd7de55784f33a67d5bcb6e2e89f3dfd',
  'Use the original footer version as described in research/airtime.md');
const short=source.replace('중계를 눌러 종료 후 45분 대기가 가능한지 확인하세요','중계를 눌러 대기 시간을 지정하세요');
const original=short.replace(' font-kerning:none;','')
  .replace('()=>requestAnimationFrame(adaptText)','adaptText');
assert.equal(digest(original),'6ffcd63c85d184bce22ea051aa271494c1b847daefaae278ed2e68b85313d61f');
const close=original.replace('[530,','[554,').replace('[600,','[629,').replace('[690,','[705,')
  .replace('[730,','[765,').replace('[850,','[860,');
const cases=[
  ['wide-even', original,'even',[[352,378]],'장날 라디오','10:30–11:15'],
  ['wide-time', original,'time',[[352,366]],'장날 라디오','10:30–11:15'],
  ['close-even',close,'even',[[352,284],[148,273]],'포구 사람들','09:44–10:29'],
  ['close-time',close,'time',[[352,284]],'포구 사람들','09:44–10:29'],
  ['short',short,'time',[[352,366]],'장날 라디오','10:30–11:15'],
  ['explained',source,'time',[[352,366]],'장날 라디오','10:30–11:15'],
];
await mkdir(out);

async function ready(page,mode) {
  await page.evaluate(value=>location.hash=value,mode);
  await page.waitForFunction(value=>document.documentElement.dataset.spacing===value,mode);
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
  });
}

async function predictions(browser,name) {
  for(const [id,html,mode,points,show,expected] of cases) {
    for (const [index,point] of points.entries()) {
      const {page,context,issues}=await mobile(browser,html,{reducedMotion:'reduce'});
      try {
        await ready(page,mode);
        if(!index) {
          const png=await page.screenshot();
          await writeFile(join(out,name+'-'+id+'.png'),png);
          console.log(name,id,digest(png).slice(0,12));
        }
        const times=await page.locator('time').allTextContents();
        assert.equal(times.length,14);
        await page.touchscreen.tap(...point);
        await page.waitForSelector('dialog[open]');
        assert.equal(await page.locator('h2').innerText(),show);
        assert.equal(await page.locator('.panel .num').innerText(),expected);
        assert.equal(await page.locator('.saved').count(),0);
        assert.equal(await page.evaluate(()=>localStorage.length),0);
        await page.locator('.action').tap();
        await page.waitForFunction(()=>!document.querySelector('main').inert);
        assert.deepEqual(await page.locator('.saved strong').allTextContents(),[show]);
        assert.deepEqual(await page.locator('time').allTextContents(),times);
        assert.deepEqual(issues,[]);
      } finally {await context.close()}
    }
  }
}

// An empty tap can reach a button even when its CSS box ends above the point.
async function emptySpace(browser,html) {
  const counts=[];
  for (const [width,height] of [[390,844],[320,600],[812,430]]) {
    for (const mode of ['even','time']) {
      const {page,context,issues}=await mobile(browser,html,{width,height,reducedMotion:'reduce'});
      try {
        await ready(page,mode);
        const openings=[];
        for (let i=0;i<6;i++) {
          const point=await page.locator('.row').nth(i).evaluate(row=>{
            row.scrollIntoView({block:'center',behavior:'instant'});
            const top=row.getBoundingClientRect().bottom;
            const bottom=row.parentElement.nextElementSibling.firstElementChild.getBoundingClientRect().top;
            const x=Math.floor(innerWidth/2), y=Math.floor((top+bottom)/2);
            if(!(y>top && y<bottom) || document.elementFromPoint(x,y)?.closest('button'))
              throw Error('Not an empty spot');
            return [x,y];
          });
          await page.touchscreen.tap(...point);
          // Include delayed synthetic clicks in both conditions.
          await page.waitForTimeout(350);
          if(await page.locator('dialog').isVisible()) {
            openings.push([i,await page.locator('h2').textContent()]);
            await page.keyboard.press('Escape');
            await page.waitForFunction(()=>!document.querySelector('main').inert);
          }
        }
        counts.push(openings.length);
        assert.equal(await page.locator('.saved').count(),0);
        assert.deepEqual(issues,[]);
      } finally {await context.close()}
    }
  }
  return counts;
}

async function study([name,engine]) {
  const browser=await engine.launch();
  try {
    await predictions(browser,name);
    const without=source.replace('if (event.detail && tappedGap) return;', '');
    assert.notEqual(without,source);
    const unguarded=await emptySpace(browser,without);
    const guarded=await emptySpace(browser,source);
    console.log(name,'unguarded',unguarded,'guarded',guarded);
    assert.deepEqual(guarded,[0,0,0,0,0,0]);
  } finally {await browser.close()}
}
const results=await Promise.allSettled(Object.entries(engines).map(study));
for (const result of results) if (result.status==='rejected') throw result.reason;
