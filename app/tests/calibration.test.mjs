import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engines, mobile, inspectLayout } from '../research/mobile.mjs';
import { expectRecords } from '../research/records.mjs';

// Calibration only. The reference is independent of the prototype and its order.
const reference = [
  { id: '인화 신청서·서쪽', marked: true, phase: '완료' },
  { id: '인화 신청서·동쪽', marked: false, phase: '실패' },
];
const changed = (i, delta) => reference.map((row, j) => i === j ? { ...row, ...delta } : row);

test('같은 수의 표시를 엉뚱한 대상에 붙여도, 누락·중복해도 실패', () => {
  const swapped = reference.map((row, i) => ({ ...row, marked: !reference[i].marked }));
  const count = items => items.filter(item => item.marked).length;
  assert.equal(count(swapped), count(reference)); // the naive check would pass
  expectRecords(reference.toReversed(), reference);
  for (const bad of [swapped, changed(1, { phase: '완료' }), changed(0, { phase: undefined }),
    reference.slice(1), [...reference, reference[0]], changed(1, { id: '' })]) {
    assert.throws(() => expectRecords(bad, reference), assert.AssertionError);
  }
});

function mock(fault) {
  return `<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width">
  <meta charset="utf-8"><title>인화 신청</title>
  <style>strong{display:block;${fault === 'crop' ? 'width:74px;overflow:hidden;white-space:nowrap' : ''}}
  button{padding:14px}</style>
  <main></main><button>표시 순서 바꾸기</button>
  <script>
  let data=JSON.parse(localStorage.getItem('mock')) || [
    ['인화 신청서·서쪽',true,'완료'],['인화 신청서·동쪽',false,'대기']];
  const fault='${fault}';
  function show(){
    document.querySelector('main').innerHTML=data.map(([title,mark,phase],i)=>
      '<section><strong>'+title+'</strong><small>'+((fault==='swap'?data[1-i][1]:mark)?'표시':'일반')+
      '</small><p>'+(fault==='false-success'&&phase==='실패'?'완료':phase)+'</p>'+
      (phase==='대기'?'<button>신청</button>':'')+'</section>').join('');
    const send=document.querySelector('section button');
    if(send && fault!=='inert') send.onclick=()=>{
      data.find(r=>r[2]==='대기')[2]='실패';
      if(fault!=='lost')localStorage.setItem('mock',JSON.stringify(data));
      show();
    };
  }
  document.querySelector('body>button').onclick=()=>{data.reverse();show()};
  show();
  </script></html>`;
}

async function read(page) {
  return page.locator('section').evaluateAll(rows => rows.map(row => ({
    id: row.querySelector('strong').innerText,
    marked: row.querySelector('small').innerText === '표시',
    phase: row.querySelector('p').innerText,
  })));
}

test('보이는 텍스트·저장·조작·잘림을 분리한 실패 대조', async t => {
  const browser = await engines.chromium.launch();
  t.after(() => browser.close());
  for (const fault of ['none', 'swap', 'false-success', 'lost', 'inert', 'crop']) {
    const { page, context, issues } = await mobile(browser, mock(fault), { width: 320 });
    try {
      await page.getByRole('button', { name: '신청' }).tap();
      const reversed = page.getByRole('button', { name: '표시 순서 바꾸기' });
      for (let n = 0; n < 2; n++) {
        const actual = await read(page);
        if (['swap', 'false-success', 'inert'].includes(fault)) {
          assert.throws(() => expectRecords(actual, reference), assert.AssertionError);
        } else {
          expectRecords(actual, reference);
        }
        assert.equal((await inspectLayout(page)).clipped.length, fault === 'crop' ? 2 : 0);
        await reversed.tap();
      }
      await page.reload();
      const restored = await read(page);
      if (fault === 'lost') assert.throws(() => expectRecords(restored, reference), assert.AssertionError);
      if (fault === 'none') expectRecords(restored, reference);
      assert.deepEqual(issues, []);
    } finally {
      await context.close();
    }
  }
});
