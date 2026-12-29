import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {draw} from './trial.mjs'
import {parse,compare} from '../pairs/measure.mjs'

export function report(schedule,table){
  const lines=table.trim().split(/\r?\n/)
  assert.equal(lines.length,schedule.length)
  const rows=lines.map((line,i)=>{
    const [id,key,code,seen,choice,...extra]=line.split('\t')
    const row=schedule[i]
    assert.deepEqual([id,key,extra],[row.id,row.key,[]])
    assert.ok(seen?.trim()&&choice?.trim())
    const [topic,size,flip]=key
    const r={id,key:topic+size+'h'+flip,topic,labels:row.keys,presentation:'h'}
    return parse(r,choice,code)
  })
  const compared=rows.filter(r=>r.topic!=='d'&&r.key.endsWith('0')).map(a=>{
    const b=rows.find(r=>r.key===a.key.slice(0,3)+'1')
    return [a.key.slice(0,2),compare(a,b)]
  })
  const identical=rows.filter(r=>r.topic==='d'&&r.same).length
  const count=group=>compared.filter(([id,result])=>group.includes(id[0])&&result==='implementation').length
  const controls=count('rs'),first=count('xy'),after=count('uv')
  const eligible=identical===4&&controls>=3&&first>=2&&after>=2
  return {pairs:Object.fromEntries(compared),identical,controls,first,after,eligible}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(report(await draw(),await readFile(new URL('observations.tsv',import.meta.url),'utf8')))
