import assert from 'node:assert/strict'
import {test} from 'node:test'
import {groups,decide,classify} from './decision.mjs'

const pair=(clarity='tie',craft='tie')=>({
  before:{working:true,graphic:true},after:{working:true,graphic:true},
  judges:[390,1440].flatMap(width=>['before','after'].map(first=>({
    width,first,clarity,craft,taste:'before',before:[true,true,true],after:[true,true,true]
  })))
})
const fresh=()=>Object.fromEntries(groups.map(id=>[id,id.endsWith('1')?pair('after','after'):pair()]))
const verdict=(p,v)=>assert.equal(decide(p).verdict,v)

test('can adopt without winning taste or every repetition',()=>{
  const p=fresh()
  p.theatre1.judges[1].craft='before'
  p.theatre1.judges[3].clarity='before'
  p.theatre1.judges[3].after=[null,false,null]
  verdict(p,'adopt')
})
test('one visible loss or a new technical failure cannot be cancelled',()=>{
  for(const axis of ['craft','clarity','working','graphic']){
    const p=fresh()
    if(axis in p.fair2.after)p.fair2.after[axis]=false
    else for(const j of p.fair2.judges.slice(1))j[axis]='before'
    verdict(p,'keep')
  }
})
test('visual polish alone is insufficient',()=>{
  const p=fresh()
  p.fair1=pair('tie','after')
  verdict(p,'hold')
  p.fair1.before.graphic=false
  verdict(p,'adopt')
})
test('needs clarity and craft, each with visible support somewhere',()=>{
  for(const axis of ['clarity','craft']){
    const p=fresh()
    for(const row of Object.values(p)){
      row.before.working=false
      for(const j of row.judges)j[axis]='tie'
    }
    verdict(p,'hold')
  }
})
test('a 2–2 split cannot establish a win',()=>{
  const p=fresh()
  for(const j of p.fair1.judges.slice(2))j.clarity='before'
  assert.equal(classify(p.fair1).clarity,'split')
  verdict(p,'hold')
})
test('shared or unconfirmed defects and repeated difficulty finding evidence stop adoption',()=>{
  for(const v of [null,false]){
    const p=fresh()
    p.theatre2.before.working=p.theatre2.after.working=v
    verdict(p,'hold')
    const q=fresh()
    for(const j of q.fair2.judges.slice(2))j.after[2]=v
    verdict(q,'hold')
  }
  for(const v of ['weak','unknown']){
    const p=fresh()
    for(const j of p.theatre2.judges.slice(0,3))j.craft=v
    verdict(p,'hold')
  }
})
test('missing or duplicate conditions, skipped answers, invalid labels and versions fail validation',()=>{
  for(const corrupt of [
    p=>delete p.theatre2,
    p=>p.fair1.judges.pop(),
    p=>p.fair2.judges[1].first='before',
    p=>p.theatre1.judges[1].after.pop(),
    p=>p.fair1.judges[0].taste='yes',
    p=>delete p.fair1.before.working,
    p=>p.theatre2.judges[0].before=[true,true,undefined]
  ]){
    const p=fresh()
    corrupt(p)
    assert.throws(()=>decide(p))
  }
})
