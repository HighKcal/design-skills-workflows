// W3 decisions. Names in the input refer to the actual version, only after reveal.
import assert from 'node:assert/strict'
export const groups=['theatre1','theatre2','fair1','fair2']
const options=['before','after','tie','weak','unknown']
const observed=v=>v===true||v===false||v===null

function majority(votes){
  assert.ok(votes.length===4 && [...votes].every(v=>options.includes(v)))
  return options.find(v=>votes.filter(w=>v===w).length>=3)||'split'
}

export function classify(pair){
  const {before,after,judges}=pair
  const checks=['working','graphic']
  for(const version of [before,after])for(const key of checks)assert.ok(observed(version[key]))
  assert.ok(Array.isArray(judges) && judges.length===4)
  for(const j of judges){
    for(const axis of ['clarity','craft','taste'])assert.ok(options.includes(j[axis]))
    for(const version of ['before','after']){
      assert.ok(Array.isArray(j[version]) && j[version].length===3 && [...j[version]].every(observed))
    }
  }
  assert.deepEqual(judges.map(j=>[j.width,j.first].join('-')).sort(),
    ['1440-after','1440-before','390-after','390-before'])
  const clarity=majority(judges.map(j=>j.clarity)),craft=majority(judges.map(j=>j.craft))
  const axes=[clarity,craft]
  const answers=Object.fromEntries(['before','after'].map(side=>[
    side,[0,1,2].map(i=>judges.filter(j=>j[side][i]===true).length)
  ]))
  const result={clarity,craft,answers}
  let status='neutral'
  if(axes.includes('before')||checks.some(k=>after[k]===false && before[k]===true))status='loss'
  else if(checks.some(k=>after[k]!==true||before[k]===null) ||
    axes.some(x=>['weak','unknown'].includes(x))||answers.after.some(n=>n<3))status='hold'
  else if(clarity==='after'||checks.some(k=>before[k]===false))status='gain'
  return {...result,status}
}

export function decide(pairs){
  assert.deepEqual(Object.keys(pairs).sort(),[...groups].sort())
  const results=Object.fromEntries(groups.map(id=>[id,classify(pairs[id])]))
  const all=Object.values(results)
  const supports=['theatre','fair'].every(t=>[1,2].some(n=>results[t+n].status==='gain'))
    && ['clarity','craft'].every(k=>all.some(r=>r[k]==='after'))
  const verdict=all.some(r=>r.status==='loss')?'keep':
    all.some(r=>r.status==='hold')||!supports?'hold':'adopt'
  return {results,verdict}
}
