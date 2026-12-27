/**
 * Run inside a browser document, e.g. page.evaluate(inspectWeb, '#checkout button').
 * Read only. Geometry is in CSS pixels. Does not collect text or field values.
 */
export function inspectWeb(selector) {
  const root = document.documentElement;
  const vp = window.visualViewport;
  const left = vp?.offsetLeft ?? 0;
  const top = vp?.offsetTop ?? 0;
  const width = vp?.width ?? root.clientWidth;
  const height = vp?.height ?? root.clientHeight;
  const focus = document.activeElement;
  const elements = Array.from(document.querySelectorAll(selector ??
    'button,a[href],input,textarea,select,summary,[role=button],[role=tab],[role=checkbox],[tabindex]'));
  const hasFocus = focus && focus !== document.body && focus !== root;
  if (!selector && hasFocus && !elements.includes(focus)) elements.push(focus);

  const controls = elements.map((el, index) => {
    const rect = el.getBoundingClientRect();
    const css = getComputedStyle(el);
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const laidOut = rect.width > 0 && rect.height > 0 && css.visibility === 'visible';
    const centerInside = laidOut && x >= left && x < left + width && y >= top && y < top + height;
    const hit = centerInside ? document.elementFromPoint(x, y) : null;
    return {
      index, tag:el.tagName.toLowerCase(), focused:el === focus,
      disabled:el.matches(':disabled,[aria-disabled=true]') || !!el.closest('[inert]'),
      rect:[rect.x, rect.y, rect.width, rect.height],
      withinViewport:laidOut && rect.left >= left && rect.right <= left + width &&
        rect.top >= top && rect.bottom <= top + height,
      center:!laidOut ? 'hidden' : !centerInside ? 'outside' : el.contains(hit) ? 'hit' : 'covered',
      clipsX:['hidden','clip'].includes(css.overflowX) && el.scrollWidth > el.clientWidth + 1,
      clipsY:['hidden','clip'].includes(css.overflowY) && el.scrollHeight > el.clientHeight + 1,
    };
  });
  return { viewport:[left, top, width, height], horizontalOverflow:Math.max(0, root.scrollWidth-root.clientWidth),
    focusIndex:controls.findIndex(control => control.focused), controls };
}
