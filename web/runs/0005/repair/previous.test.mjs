import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prior,attempts} from './verify-previous.mjs'

test('detect when the intended timer condition was missed',()=>{
  const old={site:'bx2',values:['여울','70'],guides:null}
  const next={site:'bx2',values:['물장구','90'],guides:null}
  const actions=['여울','물장구','90'].map((value,i)=>({
    value,name:i===2?'rod':'pattern',ms:i*500,checked:true,trusted:true
  }))
  const initial={start:4,saved:old}
  const r={site:'bx2',condition:'prior',method:'timer',initial,hide:{actions,at:1012,saved:old},
    trip:{before:initial,after:{saved:old}}}
  assert.deepEqual(prior(r),{gap:12,entry:old,after:old})
  assert.throws(()=>prior({...r,condition:'fresh'}))
  assert.throws(()=>prior({...r,condition:'ready'}))
  assert.deepEqual(prior({...r,method:'flush'}),{gap:12,entry:old,after:old})
  r.trip.after.saved=next
  assert.deepEqual(prior(r),{gap:12,entry:old,after:next})
  r.hide.saved=next
  assert.deepEqual(prior({...r,method:'flush'}),{gap:12,entry:next,after:next})
})

test('equal consecutive writes need not indicate a successful call',()=>{
  const changes=Array.from({length:121},(_,i)=>{
    const value=i%2?'F17':'F18'
    return {value,trusted:true,ms:i,saved:i<100?value:'F17'}
  })
  const error={name:'SecurityError',message:'replaceState failed'}
  const calls=changes.map(({value},i)=>({value,failure:i<100?null:error.name}))
  const saved={site:'ay1',values:['F17','right'],guides:false}
  const r={site:'ay1',condition:'counted',target:['F18','right'],raw:['F17','F18'],trip:{after:{saved}},
    events:{changes,at:131,saved},errors:Array(21).fill(error),driver:[error],calls}
  assert.deepEqual(attempts(r),{gap:11,saved:false,driver:1,page:21,failures:21,first:101,
    firstDifferent:101,different:11})
  assert.throws(()=>attempts({...r,condition:'passive'}))
  calls.pop()
  assert.throws(()=>attempts(r))
})
