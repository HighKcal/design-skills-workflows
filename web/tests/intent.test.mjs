import test from 'node:test'
import assert from 'node:assert/strict'
import {draw} from '../research/continuity/intent/trial.mjs'
import {report} from '../research/continuity/intent/measure.mjs'
import {questions} from '../research/observe.mjs'

function rows(schedule,change=()=>{}){
  return schedule.map(({key,id})=>{
    const answer=key.startsWith('d')?'동일':key.endsWith('0')?'왼쪽':'오른쪽'
    const fields=[id,key,'ok','보인 위치와 형태',answer]
    change(fields,key)
    return fields.join('\t')
  }).join('\n')
}

test('observe before requesting a preference',async()=>{
  const schedule=await draw()
  assert.equal(schedule.length,28)
  for (const r of schedule){
    const [notice,choice]=questions(r.goal)
    assert.ok(notice.startsWith(r.goal))
    assert.doesNotMatch(notice,/동률|더 높/)
    assert.match(choice,/동률/)
    assert.equal(r.keys[0]===r.keys[1],r.key.startsWith('d'))
  }
  assert.equal(report(schedule,rows(schedule)).eligible,true)
})

test('neither fixed positions nor a perfect first impression can stand in for a later comparison',async()=>{
  const list=await draw()
  const result=change=>report(list,rows(list,change))
  for(const pos of ['왼쪽','오른쪽']){
    const data=result((row,k)=>{if(!k.startsWith('d'))row[4]=pos})
    assert.deepEqual([data.first,data.after,data.eligible],[0,0,false])
  }
  for(const code of ['short','wrong','unknown']){
    const data=result((row,k)=>{if('uv'.includes(k[0])&&k.endsWith('0'))row[2]=code})
    assert.deepEqual([data.first,data.after,data.eligible],[4,0,false])
  }
  assert.equal(result((row,k)=>{if(k==='dw1')row[4]='동률'}).eligible,false)
  assert.throws(()=>report(list,rows(list).replace('보인 위치와 형태','')))
})
