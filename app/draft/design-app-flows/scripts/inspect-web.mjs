/**
 * Read-only browser helper. Run e.g. await page.evaluate(inspectWeb, '#checkout button').
 * Reports geometry in CSS px and hit samples, never text or field values.
 * To check the same viewport position after an update, add point:[x,y].
 * Use {selector:'textarea',selection:true} only with synthetic test input.
 */
export function inspectWeb(options) {
  const selector = typeof options === 'string' ? options : options?.selector;
  const point = options?.point;
  if (point !== undefined && (!Array.isArray(point) || point.length !== 2 ||
      !Number.isFinite(point[0]) || !Number.isFinite(point[1]))) {
    throw new TypeError('point must contain two finite CSS coordinates');
  }
  const root = document.documentElement;
  const vp = window.visualViewport;
  const left = vp?.offsetLeft ?? 0;
  const top = vp?.offsetTop ?? 0;
  const width = vp?.width ?? root.clientWidth;
  const height = vp?.height ?? root.clientHeight;
  const focus = document.activeElement;
  const elements = Array.from(document.querySelectorAll(selector ??
    'button,a[href],input,textarea,select,summary,[role=button],[role=tab],[role=checkbox],[tabindex]'));
  if (!selector && focus && focus !== document.body && focus !== root && !elements.includes(focus)) {
    elements.push(focus);
  }

  const controls = elements.map((el, index) => {
    const rect = el.getBoundingClientRect();
    const css = getComputedStyle(el);
    const midX = rect.left + rect.width / 2;
    const inset = Math.min(6, rect.height/4);
    const laidOut = rect.width > 0 && rect.height > 0 && css.visibility === 'visible';
    const sample = (x,y) => {
      if (!laidOut) return 'hidden';
      if (x < left || x >= left + width || y < top || y >= top + height) return 'outside';
      if (el.contains(document.elementFromPoint(x,y))) return 'hit';
      return x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom
        ? 'miss' : 'covered';
    };
    return {
      index, tag:el.tagName.toLowerCase(), focused:el === focus,
      disabled:el.matches(':disabled,[aria-disabled=true]') || !!el.closest('[inert]'),
      rect:[rect.x, rect.y, rect.width, rect.height],
      withinViewport:laidOut && rect.left >= left && rect.right <= left + width &&
        rect.top >= top && rect.bottom <= top + height,
      top:sample(midX,rect.top + inset), center:sample(midX,rect.top + rect.height/2),
      bottom:sample(midX,rect.bottom - inset),
      ...(point && {point:sample(...point)}),
      clipsX:['hidden','clip'].includes(css.overflowX) && el.scrollWidth > el.clientWidth + 1,
      clipsY:['hidden','clip'].includes(css.overflowY) && el.scrollHeight > el.clientHeight + 1,
    };
  });
  const result = {
    viewport:[left, top, width, height],
    horizontalOverflow:Math.max(0, root.scrollWidth-root.clientWidth),
    focusIndex:controls.findIndex(control => control.focused), controls,
  };
  if (options?.selection === true && result.focusIndex >= 0 &&
      (focus instanceof HTMLTextAreaElement ||
       (focus instanceof HTMLInputElement && ['text','search'].includes(focus.type)))) {
    result.selection = {
      start:focus.selectionStart, end:focus.selectionEnd, direction:focus.selectionDirection,
    };
  }
  return result;
}
