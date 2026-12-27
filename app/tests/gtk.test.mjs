import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { withGtk } from '../research/gtk.mjs';

const fixture = 'tests/fixtures/counter.py';

test('Broadway로 GTK 버튼을 눌러 위젯과 화면 변경을 확인', async () => {
  await withGtk(fixture, async ({ tree, page, until, click, capture, warnings }) => {
    const initial = await tree();
    const button = initial.find(w => w.label === '더하기');
    assert.ok(initial.some(w => w.text === '시작') && button?.enabled);
    assert.equal(await page.locator('button').count(), 0);
    const label = initial.find(w => w.text === '시작');
    const before = await capture(undefined, label);
    await click(button);
    await until(async () => (await tree()).some(w => w.text === '1개'), 'GTK label');
    await page.mouse.move(0, 0);
    await until(async () => !(await capture(undefined, label)).equals(before), 'updated pixels');
    assert.deepEqual(warnings, []);
  });
});

test('검사 중단 시 임시 실행 폴더 정리', async () => {
  let runtime;
  await assert.rejects(withGtk(fixture, gtk => {
    runtime = gtk.runtime;
    assert.ok(existsSync(runtime));
    throw Error('forced stop');
  }), /forced stop/);
  assert.equal(existsSync(runtime), false);
});
