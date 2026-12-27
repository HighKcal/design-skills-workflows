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

test('변경 후 창을 넓혔다 줄이고 같은 데이터로 다시 시작', async t => {
  const { mkdtemp, rm } = await import('node:fs/promises');
  const dataDir = await mkdtemp('.local/gtk-state-');
  t.after(() => rm(dataDir, { recursive: true, force: true }));
  await withGtk(fixture, async ({ tree, click, until, resize }) => {
    await click((await tree()).find(w => w.label === '더하기'));
    await until(async () => (await tree()).some(w => w.text === '1개'), '변경 반영');
    assert.deepEqual(await resize(780, 560), [780, 560]);
    assert.deepEqual(await resize(420, 300), [420, 300]);
    assert.ok((await tree()).some(w => w.text === '1개'));
  }, { dataDir });
  await withGtk(fixture, async ({ tree }) => {
    assert.ok((await tree()).some(w => w.text === '1개'));
  }, { dataDir });
});
