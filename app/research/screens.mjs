/** Independent display conditions for initial views of a self-contained HTML app. */
import { join } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { mobile, stressText, inspectLayout, inspectAxe } from './mobile.mjs';

export async function screens(browser, html, dir, variants = [
  { id: 'narrow', width: 320, height: 568 },
  { id: 'wide', width: 430, height: 932 },
  { id: 'text', scale: 2 },
  { id: 'gray', grayscale: true },
]) {
  await mkdir(dir, { recursive: true });
  const results = {};
  for (const { id, scale, grayscale, ...options } of variants) {
    const { context, page, issues } = await mobile(browser, html, options);
    try {
      if (scale) await stressText(page, scale);
      if (grayscale) await page.addStyleTag({ content: 'html { filter: grayscale(1) !important; }' });
      await page.screenshot({ path: join(dir, id + '.png'), animations: 'disabled' });
      await page.screenshot({ path: join(dir, id + '-full.png'), animations: 'disabled', fullPage: true });
      const layout = await inspectLayout(page);
      results[id] = { layout, issues };
      if (!grayscale) results[id].axe = await inspectAxe(page);
    } finally {
      await context.close();
    }
  }
  return results;
}

export async function tabOrder(page, limit = 24) {
  const order = [];
  for (let i = 0; i < limit; ++i) {
    await page.keyboard.press('Tab');
    const item = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      const label = el.getAttribute('aria-label') || el.innerText || el.tagName;
      const center = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
      return { label: label.replace(/\s+/g, ' ').slice(0, 90), centerVisible: !!center && el.contains(center) };
    });
    order.push(item);
    if (!item && i > 0) break;
  }
  return order;
}
