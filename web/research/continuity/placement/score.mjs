// Manual facts and reasons are preserved alongside the machine-readable decisions.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {agenda,versions} from './design.mjs'

export const header='id\tkey\tgrade\torder\tevidence\tanswers'
const pick=/^(왼쪽|오른쪽|동률|동일|둘다미흡|보류)(?:$|[\s.,·—-])/
export function visible({site,shot}){
  // Time, drawer and pull quantity, tutor, allocation at that bench.
  if(shot==='w0')return 'RRRN'
  if(shot==='m')return {'1A':'RRRR','1B':'RROO','2A':'RRRO','2B':'RROO'}[site]
  if(site==='2A'&&shot.startsWith('e'))return 'ORRR'
  return 'RRRR'
}

export function judge(row,grade,order,answers){
  assert.ok(Array.isArray(answers)&&answers.length===2&&answers.every(t=>t===null||typeof t==='string'&&t.trim()))
  if(row.mode==='one'){
    assert.equal(order,'-')
    assert.match(grade,/^[RNOFX?]{4}[+-?]$/)
    const expected=visible(row)
    for(let i=0;i<4;i++)assert.ok(grade[i]===expected[i]||'FX?'.includes(grade[i]))
    if(!answers[0])assert.equal(grade.slice(0,4),'????')
    if(!answers[1])assert.equal(grade[4],'?')
    return {...row,expected,grade,correct:grade.slice(0,4)===expected}
  }
  assert.ok(['ok','short','wrong','unknown'].includes(grade))
  assert.match(order,/^[LR?]$/)
  if(answers.includes(null))assert.equal(grade,'unknown')
  const label=pick.exec((answers[1]??'').trim())?.[1]??'보류'
  const place=['왼쪽','오른쪽'].indexOf(label)
  const aligned=order==='LR'[row.write]
  const valid=grade==='ok'&&aligned
  const choice=place>=0?row.sequence[place]:null
  return {...row,grade,label,place,aligned,valid,choice,support:valid?choice:null}
}

export function parse(schedule,text){
  const [head,...lines]=text.trimEnd().split('\n')
  assert.equal(head,header)
  assert.equal(lines.length,schedule.length)
  return lines.map((line,i)=>{
    const [id,key,grade,order,why,answers,...more]=line.split('\t')
    const row=schedule[i]
    assert.deepEqual([id,key,more],[row.id,row.key,[]])
    assert.ok(why.trim())
    return judge(row,grade,order,JSON.parse(answers))
  })
}

const count=(rows,check)=>rows.filter(check).length

export function reading(rows){
  const trials=rows.filter(r=>r.mode==='one')
  assert.equal(trials.length,32)
  const outcome=key=>trials.find(r=>r.key===key).correct
  const pairs=versions.flatMap(v=>['1','2'].map(i=>
    Number(outcome(v+'w'+i))+''+Number(outcome(v+'d'+i))))
  const linked=kind=>count(versions,v=>outcome(v+kind+'1')&&outcome(v+kind+'2'))
  const hits=shot=>count(trials,r=>r.shot===shot&&r.correct)
  return {correct:count(trials,r=>r.correct),facts:count(trials,r=>r.grade[4]==='+'),
    original:linked('w'),small:linked('d'),absent:hits('w0'),narrow:hits('m'),
    explanation:hits('e1')+hits('e2'),
    sameSource:Object.fromEntries(['11','10','01','00'].map(k=>[k,pairs.filter(p=>p===k).length])),
    wrong:trials.filter(r=>!r.correct).map(r=>r.key)}
}

export function axes(main) {
  assert.equal(main.length,8)
  const counts={}
  for(const [axis,mask] of [['picture','100'],['writing','010'],['options','001'],['wordingFixed','111']]){
    const out={A:0,B:0,flip:0,neutral:0,missing:0}
    const edges=[]
    for(const a of main){
      const newBits=[...a.key.slice(2)].map((bit,i)=>String(Number(bit)^Number(mask[i]))).join('')
      const b=main.find(r=>r.key===a.key.slice(0,2)+newBits)
      assert.ok(b)
      if(a.key>b.key)continue
      edges.push([a.id,b.id])
      if(!a.valid||!b.valid)out.missing++
      else if(!a.choice||!b.choice)out.neutral++
      else if(a.choice===b.choice)out[a.choice]++
      else out.flip++
    }
    assert.equal(edges.length,4)
    counts[axis]=out
  }
  return counts
}

export function compare(rows) {
  const pair=rows.filter(r=>r.mode!=='one')
  assert.equal(pair.length,24)
  const same=count(pair,r=>r.mode==='c'&&r.valid&&r.label==='동일')
  const match=count(pair,r=>{
    if(r.mode!=='r')return false
    const a=pair.find(other=>other.key==='p'+r.key.slice(1))
    return r.valid&&a.valid&&a.label===r.label&&a.label!=='보류'
  })
  const order=count(pair,r=>r.aligned)
  const ready=same===4&&match===4&&order===24&&pair.every(r=>r.grade!=='unknown')
  const sites=['1','2'].map(n=>{
    const main=pair.filter(r=>r.mode==='p'&&r.n===n)
    const checks=axes(main)
    const supported=['A','B'].map(v=>count(main,r=>r.support===v))
    const candidate=['A','B'].find((v,i)=>supported[i]>=7&&Object.values(checks).every(c=>c[v]>=3))
    return {n,supported,conclusion:ready?candidate??null:null,checks,
      right:count(main,r=>r.place===1),secondRequested:count(main,r=>r.place===1-r.write),
      secondWord:count(main,r=>r.place===1-r.choices),nonDirectional:count(main,r=>r.place<0),
      defects:main.filter(r=>!r.valid).map(r=>r.id)}
  })
  return {same,match,order,ready,sites}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=parse(await agenda(),await readFile(new URL('observations.tsv',import.meta.url),'utf8'))
  console.log(JSON.stringify({reading:reading(rows),comparison:compare(rows)},null,2))
}
