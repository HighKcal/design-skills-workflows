import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engines } from '../research/mobile.mjs';
import { openCalendar, endings, render, pressBoth } from '../research/cases/calendar.mjs';

for (const [name, engine] of Object.entries(engines)) {
  test(name + ' · 짧은 일정의 실제 길이와 배치, 탭 대상은 다르게 확인한다', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const { page, issues } = await openCalendar(browser);
    async function series(settings, gaps, same = false) {
      const seen = new Set(), rows = [];
      for (const end of endings) {
        const row = await render(page, end, settings);
        assert.equal(row.version, '6.1.15');
        assert.equal(row.minimum, settings.minimum ?? 15);
        assert.equal(row.px, settings.pixels ?? 1);
        assert.equal(row.a.time, (settings.start ?? '13:50') +
          (settings.displayEnd === false ? '' : ' - ' + end));
        seen.add((await page.locator('main').screenshot()).toString('base64'));
        assert.deepEqual(await pressBoth(page), [['a', end], ['b', '14:30']]);
        rows.push(row);
      }
      assert.equal(seen.size, same ? 1 : 3);
      assert.deepEqual(rows.map(r => r.gap), gaps);
      assert.deepEqual(rows.map(r => r.paintedGap), gaps.map(value => value + 1));
      return rows;
    }

    // Can we infer a minute's gap, a meeting point or a conflict from the blocks?
    const base = await series({}, [-5, -5, -5]);
    const compact = await series({ displayEnd: false }, [-5, -5, -5], true);
    const adjacent = await series({ displayEnd: false, overlap: false }, [-5, -5, -5], true);
    assert.ok(base.every(r => r.a.hitHeight === 14));
    assert.ok(compact.every((r, i) => r.a.width > adjacent[i].a.width));

    // Removing a minimum recovers geometry but can cut the title. Zoom only helps to a point.
    const exact = await series({ minimum: 0 }, [1, 0, -1]);
    const zoom = await series({ pixels: 2 }, [2, 0, -2]);
    await series({ pixels: 2, start: '13:55' }, [-5, -5, -5]);
    assert.deepEqual(exact.map(r => r.a.hitHeight), [8, 9, 10]);
    assert.ok(exact.every(r => !r.a.titleInside));
    assert.ok(zoom.every(r => r.a.titleInside));
    assert.deepEqual(issues, []);
  });
}
