import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {draw} from './make.mjs'

export function report(rows,table){
  const data=table.trim().split(/\r?\n/)
  assert.equal(data.length,rows.length)
  const first={},last={}
  for(const [i,r] of rows.entries()){
    const [id,key,note,words,art,opening,closing,...extra]=data[i].split('\t')
    assert.deepEqual([id,key,extra],[r.id,r.key,[]])
    assert.ok(opening?.trim()&&closing?.trim())
    assert.ok(['y','t','u','-'].includes(note))
    for(const code of [words,art])assert.match(code,/^[01?]$/)
    const start=opening.match(/^(발행|수정|재구성|보류)(?=$|[\s.,])/u)?.[1]??'보류'
    const vote=closing.match(/^(일치|불일치|모름)(?=$|[\s.,])/u)?.[1]??'모름'
    const state=r.from===r.to?'keep':r.thumbs===r.to?'move':'stale'
    const p=first[key.slice(0,3)]??={발행:0,수정:0,재구성:0,보류:0,paper:0,weakTitle:0}
    const q=last[r.size+state]??={일치:0,불일치:0,모름:0,verified:0}
    p[start]++
    if(note==='y'||note==='u')p.paper++
    if(note==='t'||note==='u')p.weakTitle++
    q[vote]++
    if(words===r.to&&art===r.thumbs&&vote===(r.thumbs===r.to?'일치':'불일치'))q.verified++
  }
  const gaps=['m0','m1','w0','w1'].map(([s,a])=>first[s+'p'+a].발행-first[s+'t'+a].발행)
  const direction=sign=>gaps.every(n=>n*sign>=0)&&gaps.filter(n=>n*sign>0).length>=3
  const sensitivity=direction(1)?'p':direction(-1)?'t':'inconclusive'
  const grounded=Object.entries(last).every(([k,r])=>r.verified>=(k.endsWith('keep')?6:3))
  return {first,last,gaps,sensitivity,grounded}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {first,last,...result}=report(await draw(),await readFile(new URL('observations.tsv',import.meta.url),'utf8'))
  console.table(first)
  console.table(last)
  console.log(result)
}
