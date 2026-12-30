// Trace the actual artifact on either side of a deferred change, including a second edit.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { withBrowser, visit, settle, outputFolder } from '../browser.mjs'
import { visitFile } from '../local-file.mjs'
import { watchDownloads } from '../downloads.mjs'
import { digest } from '../observe.mjs'
import { reconcile } from './plan.mjs'

const d = '달포항 1부두',
  m = '모래항 3부두'
const port = (name, late) => [name, late ? '14:50' : '09:20', late ? '15:30' : '10:00']
const catalog = [port(d, false), port(m, false), port(d, true), port(m, true)]
export const names = catalog.map((parts) => parts.join(' / '))
const [a, b, c, e] = names
export const trip = [
  ['open', a],
  ['get'],
  ['choose', b],
  ['look'],
  ['return'],
  ['get'],
  ['cancel'],
  ['get'],
  ['choose', b],
  ['apply'],
  ['reopen'],
  ['get'],
  ['choose', e],
  ['return'],
  ['get'],
  ['cancel'],
  ['get'],
  ['choose', e],
  ['apply'],
  ['get'],
  ['choose', c],
  ['get'],
  ['apply'],
  ['get']
]
function identify(values) {
  const bits = values.map((v) => v.trim())
  return (
    names.find((_, i) => catalog[i].every((word, k) => bits[k] === word)) || 'Unexpected: ' + bits.join(' / ')
  )
}
function phrase(parts) {
  return parts[1] + ' · ' + parts[0]
}

export function readSvg(lines) {
  if (!Array.isArray(lines) || lines.length !== 12) return 'Unexpected SVG'
  const [title, roman, issuer, date, start, end, duration, harbor, to, passenger, fare, notice] = lines
  const common = [title, roman, issuer, date, duration, to, passenger, fare, notice]
  const expected = [
    '하늬도',
    'Hanui Island',
    '파랑해운 승선권',
    '2027년 5월 8일 (토)',
    '40분',
    '하늬도',
    '편도 · 성인 1명',
    '18,000원',
    '체험용 · 실제 승선 불가'
  ]
  if (common.some((v, i) => v !== expected[i])) return 'Unexpected service'
  return identify([harbor, start, end])
}

async function readSite(page) {
  const info = await page.evaluate(() => {
    const word = (s) => document.querySelector(s).innerText.trim()
    const rows = Array.from(document.querySelectorAll('label.sailing'))
    const words = (row) => [
      row.querySelector('.where span').innerText,
      row.querySelector('strong').lastChild.textContent,
      row.querySelector('.arrival').lastChild.textContent
    ]
    const visible = (el) => el.getClientRects().length && getComputedStyle(el).visibility === 'visible'
    const changes = document.querySelector('#changes')
    return {
      current: ['#gate', '#takes-off', '#arrives'].map(word),
      choices: rows.filter((r) => r.querySelector(':checked')).map(words),
      flags: rows.filter((r) => visible(r.querySelector('em'))).map(words),
      changed: visible(changes)
        ? Array.from(changes.children, (p) => Array.from(p.children, (n) => n.innerText))
        : [],
      enabled: ['#discard', '#confirm'].map((sel) => !document.querySelector(sel).disabled),
      notice: word('#storage-notice'),
      receipt: word('#receipt')
    }
  })
  const current = identify(info.current)
  const choice = info.choices.length === 1 ? identify(info.choices[0]) : null
  return {
    current,
    choice,
    flags: info.flags.map(identify),
    changed: info.changed,
    enabled: info.enabled,
    notice: info.notice,
    receipt: info.receipt
  }
}

export function mismarked(now) {
  const { current, choice, flags, enabled, changed } = now
  const problems = []
  if (flags.length !== 1 || flags[0] !== current) problems.push('current badge')
  const active = current !== choice
  if (enabled.length !== 2 || enabled.some((v) => v !== active)) problems.push('actions')
  const codes = [current, choice].map((key) => catalog[names.indexOf(key)])
  const expected =
    active && codes.every(Boolean)
      ? [
          ['현재 승선권', phrase(codes[0])],
          ['변경할 배편', phrase(codes[1])]
        ]
      : []
  if (JSON.stringify(changed) !== JSON.stringify(expected)) problems.push('summary')
  return problems
}

async function steer(page, action, item, back) {
  const radio = (key) =>
    page.getByRole('radio', { name: new RegExp(catalog[names.indexOf(key)].slice(0, 2).reverse().join('.*')) })
  if (action === 'choose') await radio(item).click()
  if (action === 'look') await radio(c).hover()
  if (action === 'return') {
    await page.getByRole('link', { name: '선착장 안내' }).click()
    const pier = page.getByRole('button', { name: d })
    await pier.click()
    await page.getByText('달포역에서 걸어서 7분', { exact: true }).waitFor()
    if (back) await page.goBack()
    else await page.getByRole('link', { name: '예약으로' }).click()
  }
  if (action === 'get') await page.getByRole('link', { name: /승선권 저장/ }).click()
  if (action === 'apply') await page.getByRole('button', { name: '이 배편으로 변경' }).click()
  if (action === 'cancel') await page.getByRole('button', { name: '선택 취소' }).click()
  if (action === 'reopen') await page.reload()
}

export async function exercise(page, { back, steps = trip, inspect, afterAction }) {
  const observer = watchDownloads(page)
  const rows = []
  try {
    for (const [index, [action, item]] of steps.entries()) {
      const before = action === 'get' ? await readSite(page) : null
      const received = await observer.during(
        async () => {
          await steer(page, action, item, back)
          await settle(page)
          if (afterAction) await afterAction(page, index + 1)
        },
        { timeout: action === 'get' ? 2800 : 0, quiet: action === 'get' ? 140 : 35 }
      )
      const screen = await readSite(page)
      const files = []
      const marks = mismarked(screen)
      const samples = []
      for (const { name, bytes } of received) {
        const lines = await page.evaluate((data) => {
          const svg = new DOMParser().parseFromString(data, 'image/svg+xml')
          return Array.from(svg.querySelectorAll('text'), (n) => n.textContent)
        }, bytes.toString('utf8'))
        const id = readSvg(lines)
        files.push(id)
        const meta = catalog[names.indexOf(id)]
        const expected =
          meta && '파랑해운-하늬도-' + meta[0].replace(' ', '') + '-' + meta[1].replace(':', '') + '.svg'
        if (name !== expected) marks.push('file name')
        if (!screen.receipt.includes(name) || !screen.receipt.includes('저장 요청')) marks.push('request notice')
        const hash = digest(bytes)
        samples.push({ name, hash })
        if (inspect) await inspect(id, hash, bytes)
      }
      if (before) {
        for (const key of ['current', 'choice', 'flags', 'changed']) {
          if (JSON.stringify(before[key]) !== JSON.stringify(screen[key])) marks.push('get changed ' + key)
        }
      }
      rows.push({ ordinal: index + 1, action, ...screen, marks, files, samples })
    }
  } finally {
    observer.close()
  }
  const checked = reconcile(names, steps, rows)
  const display = rows.flatMap((row) => row.marks.map((mark) => [row.ordinal, mark]))
  const warnings = rows.filter((row) => row.notice).map((row) => row.ordinal)
  return { rows, checked, display, warnings }
}

// Render a sample of every distinct file. Reading text alone cannot detect hidden ink.
async function observer(browser, dir, engine) {
  const seen = new Map()
  return async (key, hash, bytes) => {
    if (seen.has(hash)) return
    const seq = seen.size + 1
    seen.set(hash, key)
    const stem = join(dir, engine + '-' + seq)
    await writeFile(stem + '.svg', bytes, { flag: 'wx' })
    const page = await browser.newPage({ viewport: { width: 800, height: 880 }, locale: 'ko-KR', offline: true })
    try {
      await page.goto(pathToFileURL(stem + '.svg').href)
      await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise(requestAnimationFrame)
      })
      assert.equal(readSvg(await page.locator('text').allTextContents()), key)
      await page.screenshot({ path: stem + '.png' })
    } finally {
      await page.close()
    }
  }
}
async function run(site, engines, quick) {
  const out = await mkdtemp(join(await outputFolder('work'), 'passage-'))
  console.log(out.slice(process.cwd().length + 1))
  const journal = []
  for (const engine of engines) {
    await withBrowser(engine, async (browser) => {
      const inspect = await observer(browser, out, engine)
      for (const file of [false, true]) {
        for (const table of quick ? [false] : [false, true]) {
          for (const back of quick ? [true] : [true, false]) {
            const entry = file ? visitFile : visit
            const viewport = back ? { width: 320, height: 640 } : { width: 390, height: 844 }
            const row = { engine, file, table, back }
            try {
              await entry(
                browser,
                site,
                viewport,
                async (page, errors) => {
                  if (table) await page.goto(new URL('?order=table', page.url()).href)
                  const result = await exercise(page, { back, inspect })
                  Object.assign(row, result, { errors })
                },
                { acceptDownloads: true }
              )
            } catch (err) {
              row.failed = String(err).split('\n')[0]
            }
            journal.push(row)
            console.log(
              engine,
              file ? 'file' : 'http',
              table ? 'table' : 'ticket',
              back ? 'back' : 'link',
              row.failed || [
                row.checked.aligned,
                row.checked.different.length,
                row.display.length,
                row.warnings.length,
                row.errors.length
              ]
            )
          }
        }
      }
    })
  }
  await writeFile(join(out, 'records.json'), JSON.stringify(journal, null, 2) + '\n', { flag: 'wx' })
  if (
    journal.some(
      (row) =>
        row.failed || !row.checked.aligned || row.display.length || row.errors.length || row.warnings.length
    )
  )
    process.exitCode = 1
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2)
  const quick = args.includes('--quick')
  const engines = args.filter((x) => x !== '--quick')
  await run('research/change/passage', engines.length ? engines : ['chromium', 'firefox', 'webkit'], quick)
}
