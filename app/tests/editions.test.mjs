import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { engines, mobile } from '../research/mobile.mjs';
import { fileApp } from '../research/file-app.mjs';
import { displayed, expectEdition, fieldText } from '../research/cases/editions.mjs';

import { original, pending, revised, text, fixture } from './fixtures/edition.mjs';

test('공개 내용의 개수가 같아도 집 변경·초안 노출·중복·숨은 정답을 검출한다', () => {
  const check = data => expectEdition(data, original, [pending]);
  check({rows:original.toReversed(),text});
  for (const wrong of [
    {rows:original.map((r,i)=>({...r,sense:original[1-i].sense})),text},
    {rows:original.map((r,i)=>({...r,home:original[1-i].home})),text},
    {rows:original,text:text+'\n'+pending}, {rows:original,text:text.replace('보름달','')},
    {rows:[original[0],original[0]],text}, {rows:revised,text},
  ]) assert.throws(() => check(wrong), assert.AssertionError);
});

async function edition(page) {
  const rows=[];
  for(const row of await page.locator('article:visible').all()) {
    const fields=await row.locator('span').all();
    assert.equal(fields.length,4);
    const [id,home,word,sense]=await Promise.all(fields.map(fieldText));
    rows.push({id,home,word,sense});
  }
  return {rows,text:await displayed(page)};
}

function documentFor(fault,store) {
  const source=fixture(fault);
  if (store==='local') return source;
  // Same-entry rendering control only. No fallback store in the file/localStorage trial.
  const html=source.replace("localStorage.getItem('edition')","history.state")
    .replace("localStorage.setItem('edition',JSON.stringify(data))","history.replaceState(JSON.stringify(data),'')");
  assert.ok(!html.includes('localStorage'));
  return html;
}

function checkRead(read,fault) {
  if (fault==='leak') {
    expectEdition(read,original);
    assert.throws(()=>expectEdition(read,original,[pending]),/draft surfaced/);
  } else expectEdition(read,original,[pending]);
}

function checkRestored(restored,fault) {
  if (fault==='lost') {
    expectEdition(restored,original,[pending]);
    assert.throws(()=>expectEdition(restored,revised),/wrong published edition/);
  } else expectEdition(restored,revised);
}

test('반례는 원래 풀이가 맞는지 먼저 확인한다',()=>{
  for(const rows of [[],revised]) {
    assert.throws(()=>checkRead({rows,text:text+' '+pending},'leak'),/wrong published edition/);
    assert.throws(()=>checkRestored({rows,text},'lost'),/wrong published edition/);
  }
  assert.throws(()=>checkRead({rows:original,text},'leak'),/Missing expected exception/);
});

for (const [name,engine] of Object.entries(engines)) {
  test(name+' · 다른 행에 같은 낱말이나 더 긴 이름이 있어도 감춰진 칸을 검출한다',async t=>{
    const browser=await engine.launch();
    t.after(()=>browser.close());
    const {page,context,issues}=await mobile(browser,fixture('none'),{width:320,height:568,offline:true});
    try {
      const first=page.locator('article').first();
      for(const n of [1,2]) {
        const node=first.locator('span').nth(n);
        const old=await node.innerText();
        for(const css of ['display:none','visibility:hidden','opacity:0']) {
          await node.evaluate((el,css)=>el.style.cssText=css,css);
          assert.ok((await displayed(page)).includes(old));
          await assert.rejects(edition(page),/unrendered publication field/);
          await node.evaluate(el=>el.removeAttribute('style'));
          expectEdition(await edition(page),original,[pending]);
        }
      }
      await first.evaluate(el=>el.style.opacity=0);
      await assert.rejects(edition(page),/unrendered publication field/);
      assert.deepEqual(issues,[]);
    } finally {await context.close();}
  });
  for(const [what,open,store] of [
    ['실제 파일 첫 재로드',fileApp,'local'],
    ['실제 파일 방문 기록 대조',fileApp,'history'],
    ['가상 HTTPS 대조',mobile,'local'],
  ]) {
    test(name+' · '+what+' · 표시와 입력값 노출 및 다시 읽은 기록을 분리한다',async t=>{
      const folder=await mkdtemp('.local/editions-');
      t.after(()=>rm(folder,{recursive:true,force:true}));
      const path=join(folder,'index.html');
      const browser=await engine.launch();
      t.after(()=>browser.close());
      for (const fault of ['none','leak','lost']) {
        await t.test(fault,async()=>{
          await writeFile(path,documentFor(fault,store));
          const {context,page,issues}=await open(browser,path,{width:320,height:568,offline:true});
          try {
            const url=page.url();
            assert.equal(new URL(url).protocol,open===fileApp?'file:':'https:');
            expectEdition(await edition(page),original,[pending]);
            await page.getByText('초안').tap();
            await page.locator('textarea').fill(pending);
            await page.getByText('읽기').tap();
            const read=await edition(page);
            assert.ok(!(await page.locator('body').innerText()).includes(pending));
            checkRead(read,fault);
            await page.getByText('확정').tap();
            expectEdition(await edition(page),revised);
            await page.reload();
            const restored=await edition(page);
            assert.equal(page.url(),url);
            checkRestored(restored,fault);
            const raw=await page.evaluate(store=>store==='history'?history.state:localStorage.getItem('edition'),store);
            assert.equal(raw,fault==='lost'?null:JSON.stringify(revised),'first reload API value');
            assert.deepEqual(issues,[]);
          } finally {await context.close();}
        });
      }
    });
  }
}

for (const [name,engine] of Object.entries(engines)) {
  test(name+' · 같은 낱말이 두 줄에 있어도 첫 줄에 실제로 찍힌 글을 구별한다',async t=>{
    const browser=await engine.launch();
    t.after(()=>browser.close());
    const source=`<!doctype html><meta name="viewport" content="width=device-width">
      <style>
        article{height:44px;font:20px/32px sans-serif}span{width:152px;height:32px}
      </style>
      <article><span id="layer"><span id="field">동그라미</span></span></article>
      <article>동그라미</article>`;
    const {page,issues} = await mobile(browser,source,{width:320,height:480});
    const node=page.locator('#field');
    const baseline=await page.screenshot();
    const sample=async (layer,field,printed,inside='동그라미')=>{
      await node.evaluate((el,[layer,field,inside])=>{
        el.parentElement.style.cssText=layer;
        el.style.cssText=field;
        el.innerHTML=inside;
      },[layer,field,inside]);
      const same=baseline.equals(await page.screenshot());
      assert.equal(same,printed,'unexpected render '+[layer,field,inside]);
      assert.ok((await displayed(page)).includes('동그라미'));
      if (printed) assert.equal(await fieldText(node),'동그라미');
      else await assert.rejects(fieldText(node),/unrendered publication field/);
    };
    // The neighbouring copy keeps the correct spelling available even when
    // an entire field or its last syllable disappears.
    await sample('opacity:0','',false);
    await sample('display:contents;opacity:0','',true);
    await sample('display:contents;opacity:0','opacity:0',false);
    await sample('visibility:hidden','visibility:visible',true);
    for(const type of ['inline','inline-block','block','flex','contents']){
      const css='display:'+type+';content-visibility:hidden';
      const printed=type==='inline'||type==='contents';
      await sample(css,'',printed);
      await sample('',css,printed);
    }
    await sample('','',false,'동그라<span style="opacity:0">미</span>');
    await sample('','',true,'동그라<span style="display:contents;opacity:0">미</span>');
    await sample('','',true,'동그라미<span hidden>다른 풀이</span>');
    await sample('','display:contents',true,'동그라미<span hidden>다른 풀이</span>');
    await sample('','display:contents',true,'동그라미<span style="visibility:hidden">문</span>');
    await sample('','display:contents',false,'<b style="opacity:0">동그라미</b>');
    await sample('','display:contents',false,'<i hidden>동그라미</i>');
    await sample('','',false,'동그라<span style="font-size:0">미</span>');
    await sample('','',true,'동그라미<span style="font-size:0" hidden>두 번째</span>');
    assert.deepEqual(issues,[]);
  });
}
