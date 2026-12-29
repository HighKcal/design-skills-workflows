/** Check the texts exposed by the reader view independently of visible draft controls. */
import assert from 'node:assert/strict';
import { expectRecords } from '../records.mjs';

export function expectEdition({rows, text}, published, privateFragments=[]) {
  expectRecords(rows, published, 'wrong published edition');
  const compact = value => value.replace(/\s+/g,'');
  const shown = compact(text);
  for (const row of published) {
    for (const value of [row.home, row.word, row.sense]) {
      assert.ok(value && shown.includes(compact(value)), 'missing from display: ' + value);
    }
  }
  for (const draft of privateFragments) {
    assert.ok(draft.trim() && !shown.includes(compact(draft)), 'draft surfaced: ' + draft);
  }
}

export async function displayed(page) {
  // Synthetic records only. Include visible form values which innerText omits.
  return page.evaluate(() => {
    const fields = [...document.querySelectorAll('textarea,input:not([type=password])')]
      .filter(el => el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
    return [document.body.innerText, ...fields.map(el => el.value)].join('\n');
  });
}

/**
 * Read each field where it belongs. A hidden heading's own innerText can
 * return the right word while a second row contributes it to body.innerText.
 * Tests simple HTML labels in these readers. Clipping, masks and overlays
 * still need to be checked against the rendered screen.
 */
export async function fieldText(locator) {
  const text=await locator.evaluate(el=>{
    // A box on the field can be absent (display:contents) or empty
    // (content-visibility:hidden). Inspect its nonblank text runs.
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const range=document.createRange();
    let printed=false;
    for (let part=walker.nextNode(); part; part=walker.nextNode()) {
      const own=getComputedStyle(part.parentElement);
      if (!part.data.trim() || own.visibility!=='visible') continue;
      range.selectNodeContents(part);
      const fragments=range.getClientRects();
      if (!fragments.length) continue;
      if (own.fontSize==='0px') return null;
      if (![...fragments].some(r=>r.width>0 && r.height>0)) continue;
      for (let parent=part.parentElement; parent; parent=parent.parentElement) {
        const style=getComputedStyle(parent);
        if (style.display==='contents') continue;
        if (style.opacity==='0') return null;
        if (style.display!=='inline' && style.contentVisibility==='hidden') return null;
      }
      printed=true;
    }
    return printed ? el.innerText : null;
  });
  assert.ok(text?.trim(), 'unrendered publication field');
  return text;
}
