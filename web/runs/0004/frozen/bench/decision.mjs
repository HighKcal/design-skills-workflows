// Use role names here only after the independent records have been sealed.
import assert from 'node:assert/strict'

export const tasks = ['story', 'objects']
export const pairs = tasks.flatMap(task => [task + 1, task + 2])
export const versions = ['before', 'after']
const axes = ['clarity', 'craft']
const choices = [...versions, 'tie', 'weak', 'unknown']
const known = x => x === true || x === false || x === null
const exact = (o, names) => assert.deepEqual(Object.keys(o).sort(), [...names].sort())
const count = (array, value) => array.filter(x => x === value).length
function tuple(v, length, check) {
  assert.ok(Array.isArray(v) && v.length === length && [...v].every(check))
}
function tally(judges, key) {
  const votes = judges.map(j => j[key])
  const majority = choices.find(c => count(votes, c) >= 3) ?? 'split'
  const uncertain = count(votes, 'weak') + count(votes, 'unknown') >= 3
  const opposed = [390, 1440].filter(w =>
    judges.filter(j => j.width === w).every(j => j[key] === 'before'))
  return { majority, uncertain, opposed }
}

export function classify(id, record) {
  assert.ok(pairs.includes(id))
  exact(record, ['before', 'after', 'judges'])
  const { before, after, judges } = record
  const checks = ['content', 'photo', 'choice', 'access']
  if (id.startsWith('objects')) checks.push('file')
  for (const side of versions) {
    exact(record[side], checks)
    assert.ok(checks.every(k => known(record[side][k])))
  }
  tuple(judges, 4, j => j && typeof j === 'object')
  for (const j of judges) {
    exact(j, ['width', 'first', 'clarity', 'craft', 'taste', ...versions])
    assert.ok(versions.includes(j.first) && [390, 1440].includes(j.width))
    for (const k of [...axes, 'taste']) assert.ok(choices.includes(j[k]))
    for (const side of versions) tuple(j[side], 2, known)
  }
  assert.deepEqual(judges.map(j => [j.width, j.first].join('/')).sort(),
    ['1440/after', '1440/before', '390/after', '390/before'])
  const votes = Object.fromEntries([...axes, 'taste'].map(k => [k, tally(judges, k)]))
  const live = Object.fromEntries(versions.map(side => [side,
    [0, 1].map(i => count(judges.map(j => j[side][i]), true))]))
  const losses = checks.filter(k => before[k] === true && after[k] === false)
  const fixes = checks.filter(k => before[k] === false && after[k] === true)
  const unresolved = checks.filter(k => after[k] !== true || before[k] === null)
  const loss = losses.length || axes.some(k => votes[k].majority === 'before')
  const doubt = unresolved.length || live.after.some(n => n < 3)
    || axes.some(k => votes[k].uncertain || votes[k].opposed.length)
  const gain = fixes.length || votes.clarity.majority === 'after'
  const status = loss ? 'loss' : doubt ? 'hold' : gain ? 'gain' : 'neutral'
  return { votes, live, losses, fixes, unresolved, status }
}

export function decide(records) {
  exact(records, pairs)
  const results = Object.fromEntries(pairs.map(id => [id, classify(id, records[id])]))
  const all = Object.values(results)
  const supports = tasks.every(t => [1, 2].some(n => results[t + n].status === 'gain'))
    && axes.every(k => all.some(r => r.votes[k].majority === 'after'))
  const verdict = all.some(r => r.status === 'loss') ? 'keep'
    : !supports || all.some(r => r.status === 'hold') ? 'hold' : 'adopt'
  return { results, verdict }
}

// This measures initial observability only. No votes, technical gates or adoption.
export function grounding(r) {
  exact(r, ['action', 'cues', 'seen', 'visible', 'context'])
  assert.ok(['yes', 'no', 'open'].includes(r.action))
  for (const name of ['cues', 'seen', 'visible']) tuple(r[name], 2, known)
  const correct = r.action === 'yes'
  const supports = r.cues.map((c, i) => [c, r.seen[i], r.visible[i]])
  assert.ok(known(r.context))
  const missing = r.context === null || supports.some(s => s.includes(null))
  const complete = correct && r.context === true && supports.every(s => s.every(v => v === true))
  return { correct, grounded: missing ? null : complete }
}

export function firstRead(rows) {
  exact(rows, pairs)
  const result = {}
  const ids = new Set()
  for (const pair of pairs) {
    exact(rows[pair], versions)
    result[pair] = {}
    for (const side of versions) {
      const { F, M } = rows[pair][side]
      exact(rows[pair][side], ['F', 'M'])
      for (const both of [F, M]) {
        tuple(both, 2, r => r && typeof r.id === 'string' && r.id.trim() === r.id && r.id.length)
        for (const { id } of both) {
          assert.ok(!ids.has(id))
          ids.add(id)
        }
      }
      const actual = F.map(({ id, ...r }) => grounding(r))
      const masked = M.map(({ id, ...r }) => {
        exact(r, ['action', 'cues', 'available'])
        assert.ok(['yes', 'no', 'open'].includes(r.action))
        tuple(r.cues, 2, known)
        tuple(r.available, 3, known)
        return [r.action === 'yes', ...r.cues]
      })
      assert.deepEqual(M[0].available, M[1].available)
      const a = actual.map(r => r.grounded)
      result[pair][side] = {
        correct: count(actual.map(r => r.correct), true),
        grounded: count(a, true), missing: count(a, null),
        masked: [0, 1, 2].map(i => count(masked.map(row => row[i]), true)),
        available: M[0].available
      }
    }
  }
  return result
}

// Require four fully observed implementations and the same direction twice.
export function repeatedDifference(rows) {
  const scores = firstRead(rows)
  return Object.fromEntries(tasks.map(task => {
    const both = [scores[task + 1], scores[task + 2]]
    if (both.some(p => versions.some(s => p[s].missing))) return [task, 'unknown']
    const winner = versions.find((s, i) =>
      both.every(p => p[s].grounded === 2 && p[versions[1 - i]].grounded === 0))
    return [task, winner ?? 'mixed']
  }))
}
