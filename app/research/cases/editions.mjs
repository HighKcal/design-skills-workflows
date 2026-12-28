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
 * Supports the HTML fields in these readers, not arbitrary visual occlusion.
 */
export async function fieldText(locator) {
  const text=await locator.evaluate(el=>{
    if (getComputedStyle(el).visibility!=='visible' ||
        ![...el.getClientRects()].some(r=>r.width>0 && r.height>0)) return null;
    for (let parent=el; parent; parent=parent.parentElement) {
      const style=getComputedStyle(parent);
      if (Number(style.opacity)===0 || style.contentVisibility==='hidden') return null;
    }
    return el.innerText;
  });
  assert.ok(text?.trim(), 'unrendered publication field');
  return text;
}
