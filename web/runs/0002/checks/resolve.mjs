// Translate the pre-reveal table only after the review file is sealed.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decide } from '../frozen/bench/decision.mjs'

export function readBallots(review,order) {
  assert.deepEqual([...order].sort(),['after','before'])
  const labels=new Map([['A',order[0]],['B',order[1]],['동률','tie'],['둘 다 미흡','weak'],['판단 보류','unknown']])
  const table=review.split('## 시각 검토 원문')[0].split('\n')
  const votes={}
  for(const pair of ['journal1','journal2','stock1','stock2']){
    const rows=table.filter(line=>line.startsWith('| '+pair+' |')).map(line=>line.split('|').slice(1,-1).map(s=>s.trim()))
    const short=pair[0]+pair.at(-1)+'v'
    assert.deepEqual(rows.map(row=>row[1]).sort(),[short+'1',short+'2',short+'3'],pair+' reviewers')
    for(const row of rows){
      assert.equal(row.length,5)
      assert.ok(row.slice(2).every(x=>labels.has(x)),'Unknown vote')
    }
    const axis=i=>rows.map(row=>labels.get(row[i]))
    votes[pair]={ease:axis(2),fit:axis(3),preference:axis(4)}
  }
  return votes
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
  const state=JSON.parse(read('state.json'))
  assert.ok(['revealed','closed'].includes(state.stage),'Review still in progress')
  const review=read('review.md')
  assert.equal(createHash('sha256').update(review).digest('hex'),state.review)
  const votes=readBallots(review,state.order)
  const observations=JSON.parse(read('checks/technical.json'))
  assert.deepEqual(Object.keys(observations).sort(),Object.keys(votes).sort())
  const pairs={}
  for(const [pair,row] of Object.entries(votes)){
    const {before,after}=observations[pair]
    pairs[pair]={before,after,ease:row.ease,fit:row.fit}
    console.log(pair,JSON.stringify({...row,before,after}))
  }
  const result=decide(pairs)
  console.log(JSON.stringify(result))
  if(state.stage==='closed')assert.equal(result.verdict,state.decision)
}
