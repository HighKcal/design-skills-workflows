// A calibration, not a perception test. Only change one opening in a pair of complete frames.
import assert from 'node:assert/strict'
import { join, relative } from 'node:path'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { withBrowser, outputFolder, settle } from '../browser.mjs'
import { replayDifference } from '../paint.mjs'

const root = await mkdtemp(join(await outputFolder('work/spaces'), 'tags-'))
console.log(relative(process.cwd(), root))
const book = []
for (const engine of ['chromium', 'webkit', 'firefox'])
  await withBrowser(engine, async (browser) => {
    for (const width of [320, 390])
      for (const dpr of [1, 2]) {
        const p = await browser.newPage({
          viewport: { width, height: 640 },
          deviceScaleFactor: dpr,
          locale: 'ko-KR',
          offline: true
        })
        const errors = []
        p.on('pageerror', (e) => errors.push(String(e)))
        const modes = engine === 'chromium' ? ['common', 'fit', 'plus'] : ['plus']
        for (const mode of modes)
          for (const smooth of engine === 'chromium' ? [0, 1] : [1]) {
            const variants = {}
            const prefix = [engine, width, dpr, mode, smooth].join('-')
            for (const gap of ['00', '10', '01', '11']) {
              const url = new URL('./tags/index.html', import.meta.url)
              url.search = new URLSearchParams({ mode, smooth, gap, limit: 150 })
              await p.goto(url.href)
              variants[gap] = {}
              for (const when of mode === 'plus' ? ['initial', 'expanded'] : ['initial']) {
                if (when === 'expanded') {
                  await p.keyboard.press('Tab')
                  assert.equal(await p.locator(':focus').innerText(), '두 구멍 확대')
                  await p.keyboard.press('Space')
                  assert.equal(await p.locator('#detail').getAttribute('aria-expanded'), 'true')
                }
                await settle(p)
                const sizes = await p.locator('canvas:visible').evaluateAll((items) =>
                  items.map((el) => {
                    const r = el.getBoundingClientRect()
                    return [r.width, r.top >= 0 && r.bottom <= innerHeight]
                  })
                )
                assert.ok(sizes.every((s) => s[1]))
                const both = when === 'expanded'
                assert.equal(sizes.length, both ? 4 : 2)
                const large = sizes[both ? 2 : 1][0]
                assert.ok(large > 0)
                assert.equal(sizes[0][0] * (mode === 'fit' ? 1 : 6), large)
                if (both) assert.deepEqual([sizes[1][0], sizes[3][0]], [large, large])
                const png = await p.screenshot()
                assert.equal(png.readUInt32BE(16), width * dpr)
                assert.equal(png.readUInt32BE(20), 640 * dpr)
                variants[gap][when] = png
                await writeFile(join(root, [prefix, when, gap].join('-') + '.png'), png, { flag: 'wx' })
              }
            }
            for (const when of Object.keys(variants['00']))
              for (const [i, tag] of ['small', 'large'].entries()) {
                for (const fixed of ['0', '1']) {
                  const off = i ? fixed + '0' : '0' + fixed
                  const on = i ? fixed + '1' : '1' + fixed
                  const delta = await replayDifference(p, variants[off][when], variants[on][when])
                  book.push({
                    engine,
                    width,
                    dpr,
                    mode,
                    smooth,
                    when,
                    tag,
                    off,
                    on,
                    count: delta.count,
                    peak: delta.peak,
                    extent: delta
                  })
                }
              }
          }
        assert.deepEqual(errors, [])
        await p.close()
      }
  })
await writeFile(join(root, 'pairs.json'), JSON.stringify(book, null, 2) + '\n', { flag: 'wx' })
for (const key of new Set(book.map((r) => [r.engine, r.dpr, r.mode, r.when].join('/')))) {
  const g = book.filter((r) => [r.engine, r.dpr, r.mode, r.when].join('/') === key)
  const counts = g.map((r) => r.count)
  console.log(
    key,
    'equal',
    counts.filter((n) => !n).length,
    'of',
    g.length,
    'changed pixels',
    Math.min(...counts),
    Math.max(...counts)
  )
}
assert.equal(book.length, 192)
const cases = new Set()
for (const row of book) {
  assert.ok([320, 390].includes(row.width))
  const id = [row.engine, row.width, row.dpr, row.mode, row.smooth, row.when, row.off, row.on].join('-')
  assert.ok(!cases.has(id))
  cases.add(id)
}
