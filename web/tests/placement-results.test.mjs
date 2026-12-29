import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {agenda} from '../research/continuity/placement/design.mjs'
import {compare,parse,reading} from '../research/continuity/placement/score.mjs'
import {audit,recode} from '../research/continuity/placement/sensitivity.mjs'

const raw=await readFile(new URL('../research/continuity/placement/observations.tsv',import.meta.url),'utf8')
const plan=await agenda()
const rows=parse(plan,raw)
const check=audit(plan,raw)

test('a lookup and an open comparison concern different drawers',()=>{
  const {correct,original,small,absent,narrow,explanation}=reading(rows)
  assert.deepEqual([correct,original,small,absent,narrow,explanation],[32,4,4,4,4,8])
  assert.equal(check.mentions.p.A31.length,14)
  assert.equal(check.mentions.p.A33.length,0)
  assert.equal(check.mentions.p['French curl'].length,0)
})

test('each swap with unchanged wording is counted once',()=>{
  assert.equal(new Set(check.fixed.flatMap(row=>row.slice(1,3))).size,16)
  for(const [n,a,b,first,second] of check.fixed){
    assert.equal(first,'오른쪽')
    assert.equal(second,n==='2'?'왼쪽':b==='25'?'보류':'오른쪽')
    assert.equal(rows[Number(a)-1].sequence,'AB')
    assert.equal(rows[Number(b)-1].sequence,'BA')
  }
})

test('the suffix changes the side count, a literal column reading can change repeat validity',()=>{
  assert.equal(check.trials.length,16)
  for(const t of check.trials){
    const disputed=t.literal.filter(id=>id!=='21').length
    assert.deepEqual(t.right,[t.right25?8:7,4])
    assert.deepEqual(t.support,[[t.right25?4:3,4],[0,8-t.literal.length]])
    assert.equal(t.match,4-disputed)
    assert.deepEqual(t.verdict,[null,disputed?null:'B'])
  }
  assert.throws(()=>recode(raw,{literal:['25']}))
  assert.equal(recode(raw),raw)
  const {same,order,match,ready}=compare(rows)
  assert.deepEqual([same,order,match,ready],[4,24,4,true])
})
