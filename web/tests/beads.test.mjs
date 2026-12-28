import { test } from 'node:test'
import assert from 'node:assert/strict'
import { visit, withBrowser, screens, settle } from '../research/browser.mjs'
import { visitFile } from '../research/local-file.mjs'
import { site, trace, motions } from '../research/at-use/steady.mjs'
import { checkExport, checkLine, readChart } from './bead-evidence.mjs'

async function selectRow(page, number) {
  await page.getByRole('combobox', { name: '줄 선택' }).selectOption({ label: number + '줄' })
}
async function selectDirection(page, turn) {
  await page.getByRole('combobox', { name: '꿰는 방식' }).selectOption({ label: turn ? '왕복 꿰기' : '항상 왼쪽부터' })
}
async function checkSupplies(page, chart) {
  const stock = new Map()
  for (const color of chart.flat()) stock.set(color, (stock.get(color) ?? 0) + 1)
  const expected = Array.from(stock, ([name, n]) => name + n + '알').sort()
  if (!await page.locator('details').evaluate(el => el.open)) await page.locator('summary').click()
  const actual = await page.locator('#supplies li').allInnerTexts()
  assert.deepEqual(actual.map(text => text.replace(/\s/g, '')).sort(), expected)
}

for (const name of ['chromium', 'firefox', 'webkit']) {
  test(name + ' • each color, start, chart row, downloaded bead and return', async () => {
    await withBrowser(name, async browser => {
      await visit(browser, site, screens[1], async (page, issues) => {
        let initial = null
        for (const palette of ['물빛', '노을', '밤바다', '물빛']) {
          await page.getByRole('radio', { name: palette }).check()
          const chart = await readChart(page, palette)
          const state = { chart, palette, number: 10, turn: true }
          await checkSupplies(page, chart)
          for (const turn of [true, false]) {
            await selectDirection(page, turn)
            for (const number of [1, 17, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 10]) {
              await selectRow(page, number)
              await checkLine(page, { ...state, number, turn })
            }
            const bytes = await checkExport(page, { ...state, turn })
            await selectRow(page, 11)
            assert.equal(await page.locator('#save-label').innerText(), '도안 저장 · TXT')
            await selectRow(page, 10)
            if (palette === '물빛' && turn) {
              if (initial) assert.deepEqual(bytes, initial)
              else initial = bytes
            }
          }
        }
        await page.locator('#how').click()
        const heading = await page.getByRole('dialog').getByRole('heading', { level: 2 }).boundingBox()
        assert.ok(heading.y >= 0)
        await page.keyboard.press('Escape')
        assert.equal(await page.evaluate(() => document.activeElement.id), 'how')
        await page.locator('summary').click()
        await selectDirection(page, true)
        const state = { chart: await readChart(page, '물빛'), palette: '물빛', number: 10, turn: true }
        await checkLine(page, state)
        assert.deepEqual(await checkExport(page, state), initial)
        await page.goto('about:blank')
        await page.goBack()
        await settle(page)
        await checkLine(page, state)
        assert.deepEqual(await checkExport(page, state), initial)
        await page.reload()
        await settle(page)
        await checkLine(page, state)
        assert.deepEqual(issues, [])
      }, { acceptDownloads: true })
    })
  })

  test(name + ' • local chart click, empty address, valid address, last button focus', async () => {
    await withBrowser(name, async browser => {
      await visitFile(browser, site, screens[0], async (page, issues) => {
        const local = page.url()
        await checkLine(page, { chart: await readChart(page, '물빛'), palette: '물빛', number: 1, turn: true })
        await page.goto(local + '#night-turn-10')
        await settle(page)
        const state = { chart: await readChart(page, '밤바다'), palette: '밤바다', number: 10, turn: true }
        await checkLine(page, state)
        const file = await checkExport(page, state)
        const box = await page.locator('#picture').boundingBox()
        for (const number of [1, 10, 17, 10]) {
          await page.mouse.click(box.x + box.width / 2, box.y + box.height * (number - .5) / 17)
          await checkLine(page, { ...state, number })
        }
        assert.deepEqual(await checkExport(page, state), file)
        await selectRow(page, 16)
        const next = page.getByRole('button', { name: '다음 줄' })
        await next.focus()
        await page.keyboard.press('Enter')
        await page.keyboard.press('Enter')
        await checkLine(page, { ...state, number: 17 })
        assert.equal(await next.evaluate(el => el === document.activeElement), true)
        assert.ok(await next.isDisabled())
        await page.keyboard.press('Shift+Tab')
        assert.equal(await page.evaluate(() => document.activeElement.id), 'which')
        await page.goto(local + '#pool-other-43')
        await settle(page)
        await checkLine(page, { chart: await readChart(page, '물빛'), palette: '물빛', number: 1, turn: true })
        assert.deepEqual(issues, [])
      }, { acceptDownloads: true })
    })
  })

  test(name + ' • keep the active palette and focus in view when panes stack', async () => {
    await withBrowser(name, async browser => {
      await visit(browser, site, screens[0], async (page, issues) => {
        await selectRow(page, 10)
        await page.getByRole('button', { name: '도안 저장 · TXT' }).focus()
        await page.keyboard.press('Tab')
        await page.keyboard.press('ArrowRight')
        const chart = await readChart(page, '노을')
        for (const viewport of [screens[1], screens[0], screens[3], screens[0]]) {
          await page.setViewportSize(viewport)
          await settle(page)
          await checkLine(page, { chart, number: 10, palette: '노을', turn: true })
          const choice = page.getByRole('radio', { name: '노을' })
          assert.ok(await choice.isChecked())
          assert.ok(await choice.evaluate(el => {
            const r = el.parentElement.getBoundingClientRect()
            return el === document.activeElement && el.matches(':focus-visible') &&
              getComputedStyle(el.parentElement).outlineStyle !== 'none' &&
              r.top >= 6 && r.bottom <= innerHeight - 6 && r.left >= 6 && r.right <= innerWidth - 6
          }))
        }
        await page.keyboard.press('Tab')
        assert.equal(await page.evaluate(() => document.activeElement.id), 'previous')
        assert.deepEqual(issues, [])
      })
    })
  })

  test(name + ' • repeat the same coordinate from the bottom without losing the button', async () => {
    await withBrowser(name, async browser => {
      for (const [motion, viewport] of [[motions[2], screens[1]], [motions[3], screens[3]]]) {
        await visit(browser, site, viewport, async (page, issues) => {
          const data = await trace(page, motion)
          assert.equal(data.reached, motion.to, JSON.stringify(data))
          assert.ok(data.maxMove <= 1)
          await page.evaluate(() => scrollTo(0, 0))
          await settle(page)
          assert.equal(await page.evaluate(() => document.body.style.minHeight), '')
          assert.deepEqual(issues, [])
        })
      }
    })
  })
}
