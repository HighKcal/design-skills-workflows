import test from 'node:test'
import assert from 'node:assert/strict'
import { readBallots } from './resolve.mjs'

const fixture=['j1','j2','s1','s2'].flatMap(key=>[1,2,3].map(n=>
  '| '+(key[0]==='j'?'journal':'stock')+key[1]+' | '+key+'v'+n+' | A | 동률 | B |')).join('\n')
const order=['before','after']

test('reverse letters consistently and leave non-directional votes alone',()=>{
  for(const arrangement of [order,[...order].reverse()]){
    const votes=readBallots(fixture+'\n## 시각 검토 원문\n'+fixture,arrangement)
    assert.equal(Object.keys(votes).length,4)
    for(const row of Object.values(votes)){
      assert.deepEqual(row.ease,Array(3).fill(arrangement[0]))
      assert.deepEqual(row.fit,Array(3).fill('tie'))
      assert.deepEqual(row.preference,Array(3).fill(arrangement[1]))
    }
  }
})
test('no silent vote coercion or duplicate reviewers',()=>{
  assert.throws(()=>readBallots(fixture.replace('s1v1','s1v2'),order))
  assert.throws(()=>readBallots(fixture.replace('동률','차이 없음'),order))
  assert.throws(()=>readBallots(fixture,['before','before']))
  assert.throws(()=>readBallots(fixture.split('\n').slice(1).join('\n'),order))
  const r=readBallots(fixture.replace('A | 동률','둘 다 미흡 | 판단 보류'),order)
  assert.equal(r.journal1.ease[0],'weak')
  assert.equal(r.journal1.fit[0],'unknown')
})
