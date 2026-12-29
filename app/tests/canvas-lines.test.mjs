import test from 'node:test';
import assert from 'node:assert/strict';
import { engines } from '../research/mobile.mjs';
import { measure } from '../research/cases/canvas-lines.mjs';

for (const [name, engine] of Object.entries(engines)) {
  test(name + ' · 작은 그림의 획, 위치, 두 선 사이를 따로 확인', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    for (const dpr of [1, 2]) {
      for (const phase of [0, 0.3125]) {
        const { result } = await measure(browser, 84, dpr, 8, phase);
        const by = Object.fromEntries(result.map(m => [m.method, m]));
        assert.equal(result.length, 7);
        for (const item of result) {
          assert.equal(item.total, 78 * dpr);
          assert.ok(item.lo <= item.ink && item.ink <= item.hi);
          assert.ok(item.faint >= item.missing);
          assert.ok(item.shifted + item.missing <= item.total);
          assert.equal(item.gap === item.total, item.firstMiss === null);
        }
        const { thick, shift, direct, stages } = by;
        for (const item of [direct, stages]) {
          assert.equal(item.faint, 0);
          assert.equal(item.shifted, 0);
          if (!phase) assert.equal(item.gap, item.total);
        }
        assert.equal(thick.gap, 0);
        assert.equal(thick.faint, 0);
        assert.equal(shift.shifted, shift.total);
        assert.equal(shift.gap, direct.gap);
        assert.ok(thick.ink > direct.ink * 2);
        // Keep the gap test unchanged. Near misses need the actual samples.
        const miss = stages.firstMiss;
        if (miss !== null) {
          assert.ok(miss.samples.length >= 3);
          const trough = Math.min(...miss.samples.slice(1, -1));
          assert.ok(trough >= 64 && trough < Math.min(miss.samples[0], miss.samples.at(-1)));
        }
      }
    }
  });
}

test('캔버스 도형을 벗어나는 검사는 창을 열기 전에 거절한다', async () => {
  for (const args of [[70, 1], [84, 0], [72, 1, 6], [95, 2, 4, 19]]) {
    await assert.rejects(measure(null, ...args), assert.AssertionError);
  }
});
