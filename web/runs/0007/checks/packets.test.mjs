import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { withBrowser } from '../../../research/browser.mjs'
import { digest } from '../../../research/observe.mjs'
import { spec, scenes, title, locate, pairs, widths, readJSON, scratch } from './records.mjs'
import { jobs, reversals, plan, panels, spreadSheets } from './packets.mjs'

test('match visits by full source and exact scene flags, not by brief and width alone', () => {
  const captures = []
  for (const pair of pairs)
    for (const width of widths)
      for (const js of ['one', 'two']) {
        const png = digest('frame')
        const frames = Object.fromEntries(scenes.map((k) => [k, { name: title(width, k), png }]))
        const sources = { html: 'a', css: 'b', js }
        captures.push({ pair, width, sources, start: ['c 4 5'], frames })
        assert.equal(locate(captures, pair, width, sources), captures.at(-1))
      }
  const [r] = captures
  const find = () => locate(captures, r.pair, r.width, r.sources)
  assert.throws(() => locate(captures, r.pair, r.width, { ...r.sources, css: 'wrong' }), /matching/)
  captures.push(structuredClone(r))
  assert.throws(find, /matching/)
  captures.pop()
  const original = r.frames
  r.frames = { ...original, pick: original.commit }
  assert.throws(find)
  delete r.frames.pick
  assert.throws(find)
  r.frames = original
  r.start = []
  assert.throws(find)
})

test('actual outputs follow the predeclared handoff even after editing and returning', () => {
  for (const pair of pairs) {
    const spec1 = spec(pair)
    const { steps, initial, current, choice } = spec1
    const receipts = steps.flatMap((e) => e.files)
    assert.equal(steps[0].current, initial)
    assert.equal(new Set([initial, current, choice]).size, 3)
    assert.deepEqual(new Set(receipts), new Set(Object.keys(spec1.values)))
    assert.equal(receipts.length, pair[0] === 'x' ? 9 : 12)
    const after = steps.findIndex((s) => s.action === 'return' && s.current === current)
    assert.ok(after > 0)
    assert.equal(steps[after].choice, choice)
    assert.deepEqual(steps[after + 1].files, [current])
    assert.equal(steps[after + 2].choice, current)
    assert.deepEqual(steps[after + 3].files, [current])
    assert.deepEqual(steps[after + 6].files, [choice])
  }
})

test('single visitors begin at one of two different moments, without later feedback', () => {
  const demo = { start: ['c 91 63', 'm 1 1'] }
  assert.equal(Object.keys(jobs).length, 80)
  for (const [id, row] of Object.entries(jobs)) {
    if (id[0] === 'v') {
      assert.throws(() => plan(id, demo))
      continue
    }
    const { width, start, stages } = plan(id, demo)
    assert.equal(width, row.width)
    if (id[0] === 's') {
      assert.deepEqual(start, demo.start)
      assert.deepEqual(
        stages.map((s) => s.mode),
        ['use', 'use']
      )
      assert.equal(stages[0].question.includes('파일'), row.first === 'copy')
      assert.equal(stages[1].question.includes('파일'), row.first !== 'copy')
      assert.doesNotMatch(JSON.stringify(stages), /제비|왜가리|Salt Steps|Glass Yard/)
    } else {
      assert.deepEqual(start, [])
      assert.deepEqual(
        stages.map((s) => s.mode),
        ['look', 'use', 'use', 'receive', 'receive']
      )
    }
  }
})

test('same questions with only the pictures reversed, even when the second topic comes first', async () => {
  const data = {}
  for (const [key, job] of Object.entries(jobs))
    if (key.startsWith('v')) {
      data[key] = {}
      const list = panels(job)
      assert.equal(list[0].stage, job.first)
      assert.notEqual(list[1].stage, job.first)
      for (const { stage, questions } of list) {
        assert.equal(questions.length, 3)
        assert.ok(questions[0].includes(job.observe === 'L' ? '왼쪽, 오른쪽' : '오른쪽, 왼쪽'))
        assert.ok(questions[1].includes(job.options === 'LR' ? '왼쪽 / 오른쪽' : '오른쪽 / 왼쪽'))
        assert.ok(!questions[1].includes('이유'))
        assert.ok(!questions.some((q) => /[{}\n]|undefined/.test(q)))
        data[key][stage] = { sides: [...job.order], photo: job.order }
      }
    }
  reversals(data)
  data.v01.first = data.v02.first
  assert.throws(() => reversals(data))
  const root = await scratch('mock')
  try {
    await withBrowser('chromium', async (browser) => {
      const p = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
      const samples = {}
      for (const side of ['A', 'B'])
        for (const stage of ['first', 'commit']) {
          await p.setContent('<h1>' + side + ' ' + stage + '</h1>')
          samples[[side, jobs.v01.pair, 390, stage]] = await p.screenshot()
        }
      const r = []
      for (const id of ['v01', 'v02']) {
        const dir = join(root, id)
        await mkdir(dir)
        r.push(await spreadSheets(p, dir, jobs[id], samples))
        const rows = await readJSON(join(dir, 'show.json'))
        assert.equal(rows.length, 6)
        for (const [i, row] of rows.entries()) {
          const f = i < 3 ? 'frame-1.png' : 'frame-2.png'
          assert.deepEqual(row.files, { [f]: digest(await readFile(join(dir, f))) })
        }
      }
      for (const stage of ['first', 'commit'])
        assert.deepEqual(r[0][stage].sides, r[1][stage].sides.toReversed())
    })
  } finally {
    await rm(root, { recursive: true })
  }
})
