import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {theatre,distances,fair,starts,durations,time,sessions} from './reference.mjs'

const read=(task,key)=>{
  const body=readFileSync(new URL('../brief/'+task+'/data.js',import.meta.url),'utf8').trim()
  assert.ok(body.startsWith('window.'+key+' = {') && body.endsWith('};'))
  return JSON.parse(body.slice(body.indexOf('{'),-1))
}

test('projection matches the four scenes and both joint leads',()=>{
  const data=read('theatre','ARTICLE_DATA')
  assert.equal(data.openingDistanceCm,100)
  assert.deepEqual(data.puppets.map(p=>[p.name,p.heightCm,p.distanceFromScreenCm]),
    [['토끼',16,0],['고양이',12,20],['병아리',6,40]])
  assert.deepEqual(data.rehearsal.map(s=>s.lampToScreenCm),distances)
  for(const {lampToScreenCm,shadowHeightCm} of data.rehearsal){
    const expected=theatre(lampToScreenCm)
    assert.deepEqual(expected.rows.map(r=>r.height),data.puppets.map(p=>shadowHeightCm[p.id]))
  }
  assert.deepEqual(theatre(80).leads,['토끼','고양이'])
  assert.deepEqual(theatre(60).leads,['고양이','병아리'])
  assert.deepEqual(theatre(60).rows.map(r=>r.delta),[0,3,8])
  assert.deepEqual(theatre(50).rows.map(r=>r.delta),[0,5,20])
  assert.throws(()=>theatre(70))
})

test('each scheduling row agrees with half-open intervals including endpoints and double counts',()=>{
  const data=read('fair','SERVICE_DATA')
  assert.deepEqual(data.startTimes,starts.map(time))
  assert.deepEqual(data.durationsMinutes,durations)
  assert.deepEqual(data.sessions,sessions.map(([name,a,b])=>({name,start:time(a),end:time(b)})))
  let rows=0,parts=0
  for(const d of durations)for(let mask=0;mask<16;mask++){
    const state=fair(d,mask)
    for(const [i,row] of state.rows.entries()){
      const start=starts[i]
      assert.equal(row.start,time(start))
      assert.equal(row.end,time(start+d))
      let total=0
      for(const [j,[name,a,b]] of sessions.entries()){
        if(!(mask&(1<<j))){assert.ok(!(name in row.parts));continue}
        const n=Math.max(0,Math.min(b,start+d)-Math.max(a,start))
        assert.equal(row.parts[name],n)
        total+=n
        parts++
      }
      assert.equal(row.total,total)
      assert.equal(state.best.includes(row.start),Boolean(mask)&&!state.rows.some(r=>r.total<total))
      rows++
    }
  }
  assert.equal(rows,192)
  assert.equal(parts,384)
  assert.deepEqual(fair(30,15).best,['10:30','12:00'])
  assert.equal(fair(40,15).rows[1].total,45)
  assert.equal(fair(25,15).rows[0].parts['Stitch a Spine'],0)
  assert.deepEqual(fair(25,13).best,['11:00'])
  assert.throws(()=>fair(30,16))
})

test('equal totals and winners can describe different running sheets',()=>{
  const a=fair(25,3), b=fair(40,2)
  const totals=s=>s.rows.map(r=>r.total)
  assert.deepEqual(totals(a),[15,25,0,0])
  assert.deepEqual(totals(a),totals(b))
  assert.deepEqual(a.best,b.best)
  assert.notDeepEqual(a.rows[0].parts,b.rows[0].parts)
  assert.notEqual(a.rows[0].end,b.rows[0].end)
  assert.notDeepEqual(a.names,b.names)
})
