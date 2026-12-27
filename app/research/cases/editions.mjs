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
