// Predeclared W2 decision. Fill out the evidence only after the independent reviews are locked.
import assert from 'node:assert/strict'

const tasks=['journal','stock']
const allowed=['before','after','tie','weak','unknown']
function readVotes(triple) {
  assert.ok(Array.isArray(triple) && triple.length===3 && [...triple].every(v=>allowed.includes(v)))
  return allowed.find(label=>triple.filter(v=>v===label).length>=2) || 'split'
}

export function classify({before,after,ease,fit}) {
  for(const side of [before,after]) {
    for(const key of ['required','continuity']) {
      assert.ok([true,false,null].includes(side[key]),'Record a pass, a failure or an unknown')
    }
  }
  const primary=readVotes(ease), integration=readVotes(fit)
  const outcomes=[primary,integration]
  if(outcomes.includes('before') || (before.required && after.required===false) ||
    (before.continuity && after.continuity===false)) return 'loss'
  if(!after.required || !after.continuity || before.required===null || before.continuity===null ||
    outcomes.includes('weak') || outcomes.includes('unknown')) return 'hold'
  if(!before.required || !before.continuity || primary==='after') return 'gain'
  return 'neutral'
}

export function decide(pairs) {
  const names=tasks.flatMap(task=>[task+'1',task+'2'])
  assert.deepEqual(Object.keys(pairs).sort(),names)
  const results=Object.fromEntries(names.map(name=>[name,classify(pairs[name])]))
  const all=Object.values(results)
  const byTask=tasks.map(task=>[results[task+'1'],results[task+'2']])
  // Avoid adopting on technical signals alone. At least one primary visual/usage vote must concur.
  const supported=Object.values(pairs).some(row=>readVotes(row.ease)==='after')
  const verdict=all.includes('loss')?'keep':
    all.includes('hold') || !supported || byTask.some(pair=>!pair.includes('gain'))?'hold':'adopt'
  return {results,verdict}
}
