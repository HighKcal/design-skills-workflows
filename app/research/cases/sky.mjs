/** Compare the eight packing labels and the drawn wordmark against their actual backdrops. */
import assert from 'node:assert/strict';
import {mkdir, readFile, realpath, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {engines, mobile, stressText, inspectLayout} from '../mobile.mjs';
import {ink} from '../ink.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const local=join(root,'.local');
const destination=resolve(process.argv[2] ?? '');
assert.equal(process.cwd(),resolve(root));
assert.equal(dirname(destination),local,'Choose a fresh folder in .local/');
assert.equal(await realpath(local),local);
const file=resolve(process.argv[3] ?? 'examples/overnight/index.html');
assert.ok(file===join(root,'examples/overnight/index.html') ||
  (dirname(dirname(file))===local && file.endsWith('.html')));
assert.equal(await realpath(file),file);
const source=await readFile(file,'utf8');
await mkdir(destination);
const sizes=[
  [360,760,1], [320,568,1], [320,568,2], [844,580,1],
  [844,390,2], [390,844,1.25], [360,760,1.4],
];
const batch='#batch', kitchen='[data-bag="1"]', pack='[data-bag="2"]';
const flows=[
  ['start',[],0], ['packed2',['[data-item="0"]','[data-item="2"]'],2],
  ['packed4',[batch],4], ['kitchen',[kitchen],4], ['packed12',[batch,pack,batch],12],
  ['return0',['button[data-phase="1"]'],0], ['return1',['[data-item="2"]'],1],
  ['return12',[batch,kitchen,batch,pack,batch],12],
];

async function measure(page, stage, scale, done) {
  const night=stage.startsWith('return');
  assert.equal(await page.locator('#summary strong').textContent(),done+(night?'개 확인':'개 챙김'));
  await page.waitForTimeout(200);
  await page.waitForFunction(()=>!document.querySelector('button:active'));
  if (scale!==1) await stressText(page,scale);
  await page.evaluate(async()=>{
    scrollTo(0,0);
    await document.fonts.ready;
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
  });
  const layout=await inspectLayout(page);
  assert.deepEqual([layout.overflow,layout.clipped,layout.small,layout.covered],[0,[],[],[]]);
  const labels=await ink(page,{text:'#summary span,#summary strong,#bags button span,#bags button small',
    svg:'#word'});
  assert.equal(labels.length,9);
  assert.ok(labels.every(label=>label.solid),'No opaque samples');
  if (stage==='packed12' && scale===1.4 && page.viewportSize().width===360) {
    await page.screenshot({path:join(destination,'day-'+page.context().browser().browserType().name()+'.png'),
      fullPage:true});
  }
  const clear=await page.locator('#clear').boundingBox();
  const clipped=clear.y+clear.height-page.viewportSize().height;
  if (scale!==1) await page.evaluate(()=>{
    for (const el of document.querySelectorAll('body,body *'))
      if (el instanceof HTMLElement) el.style.removeProperty('font-size');
  });
  return {labels,clipped};
}

let failures=0;
for (const [name,engine] of Object.entries(engines)) {
  const all=[];
  const browser=await engine.launch();
  try {
    for (const [width,height,scale] of sizes) {
      const {page,context,issues}=await mobile(browser,source,{width,height,reducedMotion:'reduce'});
      try {
        for (const [stage,actions,done] of flows) {
          for (const target of actions) await page.locator(target).tap();
          const key=[name,width,height,scale,stage].join('-');
          const result=await measure(page,stage,scale,done).catch(error=>{
            throw new Error(key,{cause:error});
          });
          const low=result.labels.flatMap(label=>[label.solid,label.edge]
            .filter(part=>part && part.ratio<(label.reference??3)));
          if (low.length) {
            failures++;
            console.log(key,low.map(v=>[v.ratio.toFixed(3),v.point]));
          }
          all.push({key,...result});
        }
        assert.deepEqual(issues,[]);
      } finally {await context.close()}
    }
    await writeFile(join(destination,name+'.json'),JSON.stringify(all,null,2)+'\n');
    console.log(name,browser.version(),all.length,'screens');
  } finally {await browser.close()}
}
console.log(failures,'screens need inspection');
if (failures) process.exitCode=1;
