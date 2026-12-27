import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { engines } from '../research/mobile.mjs';
import { fileApp } from '../research/file-app.mjs';
import { displayed, expectEdition } from '../research/cases/editions.mjs';

const original = [
  {id:'12',home:'풀잎',word:'동그라미',sense:'품앗이하는 친구'},
  {id:'21',home:'풀잎네',word:'동그라미',sense:'보름달'},
];
const pending = '내 차례를 기억해 주는 친구';
const revised = [{...original[0],sense:pending},original[1]];
const text = original.map(row => Object.values(row).join(' ')).join('\n');

test('공개 내용의 개수가 같아도 집 변경·초안 노출·중복·숨은 정답을 검출한다', () => {
  const check = data => expectEdition(data, original, [pending]);
  check({rows:original.toReversed(),text});
  for (const wrong of [
    {rows:original.map((r,i)=>({...r,sense:original[1-i].sense})),text},
    {rows:original,text:text+'\n'+pending}, {rows:original,text:text.replace('보름달','')},
    {rows:[original[0],original[0]],text}, {rows:revised,text},
  ]) assert.throws(() => check(wrong), assert.AssertionError);
});

function fixture(fault) {
  return `<!doctype html><html lang="ko"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width"><title>동그라미</title>
    <main></main><button>초안</button><button>읽기</button><button>확정</button>
    <textarea hidden></textarea><script>
    const main=document.querySelector('main'), field=document.querySelector('textarea');
    const [edit,read,save]=document.querySelectorAll('button');
    const data=JSON.parse(localStorage.getItem('edition'))||${JSON.stringify(original)};
    function show() {
      main.replaceChildren();
      for(const item of data){
        const row=document.createElement('article');
        for(const v of Object.values(item)) {
          const s=document.createElement('span');s.innerText=v;row.append(s);
        }
        main.append(row);
      }
    }
    show();
    edit.onclick=()=>field.hidden=false;
    read.onclick=()=>field.hidden=${fault !== 'leak'};
    save.onclick=()=>{
      data[0].sense=field.value;field.hidden=true;show();
      if(${fault !== 'lost'})localStorage.setItem('edition',JSON.stringify(data));
    };
    </script></html>`;
}

async function edition(page) {
  const rows = await page.locator('article:visible').evaluateAll(nodes=>nodes.map(el=>{
    const [id,home,word,sense]=[...el.children].map(n=>n.innerText);
    return {id,home,word,sense};
  }));
  return {rows,text:await displayed(page)};
}

for (const [name,engine] of Object.entries(engines)) {
  test(name+' · 실제 파일에서 표시와 입력값 노출 및 다시 읽은 기록을 분리한다', async t => {
    const folder=await mkdtemp('.local/editions-');
    t.after(()=>rm(folder,{recursive:true,force:true}));
    const path=join(folder,'index.html');
    const browser=await engine.launch();
    t.after(()=>browser.close());
    for (const fault of ['none','leak','lost']) {
      await writeFile(path,fixture(fault));
      const {context,page,issues}=await fileApp(browser,path,{width:320,height:568});
      try {
        expectEdition(await edition(page),original,[pending]);
        await page.getByText('초안').tap();
        await page.locator('textarea').fill(pending);
        await page.getByText('읽기').tap();
        const read=await edition(page);
        assert.ok(!(await page.locator('body').innerText()).includes(pending));
        if (fault==='leak') assert.throws(()=>expectEdition(read,original,[pending]),assert.AssertionError);
        else expectEdition(read,original,[pending]);
        await page.getByText('확정').tap();
        expectEdition(await edition(page),revised);
        await page.reload();
        const restored=await edition(page);
        if (fault==='lost') assert.throws(()=>expectEdition(restored,revised),assert.AssertionError);
        else expectEdition(restored,revised);
        assert.deepEqual(issues,[]);
      } finally {
        await context.close();
      }
    }
  });
}
