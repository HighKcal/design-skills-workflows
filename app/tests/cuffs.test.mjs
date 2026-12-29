import {test} from 'node:test';
import assert from 'node:assert/strict';
import {at,stitches,situation,walk,visit,full} from '../research/cases/cuffs.mjs';
import {engines,mobile} from '../research/mobile.mjs';
import {paintedRow} from '../research/cases/yarn.mjs';
import {seam} from '../research/cases/cuffs-edge.mjs';
import {check,openTrial,press,settle,source} from '../research/cases/cuffs-play.mjs';
import {displayed} from '../research/cases/cuffs-ui.mjs';

// Written independently in knitting order before the delivery files were opened.
const threads=[
  ['귤쪽쪽쪽귤귤귤쪽','쪽귤귤귤쪽쪽쪽귤'],
  ['쪽귤쪽귤쪽쪽쪽귤','귤쪽귤쪽귤귤귤쪽'],
  ['쪽쪽귤쪽쪽귤쪽귤','귤귤쪽귤귤쪽귤쪽'],
  ['귤쪽쪽귤쪽쪽쪽귤','쪽귤귤쪽귤귤귤쪽'],
  ['쪽귤쪽쪽귤귤귤쪽','귤쪽귤귤쪽쪽쪽귤'],
  ['귤쪽귤쪽쪽귤쪽쪽','쪽귤쪽귤귤쪽귤귤'],
  ['쪽쪽쪽귤쪽쪽귤쪽','귤귤귤쪽귤귤쪽귤'],
  ['쪽귤쪽쪽귤쪽쪽귤','귤쪽귤귤쪽귤귤쪽'],
];

test('귤등 · 양손의 원도안 여덟 줄과 실제로 잡을 실 1,920코',()=>{
  for (const [side,hand] of ['L','R'].entries()){
    let done=0;
    for(const repeat of [1,2,3]) for(const [line,pair] of threads.entries()){
      const expected=pair[side],next=at(hand,done).next;
      assert.deepEqual(next,{number:done+1,repeat,row:line+1,
        face:[...expected].reverse().join(''),start:expected,round:expected.repeat(5)});
      done++;
    }
    assert.equal(at(hand,done).next,null);
  }
  for(const count of [-1,25,0.1,undefined,NaN,'8'])assert.throws(()=>at('L',count));
  for(const row of [0,25,0.1,undefined])assert.throws(()=>stitches('L',row));
  assert.throws(()=>at('X',2));
  assert.throws(()=>walk(['L++']));
  assert.throws(()=>walk(Array(10).fill('R+')));
});

test('귤등 · 한 바퀴를 다 맞혀도 거울 반전이나 실 교환 실수를 놓친다',()=>{
  const reverse=s=>[...s].reverse().join('');
  assert.equal(reverse(threads[0][0]),threads[0][1]);
  for(const hand of [0,1]){
    // An upside-down chart and reversed reading direction cancel on rows 3 and 6.
    for(const row of [3,6])assert.equal(threads[row-1][hand],reverse(threads[8-row][hand]));
    const fourth=threads[3][hand];
    assert.equal(fourth.slice(0,3),reverse(fourth).slice(0,3));
    assert.notEqual(fourth[3],reverse(fourth)[3]);
    assert.equal(threads[6][hand][0],threads[7][hand][0]);
    assert.notEqual(threads[6][hand][1],threads[7][hand][1]);
  }
  const initial=[threads[7][0],threads[7][1]];
  const wrong=[];
  for (const row of [7,0]) for (const mirror of [false,true]) for (const swap of [true,false]){
    if(row===7 && !mirror && swap)continue;
    wrong.push([0,swap?1:0].map(k=>mirror?reverse(threads[row][k]):threads[row][k]));
  }
  const passes=points=>wrong.filter(pair=>pair.every((row,h)=>points.every(i=>row[i]===initial[h][i])));
  assert.equal(wrong.length,7);
  for(let i=0;i<8;i++)assert.ok(passes([i]).length>0);
  assert.deepEqual(passes([0,2]),[]);
});

test('귤등 · 보기와 한쪽 정정, 두 짝의 마감과 다시 풀기',()=>{
  const path=walk(visit);
  assert.deepEqual(path.map(s=>[s.L.done,s.R.done]),[
    [7,15],[8,15],[8,15],[8,16],[8,16],[7,16],[6,16],[7,16],[7,16],
  ]);
  const a=path[1].L.next.start,b=path[2].R.next.start;
  assert.equal(a.slice(0,2),b.slice(0,2));
  assert.notEqual(a[2],b[2]);
  const all=walk(full);
  assert.equal(all.length,76);
  assert.equal(all.filter(s=>s.complete).length,2);
  assert.deepEqual(all.slice(-4).map(s=>[s.L.done,s.R.done,s.complete]),
    [[24,23,false],[24,24,true],[24,23,false],[24,24,true]]);
  assert.ok(all.some(s=>!s.L.done && !s.R.done));
  assert.deepEqual(situation(),{L:path[0].L,R:path[0].R,complete:false});
});

for(const [name,engine] of Object.entries(engines)){
  test(name+' · 안내를 그대로 두고 여덟 코의 실제 표시만 바꾼 경우',async t=>{
    const browser=await engine.launch();
    t.after(()=>browser.close());
    const face=stitches('L',8).face;
    const demo=`<!doctype html><meta name="viewport" content="width=device-width">
      <style>
        main{display:flex;gap:2px}
        i{position:relative;width:34px;height:32px;background:#1b3258}
        i.warm{background:#eb793d}
        .stagger i:nth-child(2){top:35px}
        .overlap i:nth-child(2){left:-5px}
        main.wrong{flex-direction:row-reverse}
        .covered i:nth-child(3)::after{content:"";position:absolute;inset:0;background:#faf6ec;pointer-events:none}
        .split i:first-child{background:linear-gradient(90deg,#163153 50%,#ef752c 50%)}
      </style><main aria-label="${face}">${[...face].map(v=>'<i class="'+(v==='귤'?'warm':'')+'"></i>').join('')}</main>`;
    const {page,issues}=await mobile(browser,demo,{width:320,height:568});
    const sample=async cls=>{
      const rects=await page.evaluate(cls=>{
        document.querySelector('main').className=cls;
        return [...document.querySelectorAll('i')].map(el=>{
          const r=el.getBoundingClientRect();
          return [r.x,r.y,r.width,r.height];
        }).sort((a,b)=>a[0]-b[0]);
      },cls);
      const image=(await page.screenshot()).toString('base64');
      const sample=await page.evaluate(paintedRow,{rects,image});
      assert.equal(await page.locator('main').getAttribute('aria-label'),face);
      return sample.face;
    };
    assert.equal(await sample(''),face);
    assert.equal(await sample('wrong'),[...face].reverse().join(''));
    assert.equal(await sample('covered'),face.slice(0,2)+'?'+face.slice(3));
    assert.equal(await sample('split'),'?'+face.slice(1));
    await assert.rejects(sample('stagger'),/cell geometry/);
    await assert.rejects(sample('overlap'),/cell geometry/);
    assert.deepEqual(issues,[]);
  });
}

test('귤등 · 단추를 맞바꿔도 경계와 접촉 좌표는 고정한다',()=>{
  const a={x:15.25,y:624,width:110.5,height:52};
  const b={x:136.75,y:630,width:204,height:56};
  const c={x:24,y:685,width:312,height:56};
  const gap=seam(a,b);
  assert.deepEqual(gap,seam(b,a));
  assert.equal(gap.end-gap.start,11);
  assert.deepEqual(gap.positions,[[124,653],[126,653],[131,653],[136,653],[138,653]]);
  assert.deepEqual(seam(a,c).positions,[[75,675],[75,676],[75,681],[75,684],[75,686]]);
  assert.throws(()=>seam(a,{...c,x:150}),/diagonal/);
  assert.throws(()=>seam(a,{...a,x:33}),/overlapping/);
});

for(const [name,engine] of Object.entries(engines)){
  test(name+' · 마지막 단이 남아도 다음에 잡을 실 안내는 사라진다',async t=>{
    const browser=await engine.launch();
    let trial;
    t.after(async()=>{
      try{await trial?.close();}
      finally{await browser.close();}
    });
    trial=await openTrial({browser,file:source('after01'),width:360});
    const {p,ui}=trial;
    const tap=async sel=>{
      await press(p,sel);
      await settle(p);
    };
    await tap(ui.edit);
    await tap(p.locator(ui.choice).filter({hasText:/^23$/}));
    await tap(ui.apply);
    const read=()=>p.evaluate(displayed,ui);
    const before=await read();
    assert.equal(before.next,24);
    assert.ok(before.first.includes('쪽빛'));
    await tap(ui.plus);
    const done=await read();
    assert.equal(done.marked,24);
    assert.equal(done.next,null);
    assert.deepEqual(done.done,[24,15]);
    const old=p.locator('#reading .yarn');
    assert.equal(await old.isVisible(),false);
    assert.ok((await old.textContent()).includes('쪽빛'));
    assert.equal(done.first,'');
    await tap(ui.minus);
    assert.deepEqual(await read(),before);
  });
}

test('귤등 · 마감 제목에 완료 문자열만 남거나 다음 실이 남는 반례',()=>{
  const done={kind:'braid',overflow:0,pressed:['L'],done:[24,15],
    next:null,marked:24,end:'왼손 완성! 오른손은 16단부터 떠요.',first:''};
  const assertEnd=read=>check(situation(24),'L',read,null);
  assertEnd(done);
  for(const change of [{end:'미완료 · 25단 시작'},{end:'왼손 완성! 오른손은 15단부터 떠요.'},
    {end:'두 짝 완성!'},{first:'쪽빛 1코'}]){
    assert.throws(()=>assertEnd({...done,...change}),assert.AssertionError);
  }
});

test('귤등 · 첫 실을 바꿔 이웃 도안을 빼도 통과하던 반례',()=>{
  const row={kind:'tiers',overflow:0,pressed:['L'],done:[7,15],next:8,
    first:'쪽빛부터',end:'',marked:8,groups:[1,2,1,2,1,1]};
  const {face}=stitches('L',8);
  const ink={face,near:{face}};
  check(situation(),'L',row,ink);
  assert.throws(()=>check(situation(),'L',{...row,first:'쪽빛1코'},{face}),assert.AssertionError);
  assert.throws(()=>check(situation(),'L',{...row,first:row.first+' 25단 시작'},ink),assert.AssertionError);
});
