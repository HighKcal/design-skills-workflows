import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import { visit, withBrowser, settle } from '../research/browser.mjs'
import { watchDownloads } from '../research/downloads.mjs'
import { studio, original, inspect, assertStudio, takeSheet } from '../research/surface/glazing.mjs'

// Explicitly control entry identity, timer order and storage failures in the small model.
const code = await readFile(studio + '/visit.js', 'utf8')
function fixture() {
  const navigation = { currentEntry: { key: 'slot', id: 'one' } }
  const history = {
    state: null,
    replaceState(value) {
      history.state = value
    }
  }
  const data = new Map()
  const tasks = new Set()
  const hooks = new Map()
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    removeItem: (k) => data.delete(k),
    setItem: (k, v) => data.set(k, v)
  }
  let warning
  const setup = runInNewContext(code + '\nvisitColors', {
    URL,
    history,
    sessionStorage: storage,
    window: { navigation },
    location: new URL('file:///work/index.html'),
    document: { addEventListener() {} },
    setTimeout: (f) => {
      tasks.add(f)
      return f
    },
    clearTimeout: (f) => tasks.delete(f),
    addEventListener: (key, fn) => hooks.set(key, fn),
    removeEventListener: (key) => hooks.delete(key)
  })
  const start = () =>
    setup(
      (s) => Number.isInteger(s?.dye),
      (value) => {
        warning = value
      }
    )
  return {
    start,
    navigation,
    history,
    storage,
    data,
    tasks,
    hooks,
    warning: () => warning,
    tick: () => [...tasks].forEach((f) => f())
  }
}
const dye = (n) => ({ dye: n, bench: false })

test('delay only the record, drain the latest edit once on a file departure', () => {
  const f = fixture(),
    edit = f.start()
  for (let i = 0; i < 12; i++) edit.write(dye(i))
  assert.equal(f.tasks.size, 1)
  assert.equal(f.history.state, null)
  const leave = f.hooks.get('beforeunload')
  leave()
  assert.equal(f.history.state.byeot.dye, 11)
  assert.equal(f.hooks.has('beforeunload'), false)
  assert.equal(f.tasks.size, 0)
  assert.equal(f.data.size, 0)
})

test('refused or silently ignored changes belong to one entry, never just a URL or slot', () => {
  for (const silent of [true, false]) {
    const f = fixture(),
      edit = f.start()
    edit.write(dye(1))
    f.tick()
    const original = f.history.replaceState
    f.history.replaceState = () => {
      if (!silent) throw new Error('Refused')
    }
    edit.write(dye(8))
    f.tick()
    assert.equal(f.warning(), true)
    assert.equal(f.data.size, 1)
    const old = f.history.state
    f.navigation.currentEntry.id = 'different'
    f.history.state = null
    assert.equal(f.start().read(), undefined)
    f.navigation.currentEntry.id = 'one'
    f.history.state = old
    f.history.replaceState = original
    assert.equal(f.start().read().dye, 8)
    assert.equal(f.data.size, 0)
    assert.equal(f.warning(), false)
  }
})

test('a failed replacement cannot leave an older temporary palette for a new document', () => {
  const f = fixture(),
    edit = f.start()
  f.history.replaceState = () => {
    throw new Error('Refused')
  }
  edit.write(dye(1))
  f.tick()
  assert.equal(f.data.size, 1)
  f.storage.setItem = () => {
    throw new Error('Full')
  }
  edit.write(dye(8))
  f.tick()
  assert.equal(f.data.size, 0)
  assert.equal(edit.read().dye, 8)
  assert.equal(f.start().read(), undefined)
})

test('an unidentified visit has no shared fallback', () => {
  const f = fixture(),
    edit = f.start()
  f.navigation.currentEntry.id = ''
  f.history.replaceState = () => {
    throw new Error('Refused')
  }
  edit.write(dye(8))
  f.tick()
  assert.equal(f.warning(), true)
  assert.equal(f.data.size, 0)
  assert.equal(f.start().read(), undefined)
})

for (const engine of ['chromium', 'firefox', 'webkit']) {
  test(engine + ' • leave a new edit by going Back, then return, undo, redo and download', () =>
    withBrowser(engine, (b) =>
      visit(b, studio, { width: 390, height: 844 }, async (page, issues) => {
        const color = (n) => page.locator('.paints label').nth(n).click()
        const see = async (n, desk) => {
          await settle(page)
          assertStudio(await inspect(page), original.with(0, n), 0, desk)
        }
        const committed = (n) =>
          page.waitForFunction((c) => {
            const state = history.state?.byeot
            return state?.steps[state.at].colors[0] === c
          }, n)
        await color(11)
        await committed(11)
        await page.goto(page.url() + '#desk')
        await see(0, true)
        await color(1)
        await committed(1)
        await color(8)
        await page.goBack()
        await see(11, false)
        await page.goForward()
        await see(8, true)
        await page.locator('#undo').click()
        await see(1, true)
        await page.locator('#redo').click()
        await see(8, true)
        const bag = watchDownloads(page, { maxBytes: 8 * 1024 * 1024 })
        await takeSheet(page, bag, original.with(0, 8), { list: true })
        bag.close()
        assert.deepEqual(issues, [])
      })
    )
  )

  test(engine + ' • a warning leaves the controls in place in a short window and at 200% type', () =>
    withBrowser(engine, async (b) => {
      for (const [width, height, scale] of [
        [320, 240, 100],
        [320, 240, 200],
        [390, 844, 100],
        [844, 390, 150]
      ]) {
        await visit(b, studio, { width, height }, async (page, issues) => {
          await page.evaluate((pct) => {
            document.documentElement.style.fontSize = pct + '%'
            history.replaceState = () => {
              throw new DOMException('Simulation', 'SecurityError')
            }
          }, scale)
          const shape = () =>
            page.evaluate(() =>
              ['.paints label:last-child', '#view', '#reset'].flatMap((sel) => {
                const { x, y, width, height } = document.querySelector(sel).getBoundingClientRect()
                return [x, y + scrollY, width, height]
              })
            )
          await settle(page)
          const before = await shape()
          await page.locator('.paints label').nth(2).click()
          const button = page.getByRole('button', { name: '색 조합표 보기', exact: true })
          await button.locator('small').waitFor({ state: 'visible' })
          await settle(page)
          assert.match(await page.locator('#retention').textContent(), /PNG/)
          const after = await shape()
          assert.ok(
            before.every((v, i) => Math.abs(v - after[i]) < 0.05),
            JSON.stringify({ before, after })
          )
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
          await button.click()
          await page.locator('#proof[open]').waitFor()
          assert.deepEqual(issues, [])
        })
      }
    })
  )
}
