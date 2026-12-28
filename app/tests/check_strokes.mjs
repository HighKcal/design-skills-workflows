/** The same five cuts, seen through two independent event streams. */
import assert from 'node:assert/strict';
import {engines} from '../research/mobile.mjs';
import {fileApp} from '../research/file-app.mjs';
import {touch} from '../research/touch.mjs';
import {stroke,cuts} from '../research/cases/strokes.mjs';

function simplify(points) {
  return points.filter(([x,y],i)=>!i || x!==points[i-1][0] || y!==points[i-1][1]);
}
function offsets(requested,observed) {
  // Largest distance of a requested vertex to the delivered line segments.
  // Not a timing metric or a statement about the app's own interpolation.
  assert.ok(observed.length>=2);
  const error = requested.map(([x,y])=> Math.min(...observed.slice(1).map(([u,v],i)=>{
    const [a,b] = observed[i];
    const dx=u-a, dy=v-b;
    const t=Math.min(1,Math.max(0, ((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(x-a-t*dx,y-b-t*dy);
  })));
  const worst=error.indexOf(Math.max(...error));
  return {count:observed.length,worst,miss:+error[worst].toFixed(2)};
}

for (const [engine, api] of Object.entries(engines)) {
  const browser = await api.launch();
  try {
    for (const [width,height,radius,angle,turn] of [[360,760,148,-105,1],[430,850,324,-75,-1]]) {
      const frame={tip:[180.2,463.4],radius,angle,turn};
      const {page,context,issues}=await fileApp(browser,'tests/fixtures/gesture.html',{width,height});
      try {
        for (const pad of [5,0,-2,17]) for (const kind of cuts) {
          const path=stroke(frame,kind,{pad});
          const {events,start,end}=await touch(page,path);
          assert.deepEqual(start,end);
          const {path:seen,count,active}=await page.evaluate(()=>window.seen());
          assert.ok(!active && count>0);
          const stream=names=>simplify(events.filter(e=>e.trusted && names.includes(e.type))
                                      .map(e=>[e.x,e.y]));
          const pointer=stream(['pointerdown','pointermove']);
          const finger=stream(['touchstart','touchmove','touchend']);
          assert.deepEqual(pointer,simplify(seen));
          assert.deepEqual(pointer,path);
          if (engine==='webkit' || pad===17) assert.deepEqual(finger,path);
          for (const e of ['pointerup','touchend']) assert.ok(events.some(v=>v.type===e && v.trusted));
          const p=offsets(path,pointer), t=offsets(path,finger);
          console.log(JSON.stringify({engine,version:browser.version(),width,radius,pad,kind,
            sent:path.length,p,t,early:finger[1],requested:path[1]}));
        }
        assert.deepEqual(issues,[]);
      } finally { await context.close() }
    }
  } finally {await browser.close()}
}
