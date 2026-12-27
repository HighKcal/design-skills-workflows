/** Rebuild the two anonymous views used for the composition study. */
import assert from 'node:assert/strict';
import { mkdir, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { engines, mobile } from '../mobile.mjs';

const root = fileURLToPath(new URL('../../',import.meta.url));
const destination = resolve(process.argv[2] ?? '');
const local = join(root,'.local');
assert.equal(dirname(destination),local,'Use a new folder just inside app/.local/');
assert.equal(await realpath(local),local);
await mkdir(destination);
const browser = await engines.chromium.launch();
try {
  for (const [tag,view] of [['A','one'],['B','two']]) {
    const {page,context,issues} = await mobile(browser,join(root,'examples/soriseom/index.html'),
      {width:390,height:844,reducedMotion:'reduce'});
    const dir = join(destination,tag);
    await mkdir(dir);
    await page.goto('https://app.test/#'+view);
    await page.locator(view==='one' ? '.schedule' : '.gallery').waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => true));
    for (const name of ['start','current']) {
      if (name === 'current') await page.locator('[data-index="2"]').tap();
      const bytes = await page.screenshot({path:join(dir,name+'.png')});
      console.log(tag,name,createHash('sha256').update(bytes).digest('hex'));
    }
    assert.deepEqual(issues,[]);
    await context.close();
  }
} finally {
  await browser.close();
}
