// The control uses the previous per-change history policy in the same editor.
// Each engine, protocol and route starts in an isolated browser context.
import assert from 'node:assert/strict'
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { outputFolder, settle, visit, withBrowser } from '../browser.mjs'
import { watchDownloads } from '../downloads.mjs'
import { visitFile } from '../local-file.mjs'
import { studio, inks, original, inspect, assertStudio, takeSheet } from './glazing.mjs'
import { readGlass, words } from './tints.mjs'

const files = [
  'index.html',
  'pattern.js',
  'glass.js',
  'room.js',
  'recipe.js',
  'sheet.js',
  'studio.js',
  'focus.js',
  'studio.css',
  'room.css'
]
const attempt = "history.replaceState({ byeot: value }, '', url.href)"
const each = `function visitColors() {
  return {
    read: () => history.state?.byeot,
    write(value) {
      const url = new URL(location.href)
      url.hash = value.bench ? 'desk' : ''
      try { ${attempt} } catch {}
    }
  }
}`

export async function makeVisits() {
  const root = await mkdtemp(join(await outputFolder('work'), 'colors-'))
  const updated = await readFile(join(studio, 'visit.js'), 'utf8')
  for (const [name, code] of Object.entries({ each, updated })) {
    const dir = join(root, name)
    await mkdir(dir)
    for (const file of files) await copyFile(join(studio, file), join(dir, file))
    await writeFile(join(dir, 'away.html'), '<!doctype html><meta charset="utf-8"><title>다른 페이지</title>')
    assert.equal(code.split(attempt).length, 2)
    // Record an exception inside the copy without changing the browser API.
    await writeFile(
      join(dir, 'visit.js'),
      code.replace(
        attempt,
        `
      try {
        ${attempt}
        window.attempts?.push('returned')
      } catch(error){
        window.attempts?.push(error.name)
        throw error
      }`
      )
    )
  }
  return root
}

function observe(mode) {
  window.attempts = []
  window.changes = []
  addEventListener('change', (e) => window.changes.push([e.target.value, e.isTrusted, performance.now()]), true)
  addEventListener('pageshow', (e) => (window.reused = e.persisted))
  if (!['refuse', 'silent', 'both'].includes(mode)) return
  let calls = 0
  const original = history.replaceState.bind(history)
  history.replaceState = (...args) => {
    if (++calls === 1) return original(...args)
    if (mode === 'silent') return
    throw new DOMException('Simulated refusal', 'SecurityError')
  }
  if (mode === 'both')
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw new DOMException('Simulated refusal', 'SecurityError')
      }
    })
}

function log() {
  const value = history.state?.byeot
  return {
    changes: window.changes,
    attempts: window.attempts,
    reused: window.reused,
    recorded: value?.steps[value.at].colors,
    part: value?.part,
    cue: document.getElementById('color').innerText,
    warning: document.getElementById('retention').textContent
  }
}

async function setup(page, mode) {
  // Simulate prior use by another feature. This runs the actual History API.
  if (['prior', 'full', 'gap'].includes(mode))
    await page.evaluate(
      (n) => {
        for (let i = 0; i < n; i++) history.replaceState(history.state, '')
      },
      mode === 'full' ? 100 : 99
    )
  if (mode === 'next') {
    await page.locator('#next').focus()
    for (let i = 0; i < 109; i++) await page.keyboard.press('Enter', { delay: 15 })
    await page.locator('.paints label').nth(10).click()
    return { part: 1, colors: original.with(1, 10), expectedChanges: [10] }
  }
  const count = mode === 'burst' ? 107 : mode === 'leave' ? 10 : 2
  await page.locator('input:checked').focus()
  const expectedChanges = []
  for (let i = 0; i < count; i++) {
    if (i === 1 && ['gap', 'refuse', 'silent', 'both'].includes(mode)) await page.waitForTimeout(350)
    const forward = i % 22 < 11
    await page.keyboard.press(forward ? 'ArrowRight' : 'ArrowLeft', { delay: mode === 'burst' ? 15 : 0 })
    expectedChanges.push((expectedChanges.at(-1) ?? 0) + (forward ? 1 : -1))
  }
  return { part: 0, colors: original.with(0, expectedChanges.at(-1)), expectedChanges }
}

async function proof(page, colors) {
  const bag = watchDownloads(page, { maxBytes: 8 * 1024 * 1024 })
  const { bytes, file } = await takeSheet(page, bag, colors, { list: true })
  bag.close()
  assert.deepEqual(await words(page, bytes, colors), { part: [], dye: [] })
  // Compare the drawing independently of the printed list and the twelve chips.
  async function reference(dye) {
    const png = await page.evaluate((i) => makeSheet(Array(12).fill(i)).split(',')[1], dye)
    return (await inspect(page, Buffer.from(png, 'base64'))).art
  }
  const read = readGlass(file.art, await reference(11), await reference(5)).map((r) => r.dye)
  assert.deepEqual(read, colors)
  return bytes
}

async function travel(page, issues, root, info) {
  const { variant, protocol, engine, mode } = info
  const tag = [variant, engine, protocol, mode].join('-')
  await page.addInitScript(observe, mode)
  const target = new URL('index.html', page.url()).href
  const away = new URL('away.html', target).href
  await page.goto(target)
  await settle(page)
  const { part, colors, expectedChanges } = await setup(page, mode)
  let before
  if (!['quick', 'leave'].includes(mode)) {
    await page.waitForTimeout(340)
    before = await page.evaluate(log)
    assert.deepEqual(
      before.changes.map(([v, trusted]) => (trusted ? Number(v) : null)),
      expectedChanges
    )
    assertStudio(await inspect(page), colors, part, false)
    await page.screenshot({ path: join(root, tag + '-before.png') })
  }
  await page.goto(mode === 'leave' ? 'about:blank' : away)
  await page.goBack()
  await settle(page)
  const back = await page.evaluate(log)
  const view = await inspect(page)
  const actual = view.assigned.map((dye) => inks.indexOf(dye))
  assertStudio(view, actual, view.selected, false)
  await page.screenshot({ path: join(root, tag + '-back.png') })
  await writeFile(join(root, tag + '-sheet.png'), await proof(page, actual))
  await page.goto(away)
  await page.goto(target)
  await settle(page)
  assertStudio(await inspect(page), original, 0, false)
  assert.deepEqual(issues, [])
  const kept = part === view.selected && colors.join() === actual.join()
  return { ...info, part, colors, before, back, actual, selection: view.selected, kept }
}

export async function compare(engine) {
  const root = await makeVisits()
  console.log(relative(process.cwd(), root))
  const rows = []
  await withBrowser(engine, async (b) => {
    console.log(engine, b.version())
    for (const protocol of ['http', 'file']) {
      const open = protocol === 'http' ? visit : visitFile
      for (const variant of ['each', 'updated']) {
        const modes = ['burst', 'next']
        if (variant === 'updated') {
          modes.push('quick', 'leave', 'refuse', 'silent', 'both')
          if (engine === 'webkit') modes.push('prior', 'gap', 'full')
        }
        for (const mode of modes) {
          const info = { variant, protocol, mode, engine }
          const row = await open(
            b,
            join(root, variant),
            { width: 390, height: 844 },
            (page, issues) => travel(page, issues, root, info),
            { acceptDownloads: true }
          )
          rows.push(row)
          console.log(variant, protocol, mode, row.before?.attempts.length, row.back.reused, row.kept)
          await writeFile(join(root, 'records.json'), JSON.stringify(rows, null, 1) + '\n')
        }
      }
    }
  })
  return rows
}

if (import.meta.main) {
  const engines = process.argv.slice(2)
  if (!engines.length) engines.push('chromium', 'firefox', 'webkit')
  for (const engine of engines) {
    const rows = await compare(engine)
    for (const { variant, mode, kept } of rows) {
      if (variant === 'updated' && ['burst', 'next', 'quick', 'leave'].includes(mode) && !kept)
        process.exitCode = 1
    }
  }
}
