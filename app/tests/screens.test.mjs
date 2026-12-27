import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { mobile, engines } from '../research/mobile.mjs';
import { screens, tabOrder } from '../research/screens.mjs';

test('화면별 조건은 섞이지 않으며 탭으로 가려진 조작부를 찾는다', async t => {
  const dir = await mkdtemp('.local/diagnostic-');
  t.after(() => rm(dir, { recursive: true, force: true }));
  const browser = await engines.chromium.launch();
  t.after(() => browser.close());
  const doc = `<!doctype html><html lang=ko><title>예제</title><meta name=viewport content="width=device-width">
    <style>button{display:block;height:50px;width:150px}
    span{display:block;white-space:nowrap;font:16px sans-serif;width:85px;overflow:hidden}
    div{position:fixed;left:0;top:58px;width:170px;height:50px;background:blue}</style>
    <main><button>첫째</button><button>둘째</button><div></div><span>바람의 숲</span></main></html>`;
  const result = await screens(browser, doc, dir);
  assert.equal(result.narrow.layout.width, 320);
  assert.equal(result.wide.layout.width, 430);
  assert.deepEqual(result.text.layout.clipped, ['바람의 숲']);
  assert.deepEqual(result.gray.layout.clipped, []);
  const bytes = await readFile(dir + '/narrow.png');
  assert.equal(bytes.readUInt32BE(16), 320);
  assert.equal(bytes.readUInt32BE(20), 568);
  const { page } = await mobile(browser, doc);
  assert.deepEqual(await tabOrder(page, 2), [
    { label: '첫째', centerVisible: true }, { label: '둘째', centerVisible: false },
  ]);
});
