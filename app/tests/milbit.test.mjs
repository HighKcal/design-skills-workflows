import assert from 'node:assert/strict';
import {test} from 'node:test';
import {engines,inspectAxe} from '../research/mobile.mjs';
import {fileApp} from '../research/file-app.mjs';

const source='examples/milbit/index.html';
const shop=i=>'[data-site="'+i+'"]';
const tab=key=>'[data-filter="'+key+'"]';
const item=(key,root='#tickets')=>root+' button[data-key="'+key+'"]';
const wait=tab('waiting'),booked=tab('booked'),told=tab('told'),picked=tab('picked');
async function open(t,browser,width=360,height=760){
  const {page,context,issues}=await fileApp(browser,source,{width,height});
  t.after(async()=>{await context.close();assert.deepEqual(issues,[])});
  return page;
}
async function tap(page,...steps){
  for(const s of steps)await page.locator(s).tap();
}
async function record(page,key){
  await tap(page,shop(key[0]),wait,item(key));
  assert.equal(await page.locator('#review article').getAttribute('aria-label'),
    ['서림역점','서림숲점','해솔점'][key[0]]+' '+key.split('-')[1]+'번');
  await tap(page,'#confirm');
}
async function keys(page,root='#tickets'){
  return page.locator(root+' button[data-key]').evaluateAll(buttons=>buttons.map(el=>el.dataset.key));
}
async function counts(page){
  return page.locator('.branch').evaluateAll(buttons=>buttons.map(btn=>
    [...btn.querySelectorAll('b')].map(n=>parseInt(n.textContent,10))));
}
function snapshot(page){
  return page.evaluate(()=>({
    branch:document.querySelector('.branch[aria-pressed=true]').dataset.site,
    filter:document.querySelector('.filters [aria-pressed=true]').dataset.filter,
    position:document.querySelector('#queue').scrollTop,
    tickets:document.querySelector('#tickets').innerText,
    top:scrollY,
  }));
}
async function ledger(page){
  return page.locator('#recent article').evaluateAll(rows=>rows.map(row=>[
    row.querySelector('button').dataset.key,row.querySelector('.receipt').innerText.trim()]));
}
async function stateBeforeMistake(page,first){
  await record(page,first+'-12');
  await record(page,(1-first)+'-12');
  await record(page,'1-15');
  await tap(page,shop(2),booked);
}
async function repeat(page,selector){
  const el=page.locator(selector);
  await el.scrollIntoViewIfNeeded();
  const p=await el.boundingBox();
  const x=Math.round(p.x+p.width/2),y=Math.round(p.y+p.height/2);
  const {width,height}=page.viewportSize();
  assert.ok(x>=0&&y>=0&&x<width&&y<height);
  await page.touchscreen.tap(x,y);
  await page.touchscreen.tap(x,y);
}

for(const [name,engine] of Object.entries(engines)){
  test('밀빛 · '+name,async t=>{
    const browser=await engine.launch();
    t.after(()=>browser.close());

    await t.test('포장과 도착을 따로 확인하고 0팀과 전부 포장 중인 경우를 구별',async t=>{
      const p=await open(t,browser);
      assert.deepEqual(await counts(p),[[3,2],[5,3],[1,1]]);
      await tap(p,booked);
      assert.match(await p.locator('#tickets').innerText(),/도착 전 · 포장 완료/);
      assert.deepEqual(await keys(p),[]);
      await tap(p,picked);
      assert.deepEqual(await keys(p),[]);
      for(const no of [12,16,15])await record(p,'1-'+no);
      assert.deepEqual(await keys(p),[]);
      assert.equal(await p.locator('#tickets article').count(),2);
      assert.deepEqual(await counts(p),[[3,2],[2,0],[1,1]]);
      await record(p,'2-12');
      assert.deepEqual(await counts(p),[[3,2],[2,0],[0,0]]);
      assert.match(await p.locator('#tickets').innerText(),/기다리는 팀이 없어요/);
      await tap(p,shop(0),wait);
      assert.deepEqual(await keys(p),['0-12','0-14']);
      await p.reload();
      assert.deepEqual(await counts(p),[[3,2],[5,3],[1,1]]);
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
    });

    for(const first of [0,1]){
      await t.test(['역','숲'][first]+' 먼저 안내 · 순번으로 한 건만 찾고 보고 있던 예약으로',async t=>{
        const p=await open(t,browser,320,568);
        const older=first+'-12',newer=(1-first)+'-12';
        await stateBeforeMistake(p,first);
        await p.locator('#queue').evaluate(q=>q.scrollTop=q.scrollHeight);
        const view=await snapshot(p);
        assert.ok(view.position>0);
        await tap(p,'#records');
        const before=await ledger(p);
        assert.deepEqual(before.slice(0,3),[['1-15','전 지점 9번째 안내'],
          [newer,'전 지점 8번째 안내'],[older,'전 지점 7번째 안내']]);
        await tap(p,item(older,'#recent'),'#cancel');
        assert.deepEqual(await ledger(p),before);
        await tap(p,item(older,'#recent'));
        assert.equal(await p.locator('#decision').isVisible(),true);
        assert.match(await p.locator('#question').innerText(),/되돌릴/);
        assert.match(await p.locator('#review .receipt').innerText(),/7번째/);
        await tap(p,'#confirm');
        assert.deepEqual(await ledger(p),before.filter(row=>row[0]!==older));
        assert.deepEqual(await counts(p),first===0?[[3,2],[3,1],[1,1]]:[[2,1],[4,2],[1,1]]);
        await tap(p,'#back');
        assert.deepEqual(await snapshot(p),view);
        await tap(p,shop(first),wait);
        assert.ok((await keys(p)).includes(older));
        await record(p,older);
        await tap(p,told);
        assert.equal((await keys(p))[0],older);
        assert.match(await p.locator('#tickets .receipt').first().innerText(),/10번째/);
        await tap(p,item(older),'#confirm','#records');
        assert.deepEqual(await ledger(p),before.filter(row=>row[0]!==older));
      });
    }
    await t.test('창 크기가 바뀌어도 확인 대상은 그대로, Escape로 한 단계씩 복귀',async t=>{
      const p=await open(t,browser,844,390);
      await stateBeforeMistake(p,1);
      const before=await counts(p);
      await p.locator('#records').focus();
      await p.keyboard.press('Enter');
      const selected=item('1-12','#recent');
      await p.locator(selected).focus();
      await p.keyboard.press('Space');
      assert.equal(await p.locator('#cancel').evaluate(b=>document.activeElement===b),true);
      await p.setViewportSize({width:320,height:568});
      assert.equal(await p.locator('#review article').getAttribute('aria-label'),'서림숲점 12번');
      await p.keyboard.press('Escape');
      await p.locator('#decision').waitFor({state:'hidden'});
      assert.equal(await p.locator(selected).evaluate(b=>document.activeElement===b),true);
      assert.deepEqual(await counts(p),before);
      await p.keyboard.press('Escape');
      await p.locator('#history').waitFor({state:'hidden'});
      assert.equal(await p.locator('#records').evaluate(b=>document.activeElement===b),true);
      assert.deepEqual(await counts(p),before);
      await tap(p,shop(2));
      assert.equal((await snapshot(p)).filter,'booked');
    });

    for(const [width,height,px] of [[375,667,16],[844,390,16],[320,384,32]]){
      await t.test(width+'×'+height+' · 같은 곳 반복과 의도한 확인·취소',async t=>{
        const p=await open(t,browser,width,height);
        await p.evaluate(px=>{document.documentElement.style.fontSize=px+'px'},px);
        await tap(p,shop(1));
        for(const key of ['1-12','1-15']){
          const before=await counts(p);
          await repeat(p,item(key));
          assert.equal(await p.locator('#decision').isVisible(),true);
          await tap(p,'#cancel');
          assert.deepEqual(await counts(p),before);
          await tap(p,item(key),'#confirm');
        }
        assert.deepEqual(await counts(p),[[3,2],[3,1],[1,1]]);
        await p.locator('#records').scrollIntoViewIfNeeded();
        if(px===32){
          await p.evaluate(()=>scrollTo(0,49));
          assert.equal(await p.evaluate(()=>scrollY),49);
        }
        const before=await snapshot(p);
        await repeat(p,'#records');
        assert.equal(await p.locator('#history').isVisible(),true);
        await repeat(p,'#back');
        assert.equal(await p.locator('#history').isVisible(),false);
        assert.deepEqual(await snapshot(p),before);
        await tap(p,'#records');
        await repeat(p,item('1-12','#recent'));
        assert.equal(await p.locator('#decision').isVisible(),true);
        await tap(p,'#confirm','#back');
        assert.deepEqual(await counts(p),[[3,2],[4,2],[1,1]]);
      });
    }

    await t.test('접수표와 중첩 확인창 자동 진단',async t=>{
      const p=await open(t,browser);
      for(const path of [[],['#records'],[item('0-10','#recent')]]){
        await tap(p,...path);
        const report=await inspectAxe(p);
        if(report.incomplete.length)t.diagnostic(JSON.stringify(report.incomplete));
        assert.deepEqual(report.violations,[]);
      }
    });
  });
}
