/** Inspect rendered glass at actual screen scale. No production canvas data or colour table. */
import assert from 'node:assert/strict';
import { engines, mobile } from '../mobile.mjs';
import { app, pane, drop, ornament, tap } from './ornaments.mjs';

async function pixels(page, node) {
  const { x,y,width,height }=await page.locator(node).boundingBox();
  const clip={ x: Math.ceil(x), y: Math.ceil(y),
    width: Math.floor(x+width)-Math.ceil(x), height: Math.floor(y+height)-Math.ceil(y) };
  return (await page.screenshot({clip,scale:'device'})).toString('base64');
}

// Compare each material with the other fixed. Positions must be stable before comparison.
async function compare(frames) {
  const shots=await Promise.all(frames.map(async bytes=>{
    const img=new Image();
    img.src='data:image/png;base64,'+bytes;
    await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=img.width;
    canvas.height=img.height;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    return ctx.getImageData(0,0,img.width,img.height);
  }));
  const {width,height}=shots[0];
  if (shots.some(f=>f.width!==width || f.height!==height)) throw Error('size changed');
  const diff=(a,b)=>{
    const rgb=[0,0,0];
    let lo=height, hi=-1, count=0, peak=0;
    for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
      const p=4*(y*width+x);
      const d=[0,1,2].map(i=>shots[a].data[p+i]-shots[b].data[p+i]);
      const delta=Math.max(...d.map(Math.abs));
      peak=Math.max(peak,delta);
      if(delta<24) continue;
      count++;
      lo=Math.min(lo,y); hi=Math.max(hi,y);
      for(let k=0;k<3;k++) rgb[k]+=d[k];
    }
    return {count,lo,hi,peak,mean:rgb.map(x=>Math.round(x/count))};
  };
  // Indices in the order sea/amber, sea/clear, sunset/amber, sunset/clear, grape/amber, grape/clear.
  return {
    width,height,repeat:diff(0,6),
    bodies:[diff(0,2),diff(0,4),diff(2,4),diff(1,3),diff(1,5),diff(3,5)],
    charms:[diff(0,1),diff(2,3),diff(4,5)],
  };
}

async function series(page, animal, meta) {
  if (animal) await tap(page,ornament(animal));
  const frames={large:[],sample:[]};
  for (const key of [0,1,2,3,4,5,0]) {
    await tap(page,pane(Math.floor(key/2)),drop(key%2));
    await page.waitForFunction(()=>!document.querySelector('button:active'));
    frames.large.push(await pixels(page,'#full'));
    frames.sample.push(await pixels(page,ornament(animal)+' canvas'));
  }
  for (const [size,stack] of Object.entries(frames)) {
    const facts=await page.evaluate(compare,stack);
    const {bodies, charms, repeat}=facts;
    console.log(JSON.stringify({...meta,animal,size,...facts}));
    assert.equal(repeat.count,0);
    assert.ok([...bodies,...charms].every(d=>d.count>0));
    assert.ok(Math.max(...bodies.map(d=>d.hi))<Math.min(...charms.map(d=>d.lo)));
    for (const offset of [0,3]) {
      assert.ok(bodies[offset].mean[2]>0);   // sea bluer than sunset
      assert.ok(bodies[offset+1].mean[1]>0); // sea greener than grape
      assert.ok(bodies[offset+2].mean[0]>0); // sunset redder than grape
    }
    assert.ok(charms.every(d=>d.mean[2]<0)); // clear bluer than amber
  }
  await tap(page,'#cancel');
}

const [engine,...extra]=process.argv.slice(2);
assert.ok(!extra.length && Object.hasOwn(engines,engine));
const browser=await engines[engine].launch();
try {
  for (const [width,height,dpr] of [[320,568,1],[360,740,1],[412,820,2],[360,740,3]]) {
    const {page,context,issues}=await mobile(browser,app,{width,height,deviceScaleFactor:dpr});
    for (const i of [0,1]) await series(page,i,{engine,viewport:width,dpr});
    await context.close();
    assert.deepEqual(issues,[]);
  }
} finally { await browser.close(); }
