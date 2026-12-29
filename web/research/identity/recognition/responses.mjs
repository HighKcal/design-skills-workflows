import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {choice,conditions,draw} from './lineup.mjs'

export function decode(row,raw) {
  const lines=raw.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  if (lines.length<3||!/^[KMNU]$/.test(lines[0]))
    throw Error(row.id+': inspect the unparsed record')
  const marks=lines.at(-1).split(/\s+/)
  assert.deepEqual(marks,[...row.marks,row.pin],row.id+' check exposure')
  return {...row,...choice(row,lines[0]),reason:lines.slice(1,-1).join('\n')}
}

function pair(a,b,swap) {
  if(a.position===null||b.position===null)
    return a.position===null&&b.position===null&&a.answer===b.answer?a.answer:'mixed'
  if(a.selected===b.selected)return 'same shop'
  if(swap==='order') {
    assert.equal(a.position,b.position)
    return 'same position'
  }
  assert.equal(a.answer,b.answer)
  return 'same mark'
}

export function compare(rows,answers) {
  assert.equal(answers.size,rows.length)
  const decoded=rows.map(row=>decode(row,answers.get(row.id)))
  return conditions.map(group=>{
    const cells=decoded.filter(r=>r.group===group).sort((a,b)=>a.line-b.line)
    assert.deepEqual(cells.map(r=>r.line),[1,2,3,4])
    const [a,b,c,d]=cells
    return {
      group,
      answers:cells.map(r=>r.answer).join(''),
      shops:cells.map(r=>r.selected).join(''),
      order:[pair(a,c,'order'),pair(b,d,'order')],
      mark:[pair(a,b,'mark'),pair(c,d,'mark')]
    }
  })
}

export function readTable(text) {
  const entries=text.trim().split(/\r?\n/).map(line=>{
    const [id,vote,order,reason,...extra]=line.split('\t')
    assert.ok(/^\d\d$/.test(id)&&reason?.trim()&&!extra.length,'Check input line '+id)
    return [id,vote+'\n'+reason+'\n'+order]
  })
  const answers=new Map(entries)
  assert.equal(entries.length,answers.size,'Duplicate respondent')
  return answers
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const data=readTable(await readFile(new URL('observations.tsv',import.meta.url),'utf8'))
  console.table(compare(await draw(),data).map(({order,mark,...r})=>({
    ...r,order:order.join(' / '),mark:mark.join(' / ')
  })))
}
