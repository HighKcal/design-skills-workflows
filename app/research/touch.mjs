/**
 * Single-touch trials in local Playwright, not a phone or an in-page TouchEvent constructor.
 * Use CSS viewport coordinates at scale 1, round once, keep the finger inside the viewport.
 * One point requests a public tap. stationary:true sends a low-level down and up at that point.
 * Two or more points form one continuous stroke.
 */
import { createRequire } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';

const version = createRequire(import.meta.url)('playwright/package.json').version;
const active = new WeakSet();
const identifiers = new WeakMap();

function validate(points, size, {stepMs, holdMs, settleMs, cancel, onPoint, stationary, recordEvents}) {
  if (!size || !Array.isArray(points) || !points.length) throw new TypeError('Need a path and a viewport');
  for (const point of points) {
    if (!Array.isArray(point) || point.length !== 2 || !Number.isSafeInteger(point[0]) ||
        !Number.isSafeInteger(point[1]) || point[0] < 0 || point[0] >= size.width ||
        point[1] < 0 || point[1] >= size.height) {
      throw new RangeError('Use integer [x,y] CSS coordinates in the viewport');
    }
  }
  if (![cancel,stationary,recordEvents].every(value => typeof value === 'boolean') ||
      ![stepMs,holdMs,settleMs].every(n => Number.isSafeInteger(n) && n>=0 && n<=10000) ||
      (onPoint !== undefined && typeof onPoint !== 'function')) throw new TypeError('Check touch options');
  if (stationary && points.length !== 1) throw new TypeError('Use exactly one point for stationary contact');
  if (!stationary && points.length === 1 && (cancel || onPoint)) {
    throw new TypeError('Use stationary:true or a stroke to pause or cancel');
  }
}

async function trace(page, size, recordEvents) {
  return page.evaluateHandle(async ({width, height, recordEvents}) => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const v = window.visualViewport;
    // Linux WebKit can report zero touch points even while dispatching trusted touch.
    if (!v || Math.abs(v.scale - 1) > .001 ||
        Math.abs(v.width - width) > .5 || Math.abs(v.height - height) > .5 ||
        v.offsetLeft || v.offsetTop) throw new Error('Check hasTouch and initial-scale=1');
    const events = [];
    const position = () => [scrollX, scrollY];
    const start = position();
    // Even passive listeners can change the outcome of a later WebKit tap after cancellation.
    if (!recordEvents) return () => ({start, end:position(), events:null});
    const options = {capture:true, passive:true};
    const types = ['pointerdown','pointermove','pointerup','pointercancel',
                   'gotpointercapture','lostpointercapture','touchstart','touchmove',
                   'touchend','touchcancel','click','scroll'];
    const observe = event => {
      const p = event.changedTouches?.[0] ?? event;
      events.push({
        type:event.type, trusted:event.isTrusted, time:event.timeStamp, scroll:position(),
        id:p.identifier ?? event.pointerId, pointer:event.pointerType,
        x:p.clientX, y:p.clientY, target:event.target.localName,
      });
    };
    for (const type of types) window.addEventListener(type, observe, options);
    return () => {
      for (const type of types) window.removeEventListener(type, observe, options);
      return {start, end:position(), events};
    };
  }, {...size,recordEvents});
}

async function stroke(page, points, {cancel,stepMs,holdMs,onPoint}) {
  const engine = page.context().browser()?.browserType().name();
  if (engine !== 'webkit' && engine !== 'chromium') throw new Error('Use local WebKit or Chromium');
  const wk = engine === 'webkit';
  if (wk && version !== '1.66.1') throw new Error('Recheck private WebKit input for Playwright ' + version);
  const session = wk ? page._connection?.toImpl?.(page)?.delegate?._pageProxySession
                     : await page.context().newCDPSession(page);
  if (typeof session?.send !== 'function') throw new Error('Missing local input session');
  // WebKit can retain pointer capture for a cancelled contact. Do not recycle its id.
  const id = (identifiers.get(page) ?? 0) + 1;
  identifiers.set(page, id);
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', {type, touchPoints});
  let pending;
  try {
    for (const [index, [x,y]] of points.entries()) {
      pending = {x,y,id};
      await send(index ? 'touchMove' : 'touchStart', [pending]);
      const pause = index === points.length - 1 ? holdMs : stepMs;
      if (pause) await delay(pause);
      if (onPoint) await onPoint(index);
    }
    // Sending [] to WebKit can succeed without the page ever seeing up/end.
    await send(cancel ? 'touchCancel' : 'touchEnd', wk ? [pending] : []);
    pending = undefined;
  } finally {
    if (pending) await send('touchCancel', wk ? [pending] : []).catch(() => {});
    if (!wk) await session.detach();
  }
}

/** With recordEvents:false use the app's own result. events:null means unobserved. */
export async function touch(page, points, {
  stepMs=25, holdMs=110, settleMs=90, cancel=false, onPoint, stationary=false, recordEvents=true,
} = {}) {
  const size = page.viewportSize();
  const options = {stepMs, holdMs, settleMs, cancel, onPoint, stationary, recordEvents};
  validate(points, size, options);
  if (active.has(page)) throw new Error('Finish the previous contact on this page');
  active.add(page);
  const path = points.map(p => [...p]);
  let stop, finished;
  try {
    stop = await trace(page, size, recordEvents);
    if (path.length === 1 && !stationary) await page.touchscreen.tap(...path[0]);
    else await stroke(page, path, options);
    if (settleMs) await delay(settleMs);
    const observed = await stop.evaluate(f => f());
    finished = true;
    return {path, ...observed};
  } finally {
    try {
      if (stop) {
        if (!finished) await stop.evaluate(f => f()).catch(() => {});
        await stop.dispose();
      }
    } finally {
      active.delete(page);
    }
  }
}
