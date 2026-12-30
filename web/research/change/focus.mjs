import assert from 'node:assert/strict'
import { withBrowser, visit, settle, outputFolder } from '../browser.mjs'
import { watchDownloads } from '../downloads.mjs'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
const site = 'research/change/passage'
const out = await mkdtemp(join(await outputFolder('work'), 'move-'))
console.log(out.slice(process.cwd().length + 1))
const engines = process.argv.slice(2)
const keys = [],
  presses = []
async function measure(p) {
  return p.evaluate(() => {
    const q = (s) => document.querySelector(s)
    const rect = (el) => {
      const r = el.getBoundingClientRect(),
        style = getComputedStyle(el)
      return [
        Math.round(r.y),
        Math.round(r.bottom),
        style.outlineStyle,
        Math.round(r.top) - parseFloat(style.outlineOffset)
      ]
    }
    const el = document.activeElement
    const row = q('input:checked').closest('label')
    return {
      focus: el.id || el.tagName,
      selection: q('input:checked').id,
      current: q('#gate').innerText,
      depart: q('#takes-off').innerText,
      sy: scrollY,
      ring: rect(row),
      radio: rect(q('input:checked')),
      file: rect(q('#save')),
      receipt: rect(q('#receipt')),
      where: q('#receipt').innerText,
      focusVisible: el.matches(':focus-visible')
    }
  })
}
async function check(p, mode, table, row) {
  const font = row.scale
  if (table) await p.goto(new URL('index.html?order=table', p.url()).href)
  const style = () => p.evaluate((s) => (document.documentElement.style.fontSize = s + '%'), font)
  await style()
  const obs = watchDownloads(p)
  const press = async (key, n = 1) => {
    for (let i = 0; i < n; i++) {
      await p.keyboard.press(key)
      await settle(p)
    }
  }
  const picture = async (key) => p.screenshot({ path: join(out, row.id + '-' + key + '.png') })
  const follow = async () => {
    await Promise.all([p.waitForEvent('framenavigated'), p.keyboard.press('Enter')])
    await p.waitForLoadState()
    await style()
    await settle(p)
  }
  await press('Tab', table ? 2 : 3)
  row.moves = [await measure(p)]
  for (let n = 0; n < 3; n++) {
    await press('ArrowDown')
    row.moves.push(await measure(p))
    if (n === 1 && mode === 'back' && row.width === 320 && !table) await picture('lower')
  }
  {
    await press('Shift+Tab', table ? 1 : 2)
    if ((await p.locator(':focus').innerText()) !== '선착장 안내') throw Error('guide unavailable')
    await follow()
    await press('Tab', 2)
    await press('Enter')
    await p.getByText('달포역에서 걸어서 7분', { exact: true }).waitFor()
    if (mode === 'link') {
      await press('Shift+Tab')
      await follow()
    } else {
      await p.goBack()
      await p.waitForLoadState()
      await style()
      await settle(p)
    }
    row.resume = await measure(p)
    if (row.width === 320) await picture('resume')
  }
  await press('Tab', 2)
  if ((await p.locator('#confirm:focus').count()) !== 1) throw Error('confirmation not focused')
  await press('Enter')
  row.issued = await measure(p)
  await press('Tab')
  const list = await obs.during(() => press('Enter'))
  row.saved = await measure(p)
  if (row.width === 320) await picture('received')
  row.files = list.map((x) => x.name)
  obs.close()
}
async function hold(p, engine, width, height, table) {
  if (table) await p.goto(new URL('index.html?order=table', p.url()).href)
  await p.evaluate(() => {
    const changes = [],
      presses = []
    document.addEventListener('change', (e) => changes.push(e.target.id))
    document.addEventListener('pointerdown', (e) =>
      presses.push(e.target.closest('.sailing')?.querySelector('input')?.id || e.target.id)
    )
    window.presses = presses
    window.changes = changes
  })
  const snap = async (x, y) =>
    p.evaluate(
      ({ x, y }) => {
        const target = document.elementFromPoint(x, y)
        return {
          id: target?.closest('.sailing')?.querySelector('input')?.id || target?.id || null,
          selected: document.querySelector(':checked')?.id,
          scroll: scrollY,
          n: changes.length,
          down: presses.length
        }
      },
      { x, y }
    )
  for (const delta of [0, -1, 1])
    for (const kind of ['radio', 'name', 'edge'])
      for (const out of [true, false]) {
        await p.setViewportSize({ width, height })
        const prev = await p.locator('input:checked').getAttribute('id')
        const id = prev === 'm2' ? 'd9' : 'm2'
        const row = p.locator('label').filter({ has: p.locator('#' + id) })
        await row.scrollIntoViewIfNeeded()
        await settle(p)
        const loc = kind === 'edge' ? row : kind === 'name' ? row.locator('.where span') : row.locator('input')
        const r = await loc.boundingBox()
        const x = Math.floor(r.x + r.width / 2)
        const y = Math.floor(r.y + (kind === 'edge' ? (delta > 0 ? 2 : r.height - 3) : r.height / 2))
        await p.mouse.move(x, y)
        const before = await snap(x, y)
        if (before.id !== id) throw Error('miss before press ' + JSON.stringify({ id, before, r }))
        await p.mouse.down()
        if (delta) await p.setViewportSize({ width, height: height + delta })
        if (out) await p.mouse.move(2, Math.min(y, height - 4))
        await settle(p)
        const during = await snap(x, y)
        await p.mouse.up()
        await settle(p)
        const after = await snap(x, y)
        const complete =
          during.n === before.n &&
          during.selected === prev &&
          during.down === before.down + 1 &&
          (out || during.id === id) &&
          after.n === before.n + (out ? 0 : 1) &&
          after.selected === (out ? prev : id)
        presses.push({ engine, width, table, delta, kind, out, id, x, y, before, during, after, complete })
      }
}

function audit(r) {
  const inside = ([top, bottom]) => top >= 0 && bottom <= r.height && top < bottom
  const rowInView = (t) => inside(t.ring) && t.ring[2] === 'solid' && t.focus === t.selection
  assert.ok(r.moves.length === 4 && r.moves.every(rowInView), 'row visibility')
  assert.deepEqual(
    r.moves.map((x) => x.selection),
    ['d9', 'm9', 'd2', 'm2']
  )
  assert.ok(rowInView(r.resume) && r.resume.selection === 'm2', 'return to chosen trip')
  assert.equal(r.resume.current, '달포항 1부두')
  assert.equal(r.issued.current, '모래항 3부두')
  assert.equal(r.issued.depart, '14:50')
  assert.equal(r.issued.focus, 'pass-label')
  assert.equal(r.saved.focus, 'save')
  assert.deepEqual(r.files, ['파랑해운-하늬도-모래항3부두-1450.svg'])
  assert.ok(
    inside(r.saved.receipt) && inside(r.saved.file) && r.saved.where.includes(r.files[0]),
    'request notice'
  )
  assert.deepEqual(r.errors, [])
}

for (const engine of engines.length ? engines : ['chromium', 'firefox', 'webkit']) {
  await withBrowser(engine, async (browser) => {
    for (const width of [320, 390])
      for (const table of [false, true]) {
        const height = width === 320 ? 640 : 844
        for (const mode of ['back', 'link'])
          for (const variant of ['default', 'large', 'later']) {
            const id = [engine, width, table ? 'table' : 'ticket', mode, variant].join('-')
            const row = {
              engine,
              id,
              width,
              height,
              table,
              mode,
              variant,
              scale: variant === 'default' ? 100 : 200
            }
            try {
              await visit(
                browser,
                site,
                { width, height },
                async (page, errors) => {
                  row.errors = errors
                  await check(page, mode, table, row)
                },
                { acceptDownloads: true },
                async (page) => {
                  if (variant === 'large')
                    await page.addInitScript(() => {
                      document.addEventListener(
                        'DOMContentLoaded',
                        () => {
                          document.documentElement.style.fontSize = '200%'
                        },
                        { once: true }
                      )
                    })
                }
              )
              audit(row)
            } catch (err) {
              row.error = String(err).split('\n')[0]
            }
            keys.push(row)
          }
        await visit(browser, site, { width, height }, async (page, errors) => {
          await hold(page, engine, width, height, table)
          assert.deepEqual(errors, [])
        })
      }
  })
}
await writeFile(join(out, 'records.json'), JSON.stringify({ keys, presses }, null, 2) + '\n', { flag: 'wx' })
const missing = keys.filter((k) => k.error)
const missed = presses.filter((k) => !k.complete)
console.log(
  'keys',
  keys.length,
  'failed',
  missing.map((r) => [r.id, r.error])
)
console.log('presses', presses.length, 'failed', missed.length)
assert.equal(presses.length, keys.length * 3)
if (missing.length || missed.length) process.exitCode = 1
