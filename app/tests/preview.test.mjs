import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { test } from 'node:test';
import { checkPreview } from '../research/preview.mjs';
import { engines, mobile } from '../research/mobile.mjs';

test('익명 비교 화면은 짝이 빠진 상태와 메모·확대 동작을 따로 확인한다', async t => {
  const dir = await mkdtemp('.local/preview-');
  t.after(() => rm(dir,{recursive:true,force:true}));
  const browser = await engines.chromium.launch();
  t.after(() => browser.close());
  const {page} = await mobile(browser, '<!doctype html><meta name="viewport" content="width=device-width"><b>보기</b>');
  const left = dir+'/left', right = dir+'/right', file = dir+'/preview.html';
  const build = () => execFileSync('/usr/bin/python3', ['-B','-c', `
import sys
from pathlib import Path
from review_page import build_page
build_page(*(Path(f) for f in sys.argv[1:]))
`,left,right,file]);
  for (const folder of [left,right]) {
    await mkdir(folder);
    await page.screenshot({path:folder+'/01.png'});
  }
  await page.setViewportSize({ width:844, height:390 });
  await page.screenshot({path:left+'/02.png'});
  build();
  await assert.rejects(checkPreview(browser,file),/matching state/);
  await page.screenshot({path:right+'/02.png'});
  build();
  assert.deepEqual(await checkPreview(browser,file),[
    [[390,844],[390,844]], [[844,390],[844,390]],
  ]);
});
