/** Reload synthetic data in an empty file and the same document at a virtual origin. */
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileApp } from './file-app.mjs';
import { engines, mobile } from './mobile.mjs';

const repeats = Number(process.argv[2] ?? 8);
const options = process.argv.slice(3);
const single = options.includes('--local-only');
const requested = options.filter(arg => arg !== '--local-only');
assert.ok(Number.isSafeInteger(repeats) && repeats > 0 && repeats <= 500);
for (const name of requested) assert.ok(Object.hasOwn(engines, name), 'Unknown engine ' + name);

const keys = single ? ['localStorage'] : ['localStorage', 'sessionStorage'];
const sample = '한 줄. '.repeat(66);
const code = single
  ? '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><body>' +
    '<script>document.body.innerText=localStorage.getItem("proof")||"missing";</script>'
  : `<!doctype html><html lang="ko"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>읽기 대조</title><body><script>
    function read() {
      const values={};
      for(const key of ['localStorage','sessionStorage']){
        try {values[key]=window[key].getItem('proof')} catch {values[key]='unavailable'}
      }
      return values;
    }
    document.body.innerText=JSON.stringify(read());
    </script></html>`;

function failures(values) {
  return keys.filter(key => values[key] !== sample);
}

async function read(page) {
  return single
    ? {localStorage: await page.evaluate(() => localStorage.getItem('proof'))}
    : page.evaluate(() => window.read());
}

async function displayed(page) {
  const content = await page.locator('body').textContent();
  return single ? {localStorage: content} : JSON.parse(content);
}

async function measure(browser, open, html) {
  const missing = {write:0, arrival:0, later:0, second:0};
  const perKey = Object.fromEntries(keys.map(key => [key, {...missing}]));
  const record = (stage, wrong) => {
    if (wrong.length) missing[stage]++;
    for (const key of wrong) perKey[key][stage]++;
    return wrong.length > 0;
  };
  let allMissing = 0;
  for (let i = 0; i < repeats; i++) {
    const {context, page, issues} = await open(browser, html);
    try {
      const before = single
        ? await page.evaluate(text => localStorage.setItem('proof', text), sample).then(() => read(page))
        : await page.evaluate(text => {
          for (const key of ['localStorage','sessionStorage']) {
            try { window[key].setItem('proof', text); } catch { /* checked below */ }
          }
          return window.read();
        }, sample);
      if (record('write', failures(before))) continue;
      await page.waitForTimeout(120);
      await page.setViewportSize({width:320, height:568});
      await page.reload();
      // The minimal control reads the API and the rendered string separately.
      const immediate = single ? failures(await read(page)) : [];
      const wrong = [...new Set([...immediate, ...failures(await displayed(page))])];
      if (!record('arrival', wrong)) continue;
      if (wrong.length === keys.length) allMissing++;
      await page.waitForTimeout(520);
      record('later', failures(await read(page)));
      await page.reload();
      record('second', failures(await displayed(page)));
    } finally {
      await context.close();
      assert.deepEqual(issues, []);
    }
  }
  return {attempts:repeats, missing, allMissing, perKey};
}

const folder = await mkdtemp('.local/probe-');
const html = join(folder, 'index.html');
try {
  await writeFile(html, code);
  for (const name of requested.length ? requested : Object.keys(engines)) {
    const browser = await engines[name].launch();
    try {
      for (const [address, open] of [['file', fileApp], ['virtual', mobile]]) {
        console.log(name, browser.version(), address, JSON.stringify(await measure(browser, open, html)));
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  await rm(folder, {recursive:true, force:true});
}
