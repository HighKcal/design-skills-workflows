/** Extended keyboard and reflow diagnostics. Uses synthetic performances in the local example. */
import assert from 'node:assert/strict';
import {engines,mobile,stressText} from '../research/mobile.mjs';
import {cardFrames,insideWindow,shownAfterKey,verifyLayout} from '../research/cases/lineup-window.mjs';

const source='examples/soriseom/index.html';
const views=['one','two'];
const primary=[
  [320,568,1.3],[320,568,2],[390,844,2],[768,480,1.5],
  [320,480,2],[360,640,2],[375,600,2],[390,568,2],[390,480,2],[568,320,1.3],
  [568,320,2],[667,375,2],[844,390,2],[480,320,1.5],[320,480,1.5],[844,390,1.3],
];
const other=[
  [480,320,2],[520,320,1.8],[540,320,1.65],[500,320,1.25],[375,375,1.5],
  [430,360,2],[390,330,1.75],[568,320,1.6],[568,320,1.69],[600,360,1.7],
  [844,390,1.7],[720,320,1.45],[320,568,1],[390,844,1],[430,850,1],
  [430,932,1],[667,375,1],[540,520,1.64],[430,330,1.4],
];
const windows=[
  [320,568],[360,640],[390,568],[480,320],[520,320],[540,320],[568,320],
  [667,375],[844,390],[768,480],[390,844],[376,520],[430,360],
];

async function start(browser,view,width,height) {
  const app=await mobile(browser,source,{width,height,reducedMotion:'reduce'});
  await app.page.goto('https://app.test/#'+view);
  await app.page.locator('nav a[href="#'+view+'"][aria-current=page]').waitFor();
  await app.page.evaluate(async()=>{await document.fonts.ready});
  return app;
}

async function exercise(browser,[width,height,scale],view,counts) {
  const {page,context,issues}=await start(browser,view,width,height);
  try {
    if (scale!==1) await stressText(page,scale);
    const button=index=>page.locator('.event').nth(index);
    const press=key=>page.keyboard.press(key);
    const read=async(index,action,expected)=>{
      const frames=await cardFrames(button(index));
      const selected=await page.locator('.event[aria-pressed=true]').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.index)));
      assert.deepEqual(selected,expected);
      ++counts.states;
      for (const [i,frame] of frames.entries()) {
        for (const k of ['focus','center','title','mark','hours','flat']) {
          if(!frame[k]) counts.missing[i][k]=(counts.missing[i][k]??0)+1;
        }
        if(!insideWindow(frame)) ++counts.outside[i];
      }
      if(!shownAfterKey(frames)) {
        if(counts.failed<4) console.log({width,height,scale,view,index,action,frames});
        ++counts.failed;
      }
    };
    await button(0).focus();
    await press('Space');
    await read(0,'first',[0]);
    for (let i=1;i<6;i++) {await press('Tab'); await read(i,'forward',[0])}
    await press('Enter');
    await read(5,'next',[0,5]);
    for (let i=4;i>0;i--) {await press('Shift+Tab'); await read(i,'back',[0,5])}
    await press('Space');
    await read(1,'limit',[0,5]);
    const notice=await page.locator('#notice').boundingBox();
    assert.ok(notice.height && notice.y>=0 && notice.y+notice.height<=height+.5);
    await press('Shift+Tab'); await read(0,'back',[0,5]);
    await press('Tab'); await read(1,'forward',[0,5]);
    await page.locator('#clear').focus();
    await press('Enter');
    await read(5,'clear',[]);
    assert.deepEqual(issues,[]);
  } finally {await context.close()}
}

async function layout(browser) {
  let n=0;
  for (const view of views) {
    const {page,context,issues}=await start(browser,view,320,568);
    try {
      for (const [width,height] of windows) {
        await page.setViewportSize({width,height});
        for (const scale of [1,1.2,1.3,1.4,1.5,1.6,1.65,1.69,1.75,1.8,1.9,2]) {
          await page.reload();
          await page.locator('nav a[href="#'+view+'"][aria-current=page]').waitFor();
          await page.evaluate(async()=>{await document.fonts.ready});
          if (scale!==1) await stressText(page,scale);
          try {await verifyLayout(page,width,false)}
          catch (error) {console.error({width,height,scale,view}); throw error}
          ++n;
        }
      }
      assert.deepEqual(issues,[]);
    } finally {await context.close()}
  }
  return n;
}

const [engine='all',mode='all']=process.argv.slice(2);
assert.ok(engine==='all' || Object.hasOwn(engines,engine));
assert.ok(['all','keys','layout'].includes(mode));
for (const [name,api] of Object.entries(engines)) {
  if (engine!=='all' && engine!==name) continue;
  const browser=await api.launch();
  try {
    if (mode!=='layout') {
      for (const list of [primary,other]) {
        const counts={states:0,failed:0,outside:[0,0,0],missing:[{},{},{}]};
        for (const spec of list) for (const view of views) await exercise(browser,spec,view,counts);
        assert.equal(counts.states,15*views.length*list.length);
        console.log(name,browser.version(),JSON.stringify(counts));
        if (counts.failed) process.exitCode=1;
      }
    }
    if (mode!=='keys') console.log(name,'layout',await layout(browser));
  } finally {await browser.close()}
}
