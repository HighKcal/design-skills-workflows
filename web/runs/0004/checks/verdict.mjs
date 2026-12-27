import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { pairs, versions, firstRead, repeatedDifference, decide } from '../frozen/bench/decision.mjs'
import { single, live } from './schedule.mjs'

const labels = ['A', 'B']
const axes = ['clarity', 'craft', 'taste']
const other = ['tie', 'weak', 'unknown']
const exact = (o, names) => assert.deepEqual(Object.keys(o).sort(), names.toSorted())
const flip = first => first === 'A' ? 'B' : 'A'
const code = list => list.map(item => item === null ? '?' : item ? '○' : '×').join('')
const line = values => '| ' + values.join(' | ') + ' |'
const keyed = (names, fn) => Object.fromEntries(names.map((name, i) => [name, fn(name, i)]))

function together(plan, reports, fn) {
  assert.equal(reports.length, plan.length)
  return plan.map((assignment, i) => {
    assert.equal(assignment.id, reports[i].id)
    return fn(assignment, reports[i])
  })
}

export function readout(input) {
  exact(input, ['single', 'live', 'technical'])
  exact(input.technical, pairs)
  const firstRows = together(single, input.single, ({ id, pair, side, view }, row) => {
    const facts = view === 'F' ? [code(row.seen), code(row.visible), code([row.context]), '—']
      : ['—', '—', '—', code(row.available)]
    return line([id, pair, side, view, row.action, code(row.cues), ...facts])
  })
  const votes = together(live, input.live, ({ id, pair, first, width }, row) => {
    exact(row, ['id', 'first', 'second', ...axes])
    const result = k => row[k] === 'first' ? first : row[k] === 'second' ? flip(first) : row[k]
    return line([id, pair, first, width, ...axes.map(result), ...labels.map(k => code(k === first ? row.first : row.second))])
  })
  const technical = pairs.flatMap(pair => {
    const value = input.technical[pair]
    exact(value, labels)
    const fields = ['content', 'photo', 'choice', 'access']
    if (pair.startsWith('objects')) fields.push('file')
    return labels.map(k => {
      exact(value[k], fields)
      return line([pair, k, ...fields.map(col => code([value[k][col]])), ...(fields.length === 4 ? ['—'] : [])])
    })
  })
  return { firstRows, votes, technical }
}

export function evaluate(input, order) {
  assert.deepEqual(order.toSorted(), versions.toSorted())
  const display = readout(input)
  const translate = keyed(labels, (name, i) => order[i])
  const sides = fn => keyed(order, (s, i) => fn(labels[i]))
  const scores = keyed(pairs, pair => ({ ...sides(k => input.technical[pair][k]), judges: [] }))
  const observations = keyed(pairs, () => sides(() => ({ F: [], M: [] })))
  const sequence = keyed(axes, () => ({ first: 0, second: 0, other: 0 }))
  together(single, input.single, ({ pair, side, view }, row) => observations[pair][translate[side]][view].push(row))
  together(live, input.live, ({ pair, first, width }, row) => {
    const conditions = { first: translate[first], second: translate[flip(first)] }
    const votes = keyed(axes, key => {
      const choice = row[key]
      assert.ok([...other, 'first', 'second'].includes(choice))
      sequence[key][other.includes(choice) ? 'other' : choice]++
      return conditions[choice] ?? choice
    })
    scores[pair].judges.push({ first: conditions.first, width, ...votes,
      ...sides(k => k === first ? row.first : row.second) })
  })
  const counts = keyed(pairs, pair => keyed(axes, axis =>
    keyed([...versions, ...other], v => scores[pair].judges.filter(j => j[axis] === v).length)))
  return {
    display, primary: decide(scores), counts, sequence, initial: firstRead(observations),
    repeated: repeatedDifference(observations)
  }
}

export function signedReview(review, state) {
  assert.ok(['revealed', 'closed'].includes(state.stage))
  assert.equal(createHash('sha256').update(review).digest('hex'), state.review)
  const blocks = [...review.matchAll(/^\x60{3}json\n([\s\S]*?)\n\x60{3}$/gm)]
  assert.equal(blocks.length, 1)
  const { display, ...result } = evaluate(JSON.parse(blocks[0][1]), state.order)
  const lines = review.split('\n')
  assert.deepEqual(lines.filter(s => /^\| r\d\d \|/.test(s)), display.firstRows)
  assert.deepEqual(lines.filter(s => /^\| v\d\d \|/.test(s)), display.votes)
  assert.deepEqual(lines.filter(s => /^\| (?:story|objects)[12] \|/.test(s)), display.technical)
  if (state.stage === 'closed') assert.equal(result.primary.verdict, state.decision)
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
  const review = read('review.md')
  const result = signedReview(review, JSON.parse(read('state.json')))
  console.log(JSON.stringify(result, null, 2))
}
