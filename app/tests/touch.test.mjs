import assert from 'node:assert/strict';
import {describe, test, before, after} from 'node:test';
import {fileApp} from '../research/file-app.mjs';
import {engines} from '../research/mobile.mjs';
import {touch} from '../research/touch.mjs';
import {lookupTrial} from '../research/cases/lookup.mjs';

const fixture = 'tests/fixtures/gesture.html';
const moves = [[110,410],[149,361],[224,358],[325,349],[319,302],[182,235]];
const vertical = [[109,437],[109,403],[109,367],[109,332],[109,281],[109,241],[109,207]];
const button = [[324,380]];
const rows = (t,type) => t.events.filter(e => e.type === type);
const state = page => page.evaluate(() => window.seen());
const coords = list => list.map(e => [e.x,e.y]);
function seen(t, path, target='canvas') {
  assert.deepEqual(t.path,path);
  assert.deepEqual(t.start,t.end);
  for (const [down,move,up] of [['pointerdown','pointermove','pointerup'],['touchstart','touchmove','touchend']]) {
    const line = t.events.filter(e => [down,move,up].includes(e.type));
    assert.deepEqual(line.map(e => e.type),[down,...path.slice(1).map(() => move),up]);
    assert.deepEqual(coords(line),[...path,path.at(-1)]);
    assert.ok(line.every(e => e.id === line[0].id && e.trusted && e.target === target));
    if (down === 'pointerdown') assert.ok(line.every(e => e.pointer === 'touch'));
  }
}

for (const [name,engine] of Object.entries(engines)) {
  describe(name + ' · 오프라인 한 손가락 입력', () => {
    let browser;
    before(async () => { browser = await engine.launch() });
    after(async () => { await browser?.close() });
    async function open(t,width=360,height=760) {
      const {page,context,issues} = await fileApp(browser,fixture,{width,height});
      t.after(async () => {
        await context.close();
        assert.deepEqual(issues,[]);
      });
      return page;
    }
    for (const [width,height] of [[360,760],[430,850]]) {
      test(width + ' · 밖으로 그린 선은 옆 버튼을 누르지 않고 손을 뗀 뒤의 탭은 한 번 누른다',async t=>{
        const page = await open(t,width,height);
        let checkpoint;
        const trace = await touch(page,moves,{onPoint:async i => {
          if (i === 3) checkpoint = await state(page);
        }});
        seen(trace,moves);
        assert.deepEqual(checkpoint.path,moves.slice(0,4));
        assert.ok(checkpoint.count > 0 && checkpoint.active);
        const done = await state(page);
        assert.deepEqual(done.path,moves);
        assert.ok(done.count > checkpoint.count && !done.active);
        assert.equal(done.clicks,0);
        const activated = await touch(page,button,{settleMs:400});
        seen(activated,button,'button');
        assert.equal(rows(activated,'click').length,1);
        assert.equal((await state(page)).clicks,1);
      });
    }
    test('한 점을 누르는 동안 이동을 만들지 않고 창에 놓인 결과를 따로 읽는다',async t=>{
      const {page,context,issues}=await fileApp(browser,'tests/fixtures/press.html',{width:360,height:760});
      t.after(async()=>{await context.close();assert.deepEqual(issues,[])});
      const point=[[168,360]], value=()=>page.locator('button').innerText().then(Number);
      const held=[];
      const down=await touch(page,point,{stationary:true,onPoint:async i=>held.push([i,await value()])});
      assert.deepEqual(held,[[0,0]]);
      seen(down,point,'button');
      const before=await value();
      assert.equal(rows(down,'click').length,before);
      const tap=await touch(page,point,{recordEvents:false,settleMs:400});
      assert.deepEqual(tap,{path:point,start:[0,0],end:[0,0],events:null});
      assert.equal(await value(),before+1);
      const stop=await touch(page,point,{stationary:true,cancel:true});
      for (const type of ['pointercancel','touchcancel']) assert.equal(rows(stop,type).length,1);
      for (const type of ['pointerup','touchend','click']) assert.equal(rows(stop,type).length,0);
      assert.equal(await value(),before+1);
    });
    test('취소 전 빈 조회와 취소 뒤 위치 확인이 다음 두 탭에 미치는 영향을 구분한다',async()=>{
      await lookupTrial(browser,'button','calibrate');
      for(const mode of ['tap-box','bare','missing','box-after']){
        const {before,once,later,twice}=await lookupTrial(browser,'button',mode);
        const stalled=name==='webkit'&&mode==='missing';
        assert.deepEqual([before,once,later,twice],stalled?[8,8,8,8]:[8,9,9,10],mode);
      }
    });
    test('중단된 선을 남기지 않고 다음 선을 끝까지 받는다',async t=>{
      const page = await open(t);
      const cancelled = await touch(page,vertical.slice(0,3),{cancel:true});
      for (const type of ['touchcancel','pointercancel']) assert.equal(rows(cancelled,type).length,1);
      for (const type of ['touchend','pointerup']) assert.equal(rows(cancelled,type).length,0);
      assert.deepEqual(await state(page),{path:[],clicks:0,active:false,count:0});
      seen(await touch(page,moves),moves);
      assert.deepEqual((await state(page)).path,moves);
    });
    test('스크롤 중단과 완료를 나누고 문서 원점이 아닌 창 좌표를 보낸다',async t=>{
      const page = await open(t);
      await page.evaluate(() => window.scrollTo(0,40));
      const trace = await touch(page,vertical);
      seen(trace,vertical);
      assert.deepEqual(trace.start,[0,40]);
      await page.evaluate(() => document.querySelector('canvas').style.touchAction = 'auto');
      const scrolling = await touch(page,vertical,{settleMs:220});
      assert.equal(rows(scrolling,'touchend').length,1);
      if (name === 'chromium') {
        assert.ok(scrolling.end[1] > 40);
        assert.equal(rows(scrolling,'pointercancel').length,1);
        assert.equal(rows(scrolling,'pointerup').length,0);
      } else {
        // The headless WebKit input protocol does not exercise default panning here.
        seen(scrolling,vertical);
      }
    });
    test('화면이 밀려 4px만 벗어나도 시작한 곳이 달라진다',async t=>{
      const page = await open(t);
      await page.evaluate(() => window.scrollTo(0,40));
      const outside = [[109,464],[109,427],[109,391],[109,350]];
      const trace = await touch(page,outside,{settleMs:220});
      assert.deepEqual(trace.start,[0,40]);
      assert.notEqual(rows(trace,'pointerdown')[0].target,'canvas');
      assert.notEqual(rows(trace,'touchstart')[0].target,'canvas');
      assert.equal((await state(page)).count,0);
    });
    test('작은 이동을 포인터와 터치 양쪽에서 확인한다',async t=>{
      const page = await open(t);
      const small = [[100,400],[102,399],[106,396]];
      const trace = await touch(page,small);
      assert.deepEqual(coords(rows(trace,'pointermove')),small.slice(1));
      assert.equal(rows(trace,'touchmove').length,name === 'chromium' ? 0 : 2);
    });
    test('여백을 짚은 탭의 실제 적용과 수신기·위치 조회의 영향을 분리한다',async()=>{
      async function measure(gap,x,mode){
        // Start before any locator/waitForFunction has installed listeners.
        const {page,context,issues}=await fileApp(browser,'tests/fixtures/step-pair.html',
          {width:360,height:760});
        try{
          const hit=await page.evaluate(({gap,x})=>{
            window.setup(gap,'click',false);
            return document.elementFromPoint(x,373).id;
          },{gap,x});
          assert.equal(hit,'row');
          if(mode==='locator')assert.equal((await page.locator('#minus').boundingBox()).width,96);
          if(mode==='condition')await page.waitForFunction(()=>!!document.querySelector('#minus'));
          if(mode==='picture')await page.screenshot({scale:'css',caret:'initial'});
          const report=await touch(page,[[x,373]],{recordEvents:mode==='trace',settleMs:450});
          const state=await page.evaluate(()=>({actions:window.actions,value:Number(document.querySelector('output').innerText)}));
          assert.deepEqual(issues,[]);
          if(mode==='trace')assert.deepEqual(coords(rows(report,'touchend')),[[x,373]]);
          else assert.equal(report.events,null);
          assert.equal(state.actions.length,Number(state.value!==8));
          return state;
        }finally{await context.close();}
      }
      const middle=await measure(10,180,'trace');
      assert.equal(middle.value,name==='chromium'?9:7);
      assert.deepEqual(middle.actions[0].slice(2,4),name==='chromium'?[187,373]:[171,364]);
      const raw=await measure(40,170,'plain');
      assert.equal(raw.value,7);
      assert.deepEqual(await measure(40,170,'picture'),raw);
      for(const mode of ['trace','locator','condition']){
        const value=await measure(40,170,mode);
        if(name==='chromium')assert.deepEqual(value,{actions:[],value:8});
        else assert.deepEqual(value,raw);
      }
    });
    test('잘못된 입력과 겹친 접촉을 거르고 도중 예외에도 남은 입력을 닫는다',async t=>{
      const page = await open(t);
      for (const bad of [[],[[1.5,5]],[[5,1],[360,200]],[[0,760]],[[1]],[[5,6,7]]]) {
        await assert.rejects(touch(page,bad),/CSS|path/);
      }
      await assert.rejects(touch(page,moves,{stepMs:-1}),TypeError);
      await assert.rejects(touch(page,button,{cancel:true}),TypeError);
      await assert.rejects(touch(page,button,{onPoint:()=>{}}),TypeError);
      await assert.rejects(touch(page,moves,{stationary:true}),TypeError);
      await assert.rejects(touch(page,button,{stationary:1}),TypeError);
      await assert.rejects(touch(page,moves,{recordEvents:'no'}),TypeError);
      assert.equal((await state(page)).clicks,0);
      await assert.rejects(touch(page,moves,{onPoint:async i => {
        if (i === 1) {
          await assert.rejects(touch(page,button),/previous contact/);
          throw new Error('test interrupted');
        }
      }}),/test interrupted/);
      seen(await touch(page,moves),moves);
      assert.deepEqual((await state(page)).path,moves);
    });
  });
}
