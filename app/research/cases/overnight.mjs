/** Exercise the same two packing lists in isolated browser contexts and offline files. */
import {mkdir, readFile, realpath} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {engines, mobile, inspectLayout, stressText, inspectAxe} from '../mobile.mjs';
import {fileApp} from '../file-app.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const target = resolve(process.argv[2] ?? '');
const localDir = join(root, '.local');
assert.equal(dirname(target), localDir, 'Use a new folder in app/.local/');
assert.equal(await realpath(localDir), localDir);
await mkdir(target);
const file = join(root, 'examples/overnight/index.html');
const app = await readFile(file, 'utf8');

// A two-ink trail map. The artwork alone changes.
function topo(source) {
  let contours = '';
  for (let i = 0; i<13; i++) {
    const scale = .23 + i*.112;
    contours += '<path transform="translate(318 80) scale('+scale+') " d="M-119 55C-118 29 -68 31 -61 -8Q-58 -57 -23 -60C31 -64 32 -37 75 -42Q109 -43 94 -4C89 21 115 33 93 60Q73 75 43 68C-14 51 -61 112 -105 85Q-121 74 -119 55Z"/>';
  }
  const art = `<svg id="art" viewBox="0 0 390 167" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g fill="none" stroke="#78a28e" stroke-width="1.2" opacity=".85">${contours}</g>
  <path d="M-5 125Q92 93 159 129T268 122Q296 94 397 107V170H-5Z" fill="#bad7c9"/>
  <path d="M-8 153Q90 112 151 142T282 137Q330 126 399 133V167H-8Z" fill="#466e60"/>
  <path d="M-5 129Q94 108 167 123C252 142 232 75 293 83Q329 90 324 54" stroke="#c94e24" stroke-width="3" fill="none" stroke-dasharray="6 4"/>
  <circle cx="324" cy="54" r="7" fill="#ffcc73" stroke="#b54c24" stroke-width="3"/>
  <path d="M323 40L323 12L350 23L323 31" fill="#f9834e" stroke="#193d30" stroke-width="3" stroke-linejoin="round"/>
  <path d="M191 128L209 99L221 99L242 128H191ZM204 128L211 115L218 128Z" fill="#ffca67" stroke="#193d30" stroke-width="2"/>
  </svg>`;
  return source.replace(/<svg id="art"[\s\S]*?<\/svg>/,art)
    .replace('linear-gradient(#fff5d6,#ffe9b5)','#f2f6e2');
}

const day='button[data-phase="0"]',night='button[data-phase="1"]',bag=b=>'button[data-bag="'+b+'"]',item=i=>'button[data-item="'+i+'"]';
async function snap(page,name) {
  await page.waitForTimeout(380);
  await page.screenshot({path:join(target, name+'.png'),animations:'disabled'});
}
async function checked(page,checked,all) {
  const values=await page.locator('[role="checkbox"]:visible').evaluateAll(nodes=>nodes.map(n=>[n.querySelector('.name').textContent,n.getAttribute('aria-checked')]));
  if(all)assert.deepEqual(values.map(row=>row[0]),all);
  assert.deepEqual(values.filter(row=>row[1]==='true').map(row=>row[0]),checked);
}
async function dimensions(page) {
  const r=await inspectLayout(page);
  assert.deepEqual([r.overflow,r.clipped,r.small,r.covered],[0,[],[],[]]);
}
for(const [engine,lib] of Object.entries(engines)) {
  const browser=await lib.launch();
  try {
    for(const [width,height] of [[360,760],[844,580]]) {
      const {page,context,issues}=await mobile(browser,app,{width,height});
      const hit=x=>page.locator(x).tap();
      const twice=async x=>{
        const r=await page.locator(x).boundingBox();
        for(let i=0;i<2;i++)await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
      };
      try {
        const tent=['텐트 본체','텐트 폴대','텐트 말뚝','고무망치'];
        await checked(page,[],tent);await dimensions(page);
        await hit(night);assert(await page.locator('#empty').isVisible());
        await hit(day);
        await hit(item(0));await hit(item(2));
        await checked(page,[tent[0],tent[2]]);
        if(engine==='chromium'&&width===360)await snap(page,'first');
        await twice('#batch');await checked(page,tent);
        await dimensions(page);
        if(width===360&&engine==='chromium')await snap(page,'packed');
        await hit(bag(1));await hit(item(1));await hit('#batch');
        await hit(bag(0));await page.reload();
        await checked(page,tent);
        await twice('#undo');await checked(page,[tent[0],tent[2]]);
        await hit(bag(1));await hit('#undo');await checked(page,['코펠']);
        await hit(bag(2));await hit(item(3));
        await hit(bag(0));await hit(night);
        await checked(page,[],[tent[0],tent[2]]);
        await hit(item(2));await page.reload();
        await checked(page,[tent[2]],[tent[0],tent[2]]);
        if(engine==='webkit')await snap(page,'return-'+width);
        await hit('#batch');await hit('#undo');await checked(page,[tent[2]]);
        await hit('#clear');await page.keyboard.press('Escape');await checked(page,[tent[2]]);
        await hit('#clear');await hit('#yes');await checked(page,[]);
        await hit(day);await checked(page,[tent[0],tent[2]],tent);
        await twice('#clear');assert(await page.locator('#confirm').isVisible());
        await hit('#cancel');await checked(page,[tent[0],tent[2]]);
        await hit('#clear');await hit('#yes');await checked(page,[]);
        await hit(bag(1));await checked(page,['코펠']);
        await hit(bag(2));await checked(page,['구급함']);
        await page.locator(item(1)).focus();await page.keyboard.press('Space');
        await checked(page,['우비','구급함']);
        await page.keyboard.press('Tab');await page.keyboard.press('Enter');
        await checked(page,['우비','손수건','구급함']);
        await page.locator('#batch').focus();await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');await page.keyboard.press('Space');
        await checked(page,['우비','손수건','구급함']);
        await dimensions(page);
        if(width===360) {
          const result=await inspectAxe(page);
          console.log(engine,'axe',JSON.stringify(result));
          assert.deepEqual(result.violations,[]);
        }
        console.log(engine,width,'touch, reload, groups, undo, reset, keyboard OK');
        assert.deepEqual(issues,[]);
      } finally {await context.close()}
    }
    if(engine==='chromium'){
      for(const [name,html] of [['poster',app],['map',topo(app)]]){
        const {page,context,issues}=await mobile(browser,html,{width:360,height:760});
        await page.locator(item(0)).tap();await page.locator(item(2)).tap();await snap(page,name);
        await checked(page,['텐트 본체','텐트 말뚝']);await dimensions(page);assert.deepEqual(issues,[]);
        await context.close();
      }
    }
    const local=await fileApp(browser,file,{width:360,height:760});
    await local.page.locator(item(2)).tap();await local.page.reload();await checked(local.page,['텐트 말뚝']);
    // Manually removing and rechecking a batch item makes it independent of that batch.
    const tap=selector=>local.page.locator(selector).tap();
    await tap('#batch');await tap(item(1));await tap(item(1));await tap('#undo');
    await checked(local.page,['텐트 폴대','텐트 말뚝']);
    await tap(night);await tap(item(1));await tap(day);await tap(item(1));
    assert.deepEqual(await local.page.locator('#removing li').allInnerTexts(),['텐트 폴대']);
    assert.equal(await local.page.locator('#consequence').innerText(),'일요일 확인도 함께 풀려요.');
    await tap('#cancel');await tap(night);await checked(local.page,['텐트 폴대']);
    await tap(day);await tap(item(1));await tap('#yes');await tap(night);
    await checked(local.page,[],['텐트 말뚝']);
    assert.deepEqual(local.issues,[]);await local.context.close();
    const narrow=await mobile(browser,app,{width:320,height:568});
    await dimensions(narrow.page);
    await stressText(narrow.page);await dimensions(narrow.page);assert.deepEqual(narrow.issues,[]);
    await narrow.context.close(); console.log(engine,browser.version(),'offline OK');
  } finally {await browser.close()}
}
