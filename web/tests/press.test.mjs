import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { build } from '../research/continuity/press/build.mjs'
import { atlasFile, hands } from '../research/continuity/press/hands.mjs'
import { visit, settle, withBrowser } from '../research/browser.mjs'
import { watchDownloads } from '../research/downloads.mjs'

const { sites } = await build()

test('only the specified layout groups are held', async () => {
  for (const file of ['index.html', 'style.css', 'main.js']) {
    const archived = await readFile(join('runs/0006/after/out/y2', file))
    assert.deepEqual(await readFile(join(sites.original, file)), archived)
    if (file === 'main.js') assert.deepEqual(await readFile(join(sites.steady, file)), archived)
  }
  const html = (site) => readFile(join(sites[site], 'index.html'), 'utf8')
  const steady = await html('steady')
  assert.equal(steady.replaceAll(' data-layout', ''), await html('keys'))
  const layout = steady.split('<style data-layout>')[1].split('</style>')[0]
  assert.doesNotMatch(layout, /forced-colors/)
  assert.equal((layout.match(/@media/g) || []).length, 5)
  assert.match(await html('end'), /"title" "options" "plan" "export"/)
  assert.match(steady, /"title" "options" "export" "plan"/)
})

test('actual file, swapped tutors, extra line and wrong name', async () =>
  withBrowser('chromium', (b) =>
    visit(b, sites.steady, { width: 390, height: 420 }, async (page, problems) => {
      for (const key of ['Tab', 'ArrowDown', 'ArrowDown', 'Tab']) await page.keyboard.press(key)
      await settle(page)
      const bag = watchDownloads(page)
      const files = await bag.during(() => page.locator('#download').click())
      bag.close()
      assert.equal(files.length, 1)
      const [file] = files
      const txt = file.bytes.toString()
      assert.ok(atlasFile(file))
      for (const value of [
        txt.replace(/Nell|Ivo/g, (s) => (s === 'Nell' ? 'Ivo' : 'Nell')),
        txt + 'A31 Peacock 1 sheets',
        txt.replace('A31', 'A33')
      ])
        assert.ok(!atlasFile({ ...file, bytes: Buffer.from(value) }))
      assert.ok(!atlasFile({ ...file, name: 'wrong.txt' }))
      assert.deepEqual(problems, [])
    })
  ))

const atHeight = { test: 'one', width: 320, height: 360 }
const atWidth = { test: 'wide', width: 1000, height: 680, where: 'here', target: 'cloth-journal' }

test('keep the intended press and allow a slide-off', async () =>
  withBrowser('chromium', async (b) => {
    const checks = [atHeight, { ...atHeight, cancel: true }, atWidth, { ...atWidth, cancel: true }]
    for (const site of ['steady', 'end']) {
      const rows = await hands(b, 'chromium', site, sites[site], checks)
      assert.deepEqual(
        rows.map((r) => r.count),
        [1, 0, 0, 0]
      )
      for (const row of rows) {
        assert.ok(row.ok, JSON.stringify(row))
        assert.equal(row.before.id, row.held.id)
        assert.equal(row.after.restored, true)
      }
    }
  }))

test('control arms separate pending scroll from responsive reflow', async () =>
  withBrowser('chromium', async (b) => {
    const run = (site) => hands(b, 'chromium', site, sites[site], [atHeight, atWidth])
    const [pilot, keys] = [await run('pilot'), await run('keys')]
    assert.ok(pilot[0].held.sy > pilot[0].before.sy)
    assert.equal(pilot[0].count, 0)
    assert.equal(keys[0].count, 1)
    for (const pair of [pilot, keys]) {
      assert.equal(pair[1].before.sy, pair[1].held.sy)
      assert.notEqual(pair[1].held.id, pair[1].target)
      assert.equal(pair[1].received, false)
    }
  }))

for (const engine of ['chromium', 'firefox', 'webkit']) {
  test(engine + ' • Window and a real sheet at the bottom of a short screen', async () =>
    withBrowser(engine, async (browser) => {
      for (const [width, height] of [
        [320, 240],
        [320, 360],
        [390, 420]
      ])
        for (const keyRoute of [true, false]) {
          await visit(browser, sites.end, { width, height }, async (page, problems) => {
            for (const key of ['Tab', 'ArrowDown', 'ArrowDown', 'Tab', 'ArrowRight'])
              await page.keyboard.press(key)
            await settle(page)
            if (keyRoute) await page.keyboard.press('Tab')
            else {
              await page.mouse.move(width / 2, height / 2)
              await page.mouse.wheel(0, 1800)
              await page.waitForFunction(
                () => scrollY + innerHeight + 1 >= document.documentElement.scrollHeight
              )
            }
            await settle(page)
            const last = await page.evaluate(() => {
              const row = document.querySelector('.bench:last-child')
              const parts = [
                row.querySelector('h3'),
                row.querySelector('.stop'),
                row.querySelector('.tutor'),
                ...row.querySelectorAll('.stock'),
                row.querySelector('.total'),
                document.querySelector('#recap'),
                document.querySelector('#download')
              ]
              return parts.map((el) => {
                const { x, y, width, height, right, bottom } = el.getBoundingClientRect()
                const free = Math.min(x, y, innerWidth - right, innerHeight - bottom)
                const hit = el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
                return { text: el.innerText.trim().replace(/\s+/g, ' '), free, hit }
              })
            })
            assert.equal(last[0].text, 'Window')
            assert.ok(
              last.every((el) => el.free >= 6 && el.hit),
              JSON.stringify(last)
            )
            const bag = watchDownloads(page)
            const files = await bag.during(
              async () => {
                if (keyRoute) await page.keyboard.press('Enter')
                else {
                  const el = await page.locator('#download').boundingBox()
                  await page.mouse.click(el.x + el.width / 2, el.y + el.height / 2)
                }
              },
              { timeout: 1200, quiet: 80 }
            )
            bag.close()
            assert.equal(files.length, 1)
            assert.equal(files[0].name, 'fenloop-2027-05-16-1140-atlas-case.txt')
            const window = files[0].bytes.toString().split('3. Window')[1]
            assert.equal(
              window.trim().replace(/\s+/g, ' '),
              '— Tutor Ivo A32 Stone 10 sheets A33 French curl 8 sheets Bench subtotal 18 sheets'
            )
            assert.deepEqual(problems, [])
          })
        }
    })
  )
}
