import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contrast, ink} from '../research/ink.mjs';
import {engines, mobile} from '../research/mobile.mjs';

test('반올림하기 전의 색 대비로 경계를 구별한다', () => {
  const white=[255,255,255], black=[0,0,0];
  assert.equal(contrast(black,black),1);
  assert.equal(contrast(white,black),21);
  assert.ok(contrast(white,[118,118,118])>4.5);
  assert.ok(contrast([119,119,119],white)<4.5);
});

const pageSource= `<!doctype html>
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <style>
    body{margin:0;background:white;color:black}
    p{margin:0;font:700 25px/1.4 sans-serif}
    #split{background:linear-gradient(to right, #000 0 40px, #fff 40px)}
    #invisible{background:black}
    #gone{opacity:0}
    #wash{opacity:.5}
    #badge{color:white;background:black}
  </style>
  <p id="plain">ABC</p><p id="invisible">ABC</p><p id="split">ABCDEFG</p>
  <p id="gone">ABC</p><p id="wash">ABC</p><p id="parent"><span>ABC</span></p>
  <svg width="120" height="36" id="badge"><path fill="currentColor" d="M5 5h30v25h-30Z"/></svg>`;

for (const [name, engine] of Object.entries(engines)) {
  test(name + ' · 같은 색도 획이 있고, 덮인 글자에는 판정할 표본이 없다',async t=>{
    const browser=await engine.launch();
    t.after(()=>browser.close());
    const {page,issues}=await mobile(browser,pageSource,{width:360,height:760});
    const [normal,hidden,partial,gone,washed,badge]=await ink(page,{
      text:'#plain,#invisible,#split,#gone,#wash', svg:'#badge',
    });
    assert.equal(normal.solid.ratio,21);
    assert.equal(hidden.solid.ratio,1);
    assert.equal(partial.solid.ratio,1);
    assert.ok(partial.solid.point[0]<40);
    assert.equal(gone.solid,null);
    assert.equal(gone.edge,null);
    assert.equal(washed.solid,null);
    assert.ok(washed.edge);
    assert.equal(badge.solid.ratio,21);
    assert.equal(badge.solid.count,750);
    assert.equal(badge.reference,null);
    await assert.rejects(ink(page,{text:'#absent'}),/No labels matched/);
    await assert.rejects(ink(page,{text:'#parent'}),/sRGB text leaves/);
    assert.deepEqual(issues,[]);
  });
}
