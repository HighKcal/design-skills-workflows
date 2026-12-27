/** Research-only Playwright tools for a self-contained app prototype. */
import { readFile } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
import axe from 'axe-core';

export const engines = { chromium, webkit };

// Use one isolated origin per context. No file: storage ambiguity or shared ports.
export async function mobile(browser, html, { width = 390, height = 844, ...options } = {}) {
  const context = await browser.newContext({
    locale: 'ko-KR', timezoneId: 'Asia/Seoul', isMobile: true, hasTouch: true,
    deviceScaleFactor: 1, viewport: { width, height }, screen: { width, height },
    serviceWorkers: 'block', ...options,
  });
  try {
    const url = 'https://app.test/';
    const body = typeof html === 'string' && html.trimStart().startsWith('<')
      ? html : await readFile(html, 'utf8');
    const issues = [];
    await context.route('**/*', route => {
      const request = route.request();
      if (request.url() === url && request.isNavigationRequest()) {
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body });
      }
      issues.push('Unexpected resource ' + request.url());
      return route.abort();
    });
    const page = await context.newPage();
    page.on('pageerror', error => issues.push(error.message));
    page.setDefaultTimeout(3500);
    await page.goto(url);
    return { context, page, issues };
  } catch (error) {
    await context.close();
    throw error;
  }
}

// Stress the *current* render once. Rerun on a fresh screen after DOM replacement.
// This overrides computed font sizes. It is neither OS Dynamic Type nor browser zoom.
export async function stressText(page, factor = 2) {
  await page.evaluate(scale => {
    const targets = Array.from(document.querySelectorAll('body, body *'))
      .filter(el => el instanceof HTMLElement)
      .map(el => [el, parseFloat(getComputedStyle(el).fontSize)]);
    for (const [el, size] of targets) el.style.setProperty('font-size', size * scale + 'px', 'important');
  }, factor);
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

// Diagnostics for a reviewer, never a pass/fail accessibility determination.
// Ignore offscreen controls and intentionally scrollable text containers.
export async function inspectLayout(page) {
  return page.evaluate(() => {
    const label = el => (el.getAttribute('aria-label') || el.innerText || el.value || el.tagName)
      .replace(/\s+/g, ' ').trim().slice(0, 65);
    const root = document.documentElement;
    const report = { width: root.clientWidth, overflow: Math.max(0, root.scrollWidth - root.clientWidth),
      clipped: [], small: [], covered: [] };
    const controls = 'a[href],button,input,select,textarea,[role=button],[role=tab],[role=checkbox]';
    for (const el of document.querySelectorAll('body *')) {
      if (!(el instanceof HTMLElement) || !el.getClientRects().length || el.closest('[inert]')) continue;
      const style = getComputedStyle(el);
      if (style.visibility !== 'visible' || style.opacity === '0') continue;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      if (el.innerText?.trim() && (
        (['clip', 'hidden'].includes(style.overflowX) && el.scrollWidth > el.clientWidth + 1) ||
        (['clip', 'hidden'].includes(style.overflowY) && el.scrollHeight > el.clientHeight + 1))) {
        report.clipped.push(label(el));
      }
      if (!el.matches(controls) || el.matches(':disabled')) continue;
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      if (x < 0 || x >= root.clientWidth || y < 0 || y >= innerHeight) continue;
      if (rect.width < 24 || rect.height < 24) report.small.push(label(el));
      if (!el.contains(document.elementFromPoint(x, y))) report.covered.push(label(el));
    }
    return report;
  });
}

export async function inspectAxe(page) {
  if (!(await page.evaluate(() => Boolean(window.axe?.run)))) {
    await page.addScriptTag({ content: axe.source });
  }
  return page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
    });
    const summarize = rules => rules.map(({ id, nodes }) => ({ id, count: nodes.length }));
    return { violations: summarize(result.violations), incomplete: summarize(result.incomplete) };
  });
}
