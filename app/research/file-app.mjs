/** Open a reviewed, self-contained HTML app at its actual file URL in a new offline context. */
import { realpath } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));

export async function fileApp(browser, path, {width=390, height=844} = {}) {
  const absolute = resolve(path);
  if (resolve(app) !== process.cwd() || !absolute.endsWith('.html') ||
      relative(app, absolute).split(sep)[0] === '..' || await realpath(absolute) !== absolute) {
    throw new Error('Use a regular HTML app inside app/');
  }
  const context = await browser.newContext({
    locale:'ko-KR', timezoneId:'Asia/Seoul', isMobile:true, hasTouch:true, deviceScaleFactor:1,
    viewport:{width,height}, screen:{width,height}, serviceWorkers:'block', offline:true,
  });
  try {
    const url = pathToFileURL(absolute).href;
    const issues = [];
    await context.route('**/*', route => {
      if (route.request().url() === url && route.request().isNavigationRequest()) return route.continue();
      issues.push('unexpected resource: ' + route.request().resourceType());
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(3500);
    page.on('pageerror', e => issues.push(e.message));
    await page.goto(url);
    return {context, page, issues};
  } catch (error) {
    await context.close();
    throw error;
  }
}
