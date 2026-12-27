/** Compare an enabled undo with the touch path to that control after match point. */
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { mobile, engines } from '../mobile.mjs';

const bundle = ext => fileURLToPath(new URL(`../../.local/ponghub/scoreboard.${ext}`, import.meta.url));
const root = '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div>';

async function board(browser, width, height, method) {
  const { page, context, issues } = await mobile(browser, root, { width, height });
  try {
    await page.addStyleTag({ path: bundle('css') });
    await page.addScriptTag({ path: bundle('js') });
    await page.locator('[aria-label="Best of sets"] button').first().tap();
    await page.locator('.setup-card [type="submit"]').tap();
    const player = page.locator('.panel-tap').first();
    const undo = page.locator('.controls button').filter({ hasText: 'Undo' });
    const winner = page.locator('.winner-overlay');
    const score = () => page.locator('.panel-tap .score').allTextContents();
    await player.tap();
    await undo.tap();
    assert.deepEqual(await score(), ['00', '00']);
    let penultimate;
    for (let i = 1; i <= 11; i++) {
      if (i === 11) {
        penultimate = await undo.evaluate(el => {
          const r = el.getBoundingClientRect();
          const x = r.x + r.width / 2, y = r.y + r.height / 2;
          return { x, y, own: el.contains(document.elementFromPoint(x, y)) };
        });
      }
      await player.tap();
      assert.deepEqual(await score(), [i < 11 ? String(i).padStart(2, '0') : '00', '00']);
    }
    await winner.waitFor();
    await winner.evaluate(async el => {
      await Promise.all(el.getAnimations({ subtree: true })
        .filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished));
    });
    const buttons = await winner.locator('button').allTextContents();
    const probe = await undo.evaluate(el => {
      const r = el.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      const top = document.elementFromPoint(x, y);
      const overlay = document.querySelector('.winner-overlay');
      return {
        enabled: !el.disabled, rect: [x, y], visibleCenter: !!top,
        own: el.contains(top), modal: overlay.contains(top),
        otherButton: top?.closest('button')?.textContent ?? null,
      };
    });

    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('ponghub.match.v1')));
    const before = await state();
    assert.equal(before.phase, 'finished');
    assert.deepEqual(before.completedSets.map(s => [s.p1, s.p2]), [[11, 0]]);
    assert.equal(before.winner, 1);
    assert.deepEqual(buttons, ['New Match', 'Rematch (same setup)']);
    assert.ok(probe.enabled && probe.visibleCenter && !probe.own && probe.modal);
    const previousButton = await page.evaluate(({ x, y }) =>
      document.elementFromPoint(x, y)?.closest('button')?.textContent ?? null, penultimate);
    assert.equal(probe.otherButton, { 360: buttons[1], 864: buttons[0], 1280: null }[width]);
    assert.equal(previousButton, width === 1280 ? null : buttons[1]);
    let tabs = 0;
    assert.ok(penultimate.own);
    if (method === 'touch' || method === 'previous') {
      // The match belongs solely to this disposable in-memory browser context.
      const target = method === 'previous' ? [penultimate.x, penultimate.y] : probe.rect;
      await page.touchscreen.tap(...target);
    } else {
      do {
        await page.keyboard.press('Tab');
        assert.ok(++tabs <= 15, 'Tab could not reach Undo');
      } while (!(await undo.evaluate(el => document.activeElement === el)));
      await page.keyboard.press('Enter');
    }
    await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const current = await state();
    const scores = await score();
    const expected = method !== 'touch' ? 'live' : { 360: 'live', 864: 'setup', 1280: 'finished' }[width];
    assert.equal(current.phase, expected);
    assert.equal(await winner.isVisible(), expected === 'finished');
    assert.deepEqual(scores, method === 'keys' ? ['10', '00'] : (expected === 'setup' ? [] : ['00', '00']));
    assert.equal(current.p1Points, method === 'keys' ? 10 : 0);
    assert.equal(current.p2Points, 0);
    assert.equal(current.winner, expected === 'finished' ? 1 : null);
    if (expected === 'finished') assert.deepEqual(before, current);
    else assert.deepEqual(current.completedSets, []);
    assert.deepEqual(issues, []);
    return { width, method, ...probe, penultimate, previousButton, tabs, scores, phase: current.phase };
  } finally {
    await context.close();
  }
}

for (const [name, type] of Object.entries(engines)) {
  const browser = await type.launch();
  try {
    for (const wh of [[360, 760], [864, 640], [1280, 900]]) {
      for (const method of ['touch', 'keys', ...(wh[0] === 864 ? ['previous'] : [])]) {
        const data = await board(browser, ...wh, method);
        console.log(name, ...wh, method, data.phase, data.scores.join('-') || 'no score',
          method === 'keys' ? data.tabs + ' Tabs' :
            (method === 'touch' ? data.otherButton : data.previousButton) ?? 'overlay');
      }
    }
  } finally {
    await browser.close();
  }
}
