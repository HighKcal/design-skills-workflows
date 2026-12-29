// Post hoc readings of four ambiguous phrases. Do not change the registered table.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {agenda} from './design.mjs'
import {compare,parse} from './score.mjs'

const original=new URL('observations.tsv',import.meta.url)
const ambiguous=['16','21','31']

export function recode(text,{right25=false,literal=[]}={}){
  assert.ok(literal.every(id=>ambiguous.includes(id)))
  const lines=text.trimEnd().split('\n')
  for(const id of literal){
    const row=lines[Number(id)].split('\t')
    assert.equal(row[0],id)
    assert.equal(row[2],'ok')
    row[2]='wrong'
    lines[Number(id)]=row.join('\t')
  }
  if(right25){
    const row=lines[25].split('\t')
    assert.equal(row[0],'25')
    const a=JSON.parse(row[5])
    assert.match(a[1],/^오른쪽은 /)
    a[1]='오른쪽 '+a[1]
    row[5]=JSON.stringify(a)
    lines[25]=row.join('\t')
  }
  return lines.join('\n')+'\n'
}

export function audit(schedule,text){
  const raw=parse(schedule,text)
  const lines=text.trimEnd().split('\n')
  const trials=[...Array(16)].map((_,bits)=>{
    const right25=Boolean(bits&8)
    const literal=ambiguous.filter((_,i)=>bits&(1<<i))
    const {ready,match,sites}=compare(parse(schedule,recode(text,{right25,literal})))
    return {right25,literal,match,ready,support:sites.map(s=>s.supported),
      right:sites.map(s=>s.right),verdict:sites.map(s=>s.conclusion)}
  })
  const sample=row=>JSON.parse(lines[Number(row.id)].split('\t')[5]).join(' ')
  const terms=['A31','A32','A33','Peacock','Stone','French curl']
  const mentions=Object.fromEntries(['p','r','c'].map(mode=>{
    const part=raw.filter(r=>r.mode===mode)
    return [mode,Object.fromEntries(terms.map(term=>[term,
      part.filter(r=>sample(r).includes(term)).map(r=>r.id)]))]
  }))
  const fixed=raw.filter(r=>r.mode==='p'&&r.sequence==='AB').map(a=>{
    const b=raw.find(r=>r.mode==='p'&&r.n===a.n&&r.sequence==='BA'
      &&r.write===a.write&&r.choices===a.choices)
    assert.deepEqual(a.questions,b.questions)
    return [a.n,a.id,b.id,a.label,b.label]
  })
  assert.equal(fixed.length,8)
  return {fixed,mentions,trials}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {fixed,mentions,trials}=audit(await agenda(),await readFile(original,'utf8'))
  console.log(fixed,mentions)
  for(const entry of trials)console.log(JSON.stringify(entry))
}
