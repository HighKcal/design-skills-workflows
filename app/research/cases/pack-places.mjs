/** Locate risky placements to try by touch. Scripted clicks here have no pointer. */
import assert from 'node:assert/strict';
import {realpath} from 'node:fs/promises';
import {resolve} from 'node:path';
import {engines,mobile} from '../mobile.mjs';

const [source='examples/overnight/index.html',mode='check',...extra]=process.argv.slice(2);
assert.ok(!extra.length && ['check','observe'].includes(mode));
assert.match(source,/^(?:examples\/overnight\/index|\.local\/[\w-]+(?:\/[\w-]+)*)\.html$/);
assert.equal(await realpath(source),resolve(source));
const views=[[390,844],[320,568],[375,667],[844,580],[844,390],[320,420],[360,760],
  [430,850],[690,360],[620,320],[1024,768],[384,260],[680,275]];

function measure() {
  const records=[];
  const byId=id=>document.getElementById(id);
  function rect(el) {
    const {left,top,right,bottom}=el.getBoundingClientRect();
    return [left,top,right,bottom].map(Math.round);
  }
  const distance=(a,b)=>Math.max(a[1]-b[3], b[1]-a[3], a[0]-b[2], b[0]-a[2]);
  const seen=button=>{
    const [l,t,r,b]=rect(button);
    return button.contains(document.elementFromPoint((l+r)/2,(t+b)/2));
  };
  for (const opener of document.querySelectorAll('[data-item],#undo,#clear')) {
    const role=opener.id||opener.dataset.item;
    for (const block of ['nearest','center','end']) {
      opener.scrollIntoView({block});
      const area=rect(opener);
      if (records.some(r=>r.role===role && r.area[1]===area[1])) continue;
      opener.click();
      if (!byId('confirm').open) throw new Error('Missing question for '+role);
      const yes=rect(byId('yes')),cancel=rect(byId('cancel'));
      const choices=[cancel[0],Math.min(cancel[1],yes[1]),yes[2],Math.max(cancel[3],yes[3])];
      const text=byId('receipt')||byId('confirm');
      records.push({role,block,area,yes,cancel,gap:distance(choices,area),danger:distance(yes,area),
        start:rect(byId('question'))[1]-rect(byId('confirm'))[1],
        missed:!seen(byId('yes')) || !seen(byId('cancel')),scroll:text.scrollHeight-text.clientHeight});
      byId('cancel').click();
    }
  }
  return records;
}

for (const [name,engine] of Object.entries(engines)) {
  const browser=await engine.launch();
  const rows=[];
  try {
    for (const [width,height] of views) {
      const {page,context,issues}=await mobile(browser,source,{width,height});
      try {
        for (const sel of ['#batch','[data-phase="1"]','#batch','[data-phase="0"]']) await page.locator(sel).tap();
        for (const percent of [100,130,200]) {
          if (percent>100) await page.addStyleTag({content:':root{font-size:'+percent+'%}'});
          const size=await page.locator('html').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
          assert.ok(Math.abs(size-16*percent/100)<.1);
          const list=await page.evaluate(measure);
          assert.deepEqual([...new Set(list.map(r=>r.role))].sort(),['0','1','2','3','clear','undo']);
          for (const item of list) {
            const row={name,width,height,percent,...item};
            rows.push(row);
            console.log(JSON.stringify(row));
          }
        }
        assert.deepEqual(issues,[]);
      } finally {await context.close()}
    }
    const count=condition=>rows.filter(condition).length;
    const result={positions:rows.length,overlap:count(r=>r.gap<0),erase:count(r=>r.danger<0),
      above:count(r=>r.start<0),missed:count(r=>r.missed),scroll:count(r=>r.scroll>1),
      minGap:Math.min(...rows.map(r=>r.gap))};
    console.error(name,browser.version(),source,result);
    if (mode==='check') assert.ok(!result.above && !result.missed && result.minGap>0);
  } finally {await browser.close()}
}
