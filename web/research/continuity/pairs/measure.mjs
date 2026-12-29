import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
import {draw} from './make.mjs'

const positions={h:['왼쪽','오른쪽'],t:['먼저','나중']}
export function parse(row,text,evidence){
  const first=text.trim().match(/^(왼쪽|오른쪽|먼저|나중|동률|동일|둘다미흡|보류)(?:[\s.,·—-]|$)/u)?.[1]??'보류'
  const index=positions[row.presentation].indexOf(first)
  const pos=index<0?null:index
  assert.ok(['ok','short','wrong','unknown'].includes(evidence))
  const ready=evidence==='ok'
  const winner=ready&&pos!==null?row.labels[pos]:null
  return {...row,first,pos,evidence,winner,same:ready&&first==='동일'}
}

export function compare(a,b) {
  assert.equal(a.key.slice(0,3),b.key.slice(0,3))
  assert.notEqual(a.key[3],b.key[3])
  if(a.topic==='i')return a.same&&b.same?'identical':'other'
  if(a.winner===null||b.winner===null){
    if(a.first==='동률'&&b.first==='동률'&&[a,b].every(r=>r.evidence==='ok'))return 'tie'
    return 'other'
  }
  if(a.winner===b.winner)return 'implementation'
  assert.equal(a.pos,b.pos)
  return a.pos===0?'slot1':'slot2'
}

export function summarize(draw,table){
  const rows=table.trim().split(/\r?\n/)
  assert.equal(rows.length,draw.length)
  const data=rows.map((line,i)=>{
    const [id,key,evidence,text,...rest]=line.split('\t')
    assert.deepEqual([id,key,rest],[draw[i].id,draw[i].key,[]])
    assert.ok(text.trim())
    return parse(draw[i],text,evidence)
  })
  return ['h','t'].map(presentation=>{
    const current=data.filter(r=>r.presentation===presentation)
    const pairs=current.filter(r=>r.key.endsWith('0')).map(a=>{
      const b=current.find(r=>r.key===a.key.slice(0,3)+'1')
      return [a.key.slice(0,2),compare(a,b)]
    })
    const cells=Object.fromEntries(pairs)
    const count=groups=>pairs.filter(([id,how])=>groups.includes(id[0])&&how==='implementation').length
    const identical=current.filter(r=>r.topic==='i'&&r.same).length
    const controls=count('rs'),live=count('xy')
    const eligible=identical===4&&controls>=3&&live>=2
    return {presentation,cells,identical,controls,live,eligible}
  })
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const table=await readFile(new URL('observations.tsv',import.meta.url),'utf8')
  console.log(summarize(await draw(),table))
}
