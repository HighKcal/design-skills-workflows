import assert from 'node:assert/strict';
import { inspectLayout } from '../mobile.mjs';

/** Follow one keyboard target through focus, scrolling and an updated footer. */
export async function cardFrames(card) {
  return card.evaluate(async el=>{
    const scroller=el.closest('main');
    const title=el.querySelector('.name');
    const mark=el.querySelector('.select');
    function measure() {
      const view=scroller.getBoundingClientRect(), box=el.getBoundingClientRect();
      const top=Math.max(view.top,0), bottom=Math.min(view.bottom,innerHeight);
      const left=Math.max(view.left,0), right=Math.min(view.right,innerWidth);
      const within=r=>r.width>0 && r.height>0 && r.top>=top-.5 && r.bottom<=bottom+.5 &&
        r.left>=left-.5 && r.right<=right+.5;
      const hit=(node,r)=>[.1,.5,.9].every(t=>
        node.contains(document.elementFromPoint(r.left+r.width*t,r.top+r.height/2)));
      const text=node=>{
        const range=document.createRange();
        range.selectNodeContents(node);
        const lines=[...range.getClientRects()].filter(r=>r.width && r.height);
        return lines.length>0 && lines.every(r=>within(r) && hit(node,r));
      };
      const high=Math.max(box.top,top), low=Math.min(box.bottom,bottom);
      const indicator=mark.getBoundingClientRect();
      const footer=document.querySelector('footer').getBoundingClientRect();
      return {
        focus:document.activeElement===el,
        center:low-high>40 && el.contains(document.elementFromPoint(box.x+box.width/2,(high+low)/2)),
        title:text(title), mark:within(indicator) && hit(mark,indicator),
        hours:text(el.querySelector('.hours')),
        flat:scrollY===0 && scrollX===0 && scroller.scrollWidth<=scroller.clientWidth &&
             document.documentElement.scrollWidth<=innerWidth && footer.bottom<=innerHeight+.5,
        scroll:scroller.scrollTop, area:[top,bottom], card:[box.top,box.bottom],
        range:[title.getBoundingClientRect().top,title.getBoundingClientRect().bottom],
        choice:[indicator.top,indicator.bottom],
      };
    }
    const frames=[measure()];
    for (let i=0;i<2;i++) {
      await new Promise(resolve=>requestAnimationFrame(resolve));
      frames.push(measure());
    }
    return frames;
  });
}

export const insideWindow = frame =>
  frame.focus && frame.center && frame.title && frame.mark && frame.hours && frame.flat;

/** Keep the first observation. Focus must follow the requested key, including during layout. */
export function shownAfterKey(frames) {
  return frames.length===3 && frames.every(frame=>frame.focus) && insideWindow(frames[2]);
}

export async function verifyLayout(page, width, allVisible) {
  const result = await inspectLayout(page);
  assert.equal(result.width, width);
  assert.equal(result.overflow, 0);
  assert.deepEqual(result.small, []);
  if (allVisible) {
    assert.deepEqual(result.clipped, []);
    assert.deepEqual(result.covered, []);
  }
  const info = await page.evaluate(() => {
    const root = document.querySelector('main');
    const cards = Array.from(document.querySelectorAll('.event'));
    const boxes = cards.map(n => n.getBoundingClientRect());
    const intersection = (a,b) => a.right > b.left+.1 && b.right > a.left+.1 &&
      a.bottom > b.top+.1 && b.bottom > a.top+.1;
    return {
      scroll: Math.max(0,root.scrollHeight-root.clientHeight),
      sideways: root.scrollWidth - root.clientWidth,
      sizes: boxes.every(b => b.width >= 44 && b.height >= 44),
      overlaps: boxes.some((b,i) => boxes.slice(i+1).some(c => intersection(b,c))),
      jam: cards.some(card => {
        const parts = [...card.querySelectorAll('.name,.art,.hours,.select,.tag')]
          .filter(p => p.getClientRects().length).map(p => p.getBoundingClientRect());
        return parts.some((r,i) => parts.slice(i+1).some(s => intersection(r,s)));
      }),
      outside: cards.some((card,i) => [...card.querySelectorAll('.name,.art,.hours,.select,.tag')].some(part => {
        if (!part.getClientRects().length) return false;
        const box = boxes[i], r = part.getBoundingClientRect();
        return box.left>r.left+.5 || box.right<r.right-.5 || box.top>r.top+.5 || box.bottom<r.bottom-.5;
      })),
    };
  });
  if (allVisible) assert.equal(info.scroll, 0);
  assert.equal(info.sideways,0);
  assert.equal(info.jam,false);
  assert.equal(info.sizes, true);
  assert.equal(info.overlaps, false);
  assert.equal(info.outside, false);
}
