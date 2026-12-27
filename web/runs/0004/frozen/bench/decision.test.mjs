import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pairs, versions, decide, grounding, firstRead, repeatedDifference } from './decision.mjs'

const matrix = (build) => Object.fromEntries(pairs.map(k => [k, build(k)]))
const roles = (build) => Object.fromEntries(versions.map(k => [k, build(k)]))
function trial() {
  return matrix(id => ({
    ...roles(() => ({ content: true, photo: true, choice: true, access: true,
      ...(id.startsWith('objects') ? { file: true } : {}) })),
    judges: [390, 1440].flatMap(width => versions.map(first => ({
      width, first,
      clarity: id.endsWith('1') ? 'after' : 'tie',
      craft: id === 'objects1' ? 'after' : 'tie',
      taste: 'before',
      before: [true, true], after: [true, true]
    })))
  }))
}
function verdict(edit) {
  const data = trial()
  edit(data)
  return decide(data).verdict
}

test('work and visual gains across tasks, personal taste plays no part', () => {
  assert.equal(decide(trial()).verdict, 'adopt')
  assert.equal(verdict(p => p.objects1.judges.forEach(j => { j.craft = 'tie' })), 'hold')
  assert.equal(verdict(p => p.objects1.judges.forEach(j => { j.clarity = 'tie' })), 'hold')
  assert.equal(verdict(p => {
    p.objects1.judges.forEach(j => { j.clarity = 'tie' })
    p.objects2.before.file = false
  }), 'adopt')
  assert.equal(verdict(p => {
    for (const row of Object.values(p)) {
      row.judges.forEach(j => { j.clarity = 'tie' })
      row.before.photo = false
    }
  }), 'hold')
})
test('one clear loss or path regression cannot be diluted', () => {
  for (const axis of ['clarity', 'craft']) {
    assert.equal(verdict(p => p.story2.judges.slice(0, 3).forEach(j => { j[axis] = 'before' })), 'keep')
  }
  assert.equal(verdict(p => {
    p.objects2.after.file = false
    p.objects2.before.choice = false
    p.story1.after.content = null
  }), 'keep')
})
test('persistent errors, incomplete observations and same-width dissent block adoption', () => {
  assert.equal(verdict(p => { p.objects1.before.file = p.objects1.after.file = false }), 'hold')
  assert.equal(verdict(p => { p.story1.before.content = null }), 'hold')
  assert.equal(verdict(p => { p.story2.after.access = null }), 'hold')
  for (const start of [0, 2]) {
    assert.equal(verdict(p => p.story1.judges.slice(start, start + 2)
      .forEach(j => { j.craft = 'before' })), 'hold')
  }
})
test('unknown and weak combine, a split across widths does not win', () => {
  assert.equal(verdict(p => {
    const j = p.story2.judges
    j[0].craft = j[2].craft = 'weak'
    j[3].craft = 'unknown'
  }), 'hold')
  assert.equal(verdict(p => {
    p.story1.judges[0].clarity = p.story1.judges[3].clarity = 'tie'
  }), 'hold')
  assert.equal(verdict(p => { p.story1.judges[0].clarity = 'unknown' }), 'adopt')
})
test('looking at an attractive page cannot stand in for live evidence', () => {
  assert.equal(verdict(p => {
    p.story2.judges[0].after[1] = false
    p.story2.judges[3].after[1] = null
  }), 'hold')
  assert.equal(verdict(p => { p.objects1.judges[0].after[0] = null }), 'adopt')
})
test('missing views, unbalanced orders and malformed verdicts are not evidence', () => {
  for (const edit of [
    p => { delete p.objects2 }, p => { p.story1.judges.pop() },
    p => { delete p.story1.judges[0] }, p => { p.objects2.judges[2].width = 390 },
    p => { p.objects2.judges[0].first = 'after' },
    p => { p.story2.judges[0].craft = '' }, p => { p.story1.before.access = 1 },
    p => { p.story2.after.file = true }, p => { delete p.objects2.after.file },
    p => { delete p.objects2.judges[3].after[1] }
  ]) assert.throws(() => verdict(edit))
})

const full = () => ({ action: 'yes', context: true, cues: [true, true], seen: [true, true], visible: [true, true] })
function exposures() {
  let n = 0
  return matrix(() => roles(() => ({
    F: [0, 1].map(() => ({ id: 'r' + ++n, ...full() })),
    M: [0, 1].map(() => ({ id: 'r' + ++n, action: 'open', cues: [false, false],
      available: [true, false, false] }))
  })))
}
test('guessing, quoted answers, missing or cut-off cues and open decisions', () => {
  assert.deepEqual(grounding(full()), { correct: true, grounded: true })
  for (const name of ['cues', 'seen', 'visible']) {
    assert.deepEqual(grounding({ ...full(), [name]: [false, true] }), { correct: true, grounded: false })
  }
  assert.deepEqual(grounding({ ...full(), context: false }), { correct: true, grounded: false })
  assert.equal(grounding({ ...full(), context: null }).grounded, null)
  assert.equal(grounding({ ...full(), action: 'open' }).grounded, false)
  assert.equal(grounding({ ...full(), visible: [null, true] }).grounded, null)
})
test('good captions cannot reduce first-read results, two exposures per condition', () => {
  const e = exposures()
  const x = e.story1.after
  x.F[0].seen[1] = false
  x.M.forEach(r => { r.action = 'yes'; r.cues = [true, true]; r.available = [true, true, true] })
  assert.deepEqual(firstRead(e).story1.after, {
    correct: 2, grounded: 1, missing: 0, masked: [2, 2, 2], available: [true, true, true]
  })
  x.F[0].visible[0] = null
  assert.equal(firstRead(e).story1.after.missing, 1)
})
test('duplicated reader, incompatible mask and missing exposure rejected', () => {
  for (const edit of [
    x => { x.story1.before.M[1].id = x.objects2.after.F[0].id },
    x => { x.story2.after.M[1].available[0] = false },
    x => { x.story1.after.F.pop() },
    x => { delete x.objects1.before.M[0].cues[0] }
  ]) {
    const data = exposures()
    edit(data)
    assert.throws(() => firstRead(data))
  }
})
test('repeatable difference needs all readings and the same direction', () => {
  const e = exposures()
  for (const id of pairs) {
    const side = id.startsWith('story') ? 'before' : 'after'
    e[id][side].F.forEach(r => { r.seen[1] = false })
  }
  assert.deepEqual(repeatedDifference(e), { story: 'after', objects: 'before' })
  e.story2.before.F[1].seen[1] = null
  e.objects2.after.F[0].seen[1] = true
  assert.deepEqual(repeatedDifference(e), { story: 'unknown', objects: 'mixed' })
})
