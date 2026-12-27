import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {decide,groups} from '../frozen/bench/decision.mjs'

const all=['A','B']
const other=['tie','weak','unknown']
const symbols={tie:'동률',weak:'둘 다 미흡',unknown:'판단 보류'}
const axes=['clarity','craft','taste']
const key=s=>s.map(x=>x===null?'?':x?'○':'×').join('')

export function translate(input,order){
  assert.deepEqual([...order].sort(),['after','before'])
  const labels=Object.fromEntries(all.map((k,i)=>[k,order[i]]))
  assert.deepEqual(Object.keys(input).sort(),groups.toSorted())
  const convert=x=>{
    assert.ok([...all,...other].includes(x))
    return labels[x]??x
  }
  const names=new Set()
  const pairs={}
  for(const id of groups){
    const pair=input[id]
    const sides=v=>Object.fromEntries(all.map(k=>[labels[k],v[k]]))
    const judges=pair.judges.map(j=>{
      assert.equal(typeof j.id,'string')
      assert.ok(!names.has(j.id)&&all.includes(j.first))
      assert.ok(j.id.startsWith(id[0]+id.at(-1)+'x'))
      names.add(j.id)
      return {id:j.id,width:j.width,first:convert(j.first),...sides(j),
        ...Object.fromEntries(axes.map(axis=>[axis,convert(j[axis])]))}
    })
    pairs[id]={...sides(pair),judges}
  }
  return pairs
}

export function table(input){
  return groups.flatMap(id=>input[id].judges.map(j=>
    '| '+[id,j.id,j.first,j.width,...axes.map(k=>symbols[j[k]]??j[k]),key(j.A),key(j.B)].join(' | ')+' |'))
}

export function evaluate(input,order){
  const actual=translate(input,order)
  const restricted=structuredClone(actual)
  const counts={}
  const sequence={}
  for(const [task,pair] of Object.entries(actual)){
    // Sensitivity only. All eight implementations completed the listed in-page actions.
    restricted[task].before.working=true
    restricted[task].after.working=true
    counts[task]={}
    for(const axis of axes){
      const results=pair.judges.map(j=>j[axis])
      counts[task][axis]=Object.fromEntries([...new Set(results)].map(v=>[v,results.filter(x=>x===v).length]))
      const total=sequence[axis]??={first:0,second:0,other:0}
      for(const j of pair.judges)total[other.includes(j[axis])?'other':j[axis]===j.first?'first':'second']++
    }
  }
  return {primary:decide(actual),inPageOnly:decide(restricted),counts,sequence}
}

if(process.argv[1]?.endsWith('/verdict.mjs')){
  const file=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
  const review=file('review.md')
  const state=JSON.parse(file('state.json'))
  assert.ok(['revealed','closed'].includes(state.stage))
  assert.equal(createHash('sha256').update(review).digest('hex'),state.review)
  const blocks=[...review.matchAll(/^\x60{3}json\n([\s\S]*?)\n\x60{3}$/gm)]
  assert.equal(blocks.length,1)
  const source=JSON.parse(blocks[0][1])
  const visible=review.split('\n').filter(line=>/^\| (theatre|fair)[12] \|/.test(line))
  assert.deepEqual(visible,table(source),'Check visible votes against input')
  const summary=evaluate(source,state.order)
  if(state.stage==='closed')assert.equal(summary.primary.verdict,state.decision)
  console.log(JSON.stringify(summary,null,2))
}
