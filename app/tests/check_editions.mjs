/** Keep the original read sequence for the intermittent file reload observation. */
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {engines,mobile} from '../research/mobile.mjs';
import {fileApp} from '../research/file-app.mjs';
import {expectEdition,displayed} from '../research/cases/editions.mjs';
import {original,pending,revised,fixture} from './fixtures/edition.mjs';

// All four fields in this fixture are present. This probe intentionally keeps
// the previous single read per group of rows. Use editions.test.mjs for visibility.
async function edition(page) {
  const rows = await page.locator('article:visible').evaluateAll(nodes=>nodes.map(el=>{
    const [id,home,word,sense]=[...el.children].map(n=>n.innerText);
    return {id,home,word,sense};
  }));
  return {rows,text:await displayed(page)};
}

const [engineName='chromium', repetitions='8', mode='baseline', addresses='file,virtual', variants='none,leak,lost'] = process.argv.slice(2);
const runs = Number(repetitions);
assert.ok(Object.hasOwn(engines,engineName));
assert.ok(Number.isSafeInteger(runs) && runs>=1 && runs<=500);
assert.ok(['baseline','tagged'].includes(mode));
const openers = {file:fileApp,virtual:mobile,offline:(browser,path,size)=>mobile(browser,path,{...size,offline:true})};
for (const address of addresses.split(',')) assert.ok(Object.hasOwn(openers,address));
for (const fault of variants.split(',')) assert.ok(['none','leak','lost'].includes(fault));
const stats = {};
const version = {engine:engineName, mode, runs, addresses, variants};
function kind(value) {
  if (value === null) return 'absent';
  if (value===JSON.stringify(revised)) return 'revised';
  if (value===JSON.stringify(original)) return 'original';
  return 'different';
}
function readApi(page) { return page.evaluate(()=>localStorage.getItem('edition')).then(kind); }
const folder=await mkdtemp('.local/reload-');
const path=join(folder,'index.html');
let browser;
try {
  browser=await engines[engineName].launch();
  console.log(JSON.stringify({...version,version:browser.version(),node:process.version}));
  for (let run=1;run<=runs;run++) {
    const order = addresses.split(',');
    if (!(run%2)) order.reverse();
    for (const address of order) for (const fault of variants.split(',')) {
      const token = address + '-' + fault;
      const stat = stats[token] ??= {n:0,failed:0};
      stat.n++;
      let html = fixture(fault);
      if(mode==='tagged') {
        html=html.replace("const data=JSON.parse(localStorage.getItem('edition'))",
          'window.atLoad=localStorage.getItem("edition");const data=JSON.parse(window.atLoad)')
          .replace("JSON.stringify(data));","JSON.stringify(data));window.atSave=localStorage.getItem('edition');");
        assert.ok(html.includes('window.atLoad=') && html.includes('window.atSave='));
      }
      await writeFile(path,html);
      const {context,page,issues}=await openers[address](browser,path,{width:320,height:568});
      const diag={run,address,fault};
      try {
        const url=page.url();
        expectEdition(await edition(page),original,[pending]);
        await page.getByText('초안').tap();
        await page.locator('textarea').fill(pending);
        await page.getByText('읽기').tap();
        const read=await edition(page);
        assert.ok(!(await page.locator('body').innerText()).includes(pending));
        if(fault==='leak') {
          expectEdition(read,original);
          assert.ok(read.text.includes(pending));
          assert.throws(()=>expectEdition(read,original,[pending]), /draft surfaced/);
        } else expectEdition(read,original,[pending]);
        await page.getByText('확정').tap();
        expectEdition(await edition(page),revised);
        if(mode==='tagged') {
          diag.before=kind(await page.evaluate(()=>window.atSave));
          assert.equal(diag.before,fault==='lost'?'absent':'revised');
        }
        await page.reload();
        const restored=await edition(page);
        assert.equal(page.url(),url);
        diag.render=kind(JSON.stringify(restored.rows));
        if(mode==='tagged') diag.atLoad=kind(await page.evaluate(()=>window.atLoad));
        diag.after=await readApi(page);
        if(fault==='lost') {
          expectEdition(restored,original,[pending]);
          assert.throws(()=>expectEdition(restored,revised), /wrong published edition/);
        } else expectEdition(restored,revised);
        assert.equal(diag.after,fault==='lost'?'absent':'revised');
        if(mode==='tagged') assert.equal(diag.atLoad,diag.after);
        assert.deepEqual(issues,[]);
      } catch (e) {
        stat.failed++; process.exitCode=1;
        diag.error=e.message.split('\n')[0];
        diag.issues=issues;
        // All extra observations happen after the first failure. No recovery or retries.
        const observer=await context.newPage();
        try {
          await observer.goto(page.url());
          diag.observer=await readApi(observer);
          diag.sameTab=await readApi(page);
        } finally {await observer.close();}
        console.log(JSON.stringify(diag));
      } finally {await context.close();}
    }
  }
} finally {
  try {await browser?.close();} finally {await rm(folder,{recursive:true,force:true});}
  console.log(JSON.stringify(stats));
}
