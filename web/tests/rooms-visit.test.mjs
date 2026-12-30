import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { settle, visit, withBrowser } from '../research/browser.mjs'
import { watchDownloads } from '../research/downloads.mjs'
import { prepare, trials } from '../research/specimens/visits.mjs'

// Check the text lines, including their ends, at the point of return.
async function readable(page, selector) {
  return page.locator(selector).evaluate((el) => {
    const range = document.createRange()
    range.selectNodeContents(el)
    const lines = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1)
    return (
      lines.length > 0 &&
      lines.every((r) =>
        [r.left + 0.7, r.right - 0.7].every((x) =>
          [r.top + 0.7, r.bottom - 0.7].every((y) => el.contains(document.elementFromPoint(x, y)))
        )
      )
    )
  })
}

async function frame(page) {
  await settle(page)
  const caption = page.locator('#caption')
  const visible = await caption.evaluate((e) => {
    const r = e.getBoundingClientRect()
    return (
      r.width > 0 &&
      r.height > 0 &&
      r.top >= 0 &&
      r.bottom <= innerHeight &&
      e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
    )
  })
  assert.ok(visible)
  const shot = await page.screenshot()
  const blank = await page.screenshot({ style: '#caption { visibility: hidden !important }' })
  assert.ok(!shot.equals(blank))
  return { shot, blank }
}

async function run(browser, folder, width, inside, i) {
  const cfg = JSON.parse(await readFile(join(folder, 'plan.json'), 'utf8'))
  assert.equal(cfg.width, width)
  assert.deepEqual(cfg.entryQuery, inside ? { caption: 'inside' } : {})
  const name = ['Window', 'Patio'][i]
  const light = ['6월 09:20 · 맑음 · 창빛과 보조광', '8월 14:10 · 맑음 · 역광과 보조광'][i]
  assert.ok(cfg.stages[1].question.includes(name))
  assert.deepEqual(
    cfg.stages.map((s) => s.mode),
    ['look', 'use', 'use', 'use', 'look', 'use', 'receive']
  )
  return visit(
    browser,
    join(folder, 'site'),
    { width, height: width === 390 ? 844 : 900 },
    async (page, issues) => {
      const opening = await frame(page)
      const room = (n) => page.locator('.rooms input').nth(n).click()
      await room(i)
      if (width === 390) await page.click('.quick')
      await page.locator('.times input').nth(i).click()
      await settle(page)
      assert.equal(await readable(page, '#light'), true)
      await room(i + 1)
      assert.equal(await page.innerText('#room'), ['Patio', 'Rouge'][i])
      await room(i)
      await page.click('.about .primary')
      const states = () => page.locator('.sheet strong').allInnerTexts()
      assert.deepEqual(await states(), ['들어감', '넘침', '들어감'])
      await page.click('#flip')
      assert.deepEqual(await states(), ['넘침', '들어감', '넘침'])
      await page.locator('.sheet button').nth(i).click()
      await page.mouse.move(1, 1)
      const returned = await frame(page)
      assert.ok(await readable(page, '#caption'))
      assert.equal(await readable(page, '#light'), width === 1440)
      if (width === 390) {
        assert.ok(await readable(page, '#slot'))
        assert.ok(await readable(page, '#price'))
        assert.ok(await page.locator('#light').evaluate((p) => p.getBoundingClientRect().top >= innerHeight))
      }
      assert.equal(await page.innerText('#room'), name)
      assert.equal(
        await page.innerText('#caption'),
        inside ? '사진을 열면 연출 시각과 빛을 볼 수 있습니다.' : '연출 예시 · ' + light
      )
      assert.equal(await page.innerText('#slot'), i ? '3월 20일 · 14–16시' : '3월 20일 · 09–11시')
      await page.click('#details')
      assert.equal(await page.innerText('.exposure'), '연출 예시 · ' + light)
      const detail = await page.locator('#info').screenshot()
      assert.match(await page.innerText('#list'), /직사광은 당일 확인/)
      await page.keyboard.press('Escape')
      await page.click('.mast .note')
      const downloads = watchDownloads(page)
      try {
        const received = await downloads.during(() => page.click('#get'))
        assert.equal(received.length, 1)
        assert.ok(received[0].bytes.toString().includes(light))
        // Independently received in the eight original visits, four times per set.
        assert.equal(
          createHash('sha256').update(received[0].bytes).digest('hex'),
          i
            ? 'c3e7f1deb8cbab550dd2d2c16f405d293dac5dd99c48159fe8465a4e56fd5999'
            : 'a17e1bac755cb5d2601ccf748ddb2f4c212ff033c03b34c62d2f21ad0752c3a0'
        )
        assert.equal(received[0].name, 'OddHour-' + name + '-' + (i ? '14' : '09') + 'h-340x420cm.txt')
        assert.deepEqual(issues, [])
        return { opening, returned, detail, file: received[0] }
      } finally {
        downloads.close()
      }
    },
    { entryQuery: cfg.entryQuery }
  )
}

test('matched first visits differ at the caption and preserve all instructions, details and receipts', async () => {
  const { dir, folders } = await prepare()
  try {
    assert.equal(folders.length, 8)
    assert.equal(new Set(folders).size, 8)
    await withBrowser('chromium', async (b) => {
      for (const [j, [width, i, first]] of [
        [390, 0, false],
        [1440, 1, true],
        [1440, 0, true],
        [390, 1, false]
      ].entries()) {
        const [l, r] = [2 * j, 2 * j + 1]
        assert.deepEqual(trials[l].stages, trials[r].stages)
        const a = await run(b, folders[l], width, first, i)
        const z = await run(b, folders[r], width, !first, i)
        for (const step of ['opening', 'returned']) {
          assert.ok(!a[step].shot.equals(z[step].shot))
          assert.ok(a[step].blank.equals(z[step].blank), [j, width, step].join(' '))
        }
        assert.ok(a.detail.equals(z.detail))
        assert.deepEqual(a.file, z.file)
      }
    })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
