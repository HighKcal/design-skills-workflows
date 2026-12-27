// Follow-up diagnostic suggested by the implementation review, outside the first verdict.
import assert from 'node:assert/strict';
import { engines, mobile } from '../mobile.mjs';

async function focused(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    const { top, bottom } = el.getBoundingClientRect();
    return { name: el.getAttribute('aria-label') || el.tagName, visible: top < innerHeight && bottom > 0,
      y: [Math.round(top), Math.round(bottom)] };
  });
}

async function settle(page) {
  // Wait until the page has stopped scrolling, including keyboard-triggered scrolling.
  await page.evaluate(async () => {
    let prev, stable = 0;
    for (let n = 0; n < 60 && stable < 6; n++) {
      await new Promise(ok => requestAnimationFrame(ok));
      stable = prev === scrollY ? stable + 1 : 0;
      prev = scrollY;
    }
  });
}

for (const [name, engine] of Object.entries(engines)) {
  const browser = await engine.launch();
  try {
    for (const src of process.argv.slice(2)) {
      const { page, context, issues } = await mobile(browser, src, { width: 320, height: 568 });
      try {
        await page.addStyleTag({ content: 'html{font-size:200%!important}' });
        const button = re => page.getByRole('button', { name: re });
        await button(/접힌.*관심/).tap();
        await button(/해가.*관심/).tap();
        await page.locator('nav').getByRole('button', { name: /관심/ }).tap();
        for (let n = 0; n < 18; n++) {
          await page.keyboard.press('Tab');
          if (/접힌.*관심/.test((await focused(page)).name)) break;
        }
        await settle(page);
        assert.match((await focused(page)).name, /접힌.*관심/);
        await page.keyboard.press('Enter');
        await settle(page);
        const next = await focused(page);
        await page.keyboard.press('Enter');
        await settle(page);
        const remaining = await page.locator('article:visible').evaluateAll(nodes =>
          nodes.map(el => el.querySelector('button[aria-pressed]').getAttribute('aria-label')));
        console.log(JSON.stringify({ name, src, next, remaining }));
        assert.deepEqual(issues, []);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}
