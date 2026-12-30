// A single local site per visit. For trusted fixtures and fictitious review tasks only.
// Replies and screenshots stay in the ignored work/ folder. No user accounts or analytics.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { appendFile, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { createInterface } from 'node:readline'
import { setTimeout as wait } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { outputFolder, settle, visit, withBrowser } from './browser.mjs'
import { readDownload } from './downloads.mjs'
import { act, holdPointer, popupNotice } from './review-console.mjs'
import { plainPng } from './review-screens.mjs'

const instructions = 'answer 한 줄 | quit'
const input = 'c X Y | m X Y | w DY [DX] | drag X Y X Y | key Tab | text words | show'
const verb = text => text.trim().split(/\s+/)[0]
const allowed = new Set(['c', 'm', 'w', 'drag', 'key', 'text', 'show'])

// Use the same input timing both for scene checks and for the next reader.
export async function prepareVisit(page, start, stop = () => false) {
  assert.ok(Array.isArray(start) && start.every(s => allowed.has(verb(s))))
  for (const step of start) {
    if (stop()) return false
    assert.ok(!await holdPointer(page, step), popupNotice)
    await act(page, step)
    await wait(200)
  }
  await wait(300)
  return !stop()
}

// Only pointer, scrolling and navigation commands can be used for replays.
// Never store inserted text or arbitrary individual characters as a route.
function routeStep(step) {
  const [kind, ...args] = step.trim().split(/\s+/)
  if (['c', 'm', 'drag', 'w'].includes(kind)) return [kind, ...args.map(Number)].join(' ')
  if (kind === 'key' && /^(?:Shift\+Tab|Tab|Enter|Space|Arrow(?:Down|Up|Left|Right)|Home|End|PageUp|PageDown|Escape)$/.test(args[0]))
    return 'key ' + args[0]
  return kind === 'show' ? 'show' : null
}

async function readPlan(base) {
  const file = join(base, 'plan.json')
  assert.equal(await realpath(file), file)
  const { width, start = [], stages, entryQuery = {} } = JSON.parse(await readFile(file, 'utf8'))
  assert.ok(entryQuery && typeof entryQuery === 'object' && !Array.isArray(entryQuery))
  assert.ok(Object.values(entryQuery).every(value => typeof value === 'string'))
  assert.ok([390, 1440].includes(width))
  assert.ok(Array.isArray(stages) && stages.length > 0)
  assert.ok(Array.isArray(start) && start.every(s => allowed.has(verb(s))))
  for (const { mode, question } of stages) {
    assert.ok(['look', 'use', 'receive', 'first'].includes(mode))
    assert.ok(typeof question === 'string' && question.trim() && !/[\r\n]/.test(question))
  }
  return { viewport: { width, height: width === 390 ? 844 : 900 }, start, stages, entryQuery }
}

export async function firstUse(folder, commands, print = console.log, inspectReplay = {}) {
  assert.match(folder, /^work\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/)
  const base = await outputFolder(folder)
  const { viewport, start, stages, entryQuery } = await readPlan(base)
  const dir = await mkdtemp(join(base, 'visit-'))
  const report = row => appendFile(join(dir, 'events.jsonl'), JSON.stringify(row) + '\n')
  const line = commands[Symbol.asyncIterator]()
  let stage = -1
  let sequence = 0
  let trigger = null
  let shown = 0
  let interrupted = false
  let complete = false
  const pending = []
  const listen = page => {
    page.on('dialog', dialog => {
      const visible = ['use', 'receive'].includes(stages[stage]?.mode)
      const event = { stage, dialog: dialog.type(), visible }
      if (visible) print('Dialog ' + JSON.stringify(dialog.message()))
      else interrupted = true
      pending.push(report(event), visible ? dialog.accept() : dialog.dismiss())
    })
    page.on('download', item => {
      const when = stage
      const attempt = trigger
      const event = { stage: when, file: true, after: attempt }
      if (when < 0) interrupted = true
      pending.push(readDownload(item).then(async ({ name, bytes }) => {
        // An event can arrive late. The preceding click is context, not proof of its source.
        const visible = attempt !== null && when === stage && attempt === trigger
        if (visible) {
          shown++
          print('Downloaded ' + JSON.stringify({ name, text: new TextDecoder().decode(bytes) }))
        }
        await report({ ...event, visible, bytes: bytes.length,
          sha256: createHash('sha256').update(bytes).digest('hex') })
      }, () => report({ ...event, visible: false, failed: true })))
    })
  }
  const stop = async () => {
    if (interrupted) print('별도 창 또는 준비 중 파일이 있어 검토를 중단했습니다.')
    await report({ stage, stopped: true })
  }
  try {
    await withBrowser('chromium', browser =>
      visit(browser, join(base, 'site'), viewport, async page => {
        let count = 0
        let latest
        const screen = async (actions, route) => {
          await settle(page)
          const png = await page.screenshot({ caret: 'hide' })
          plainPng(png)
          assert.equal(png.readUInt32BE(16), viewport.width)
          assert.equal(png.readUInt32BE(20), viewport.height)
          const name = String(++count).padStart(3, '0') + '.png'
          await writeFile(join(dir, name), png, { flag: 'wx' })
          await report({ stage, name, actions, route })
          // The presentation CLI never supplies this. Inspect a replay only after
          // the frame has been saved, without adding fields to the reader's record.
          if (inspectReplay.afterFrame) await inspectReplay.afterFrame({ page, name, stage })
          return name
        }
        const show = name => print(relative(process.cwd(), join(dir, name)))
        if (!await prepareVisit(page, start, () => interrupted)) return stop()
        const first = await screen(['open'])
        latest = first
        for (stage = 0; stage < stages.length; stage++) {
          if (interrupted) return stop()
          shown = 0
          const { mode, question } = stages[stage]
          const browse = mode === 'use' || mode === 'receive'
          print(String(stage + 1) + '. ' + question)
          print(browse ? input + ' | ' + instructions : instructions)
          const current = () => mode === 'first' ? first : latest
          show(current())
          while (true) {
            const { value, done } = await line.next()
            if (interrupted || done || value.trim() === 'quit') return stop()
            const answer = /^answer\s+(.+)$/u.exec(value.trim())
            if (answer) {
              trigger = null
              const received = mode === 'receive' ? { filesShown: shown } : {}
              await report({ stage, screen: current(), ...received, answer: answer[1] })
              break
            }
            const steps = value.split(/\s+\|\s+/)
            if (!browse || !steps.every(s => allowed.has(verb(s)))) {
              print('허용된 조작을 확인해 주세요.')
              continue
            }
            const actions = []
            const route = []
            for (const step of steps) {
              if (await holdPointer(page, step)) {
                await report({ stage, withheld: verb(step), reason: 'select-open' })
                print(popupNotice)
                break
              }
              sequence++
              if (mode === 'receive' && (verb(step) === 'c' || /^key\s+(Enter|Space)$/.test(step.trim()))) {
                if (inspectReplay.beforeAttempt) {
                  await inspectReplay.beforeAttempt({ page, stage, attempt: sequence, action: routeStep(step) })
                }
                trigger = sequence
                await report({ stage, attempt: sequence, action: verb(step) })
              }
              try { await act(page, step) }
              catch {
                trigger = null
                actions.push('failed')
                route.push(null)
                print('조작 실패')
                break
              }
              actions.push(verb(step))
              route.push(routeStep(step))
              await wait(100)
            }
            await wait(260)
            if (actions.length) latest = await screen(actions, route)
            show(latest)
          }
        }
        complete = true
      }, { acceptDownloads: true, entryQuery }, listen))
  } finally {
    await Promise.all(pending)
  }
  if (complete) {
    await report({ complete: true })
    print('기록 완료')
  }
  return dir
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = createInterface({ input: process.stdin, terminal: false })
  try { await firstUse(process.argv[2], input) }
  finally { input.close() }
}
