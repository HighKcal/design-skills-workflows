import test from 'node:test'
import assert from 'node:assert/strict'
import { fair, durations } from '../frozen/bench/reference.mjs'
import { checkCopy } from './copy.mjs'

const title='Marbling in Motion'
const line=(state,i)=>{
  const {start,end,total}=state.rows[i]
  return [title,start+'–'+end,total+' clash minutes',state.names.join(', ')].join(' | ')
}

test('recovers each nonempty choice in any session order',()=>{
  let count=0
  for(const duration of durations)for(let mask=1;mask<16;mask++){
    const expected=fair(duration,mask)
    expected.rows.forEach((row,i)=>{
      const copy=line({...expected,names:expected.names.toReversed()},i).replace('Cut-paper','Cut‑paper')
      assert.equal(checkCopy(copy,expected,i).total,row.total)
      count++
    })
  }
  assert.equal(count,180)
})

test('a coincident total or an omitted zero session cannot mask a stale choice',()=>{
  const first=fair(25,3),second=fair(40,2)
  const stale=line(first,0)
  assert.equal(first.rows[0].total,second.rows[0].total)
  assert.throws(()=>checkCopy(stale,second,0))
  assert.throws(()=>checkCopy(stale.replace('10:55','11:10'),second,0))
  assert.throws(()=>checkCopy(stale.replace(', Stitch a Spine',''),first,0))
  assert.throws(()=>checkCopy(stale.replace('10:55','11:10'),first,0))
})

test('one line, title, both times, correct total and identified sessions',()=>{
  const state=fair(25,13)
  const input=line(state,1)
  const check=value=>checkCopy(value,state,1)
  check(input.replace('11:00–11:25','11.00 a.m.—11:25 AM'))
  for(const [from,to] of [
    [' | ','\n'],[' | ','\u2028'],[title,''],['11:00','11:00 pm'],['11:25','11:24'],
    ['5 clash','15 clash'],['5 clash','clash'],['Ink from Acorns',''],['Accordion Books','Stitch a Spine']
  ])assert.throws(()=>check(input.replace(from,to)))
})
