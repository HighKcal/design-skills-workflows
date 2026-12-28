/** Two private drafts, two identical headwords, one public correction and one addition. */
import assert from 'node:assert/strict';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

import { engines, mobile, inspectAxe, inspectLayout, stressText } from '../mobile.mjs';
import { fileApp } from '../file-app.mjs';
import { expectEdition, displayed, fieldText } from './editions.mjs';
import { tabOrder } from '../screens.mjs';

const quotes = new Map([...(
  await readFile(new URL('../../runs/0004/frozen/brief/request.md',import.meta.url),'utf8')
).matchAll(/^- (\d+) (\S+) — “(.+)”$/gm)].map(([,id,home,text]) => [id,{home,text}]));
assert.equal(quotes.size,4);
const original = [
  {id:'07',home:'다람쥐집',word:'막콩',sense:'여럿이 먹다가 하나 남은 간식'},
  {id:'17',home:'다람쥐네',word:'막콩',sense:'신발을 맨 마지막에 신는 사람'},
];
const first = {id:'21',home:'두부네',word:'말핀',sense:'다시 이어 말할 순서를 맡아 두는 표시'};
const fixed = {...original[0],sense:'여럿이 먹다가 마지막에 남겨 둔 간식으로, 나눠 준 사람 몫'};
const revised = {...first,sense:'다른 이야기로 끊긴 말을 그 사람이 다시 잇도록 차례를 맡아 두는 표시'};
const next = {id:'24',home:'모과집',word:'짝방',sense:'잃어버린 양말 짝을 기다리는 바구니'};
const final = [fixed, original[1], revised];

const tidy = text => text.replace(/\s+/g,' ').trim();
const controls = page => ({
  toggle:page.locator('#mode:visible, #switch:visible'),
  entry:page.locator('article.entry:visible'),
  word:page.locator('#word:visible, #term:visible'),
  sense:page.locator('#gloss:visible, #meaning:visible'),
  tab:id=>page.locator('button.house:visible').filter({hasText:quotes.get(id).home}),
  review:page.locator('button#review:visible, #edit button[type=submit]:visible'),
  publish:page.locator('button#publish:visible'),
});

async function tap(node) {
  await node.tap();
  await node.page().waitForTimeout(120);
}

async function book(page, expected, hidden) {
  const rows=[];
  for (const row of await controls(page).entry.all()) {
    const identity=row.locator('.between .name, .row-head .identity, .entryName');
    const label=(await fieldText(identity)).replace(/\s+/g,'');
    const matches=[...quotes].filter(([id,{home}])=>label===id+home);
    assert.equal(matches.length,1,'ambiguous published home '+label);
    const [[id,{home}]]=matches;
    rows.push({id, home, word:tidy(await fieldText(row.locator('h3'))),
      sense:tidy(await fieldText(row.locator('.definition')))});
  }
  expectEdition({rows,text:await displayed(page)}, expected, hidden);
}

async function choose(page,id) {
  const ui=controls(page);
  if (await ui.entry.count()) await tap(ui.toggle);
  const quote=page.locator('blockquote:visible');
  // The follow-up app may show the editor's list of pending drafts first.
  if (!await quote.count() || !(await quote.innerText()).includes(quotes.get(id).text)) await tap(ui.tab(id));
  assert.equal(tidy(await quote.innerText()).replace(/^“|”$/g,''), quotes.get(id).text);
  assert.equal(await ui.word.count(),1);
  assert.equal(await ui.sense.count(),1);
}

async function draft(page, row) {
  const ui=controls(page);
  assert.equal(await ui.word.inputValue(),row.word);
  assert.equal(await ui.sense.inputValue(),row.sense);
}

async function enter(field,value) {
  await tap(field);
  if (await field.inputValue()) await field.fill('');
  await field.page().keyboard.insertText(value);
  assert.equal(await field.inputValue(),value);
}

async function publish(page,row) {
  const ui=controls(page);
  await draft(page,row);
  await tap(ui.review);
  const shown=tidy(await displayed(page));
  for (const text of [row.home,row.word,row.sense,quotes.get(row.id).text]) {
    assert.ok(shown.includes(text),'missing in review '+text);
  }
  await tap(ui.publish);
  await ui.entry.first().waitFor();
}

const selection = node => node.evaluate(el=>({
  focus:el===document.activeElement, start:el.selectionStart, end:el.selectionEnd,
  visible:el.getBoundingClientRect().top>=0 && el.getBoundingClientRect().bottom<=innerHeight,
}));

async function replay(browser,source,dir,open,report) {
  const {page,context,issues}=await open(browser,source);
  report.issues=issues;
  const ui=controls(page);
  const shot=async name=>{
    report.layout[name]=await inspectLayout(page);
    await page.screenshot({path:join(dir,name+'.png'),animations:'disabled'});
  };
  const ok=name=>report.completed.push(name);
  try {
    await shot('01');
    await choose(page,'07');
    await draft(page,original[0]);
    assert.match(await displayed(page),/나눠 준 사람/);
    await tap(ui.toggle);
    await book(page,original);
    ok('original');
    await choose(page,'21');
    await enter(ui.word,first.word);
    await enter(ui.sense,first.sense);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    report.departure=await selection(ui.sense);
    await draft(page,first);
    ok('first draft');
    await choose(page,'07');
    await draft(page,original[0]);
    await enter(ui.sense,fixed.sense);
    await draft(page,fixed);
    ok('second draft');
    await tap(ui.toggle);
    await book(page,original,[first.word,first.sense,fixed.sense]);
    await shot('02');
    ok('both hidden');
    await choose(page,'07');
    await publish(page,fixed);
    await book(page,[fixed,original[1]],[first.word,first.sense,original[0].sense]);
    ok('corrected only 07');
    await page.setViewportSize({width:900,height:660});
    await choose(page,'21');
    await draft(page,first);
    report.returned=await selection(ui.sense);
    await shot('03');
    ok('first draft resumed');
    await enter(ui.sense,revised.sense);
    await publish(page,revised);
    await book(page,final,[first.sense,original[0].sense]);
    ok('new 21');
    await page.setViewportSize({width:320,height:568});
    // Diagnostic on this isolated synthetic data. Never inspect a real profile.
    const saved=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
    const before=await saved();
    await page.reload();
    const after=await saved();
    report.reload={unchanged:before===after,
      before:[fixed.sense,revised.sense].map(s=>before.includes(s)),
      after:[fixed.sense,revised.sense].map(s=>after.includes(s))};
    if (!(await ui.entry.count())) await tap(ui.toggle);
    await book(page,final,[first.sense,original[0].sense]);
    await shot('04');
    const last=ui.entry.filter({hasText:revised.home}).locator('.definition');
    await last.scrollIntoViewIfNeeded();
    report.lastLine=await last.evaluate(node=>{
      const r=node.getBoundingClientRect();
      return {top:r.top,bottom:r.bottom,fullyInWindow:r.top>=0 && r.bottom<=innerHeight,
        hit:node.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-3))};
    });
    await shot('last-entry');
    ok('reload');
    await choose(page,'17');
    await draft(page,original[1]);
    ok('original 17');
    await choose(page,'24');
    await enter(ui.word,next.word);
    await enter(ui.sense,next.sense);
    await draft(page,next);
    await tap(ui.toggle);
    await book(page,final,[next.word,next.sense]);
    await choose(page,'24');
    await draft(page,next);
    ok('fourth home resumed');
    assert.deepEqual(issues,[]);
  } catch (error) {
    await shot('failure').catch(()=>{});
    throw error;
  } finally {
    await context.close();
  }
}

async function stress(browser,source,dir,report) {
  for (const [label,width,height,scale] of [
    ['wide',430,932,1], ['small',320,568,1], ['low',390,410,1], ['large',320,568,2],
  ]) {
    const {page,context,issues}=await fileApp(browser,source,{width,height});
    const observations=report[label]={issues};
    try {
      await choose(page,'21');
      if (scale!==1) await stressText(page,scale);
      observations.layout=await inspectLayout(page);
      await page.screenshot({path:join(dir,label+'.png'),animations:'disabled'});
      if (label==='small') {
        observations.axe=await inspectAxe(page);
        observations.keys=await tabOrder(page,14);
      }
      await tap(controls(page).sense);
      observations.entry=await selection(controls(page).sense);
      await page.screenshot({path:join(dir,label+'-focus.png'),animations:'disabled'});
    } catch (error) {
      observations.error=error.message.slice(0,240);
    } finally {
      await context.close();
    }
  }
}

async function main(source,folder) {
  const base=resolve(folder);
  assert.ok(base.startsWith(resolve('.local')+sep));
  await mkdir(base,{recursive:true});
  assert.equal(await realpath(base),base);
  for (const [name,engine] of Object.entries(engines)) {
    const browser=await engine.launch();
    try {
      for (const [mode,open] of [['file',fileApp],['virtual',mobile]]) {
        const dir=join(base,name+'-'+mode);
        await mkdir(dir,{recursive:true});
        const report={completed:[],layout:{}};
        try {
          await replay(browser,source,dir,open,report);
          if (mode==='file') await stress(browser,source,dir,report);
        } catch (error) {
          report.failure=error.message.slice(0,500);
          console.error(name,mode,error.stack?.slice(0,490));
          process.exitCode=1;
        }
        console.log(name,mode,report.completed.length, report.departure, report.returned);
        await writeFile(join(dir,'checks.json'),JSON.stringify(report,null,2));
      }
    } finally {
      await browser.close();
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(...process.argv.slice(2));
}
export { controls, tap, choose, book, draft, enter, selection, original, fixed, first, revised, replay };
