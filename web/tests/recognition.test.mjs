import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {withBrowser} from '../research/browser.mjs'
import {choice,draw,lineup,corner} from '../research/identity/recognition/lineup.mjs'
import {compare,decode,readTable} from '../research/identity/recognition/responses.mjs'
import {collect} from '../research/identity/recognition/pages.mjs'
import {labelStrip,sheet,checkPixels} from '../research/identity/recognition/sheets.mjs'

// Each row is keyed by reading the board itself, not by inverting choice().
const expected=[
  ['P','Q','KMX',1,'K','M'],
  ['P','Q','MKX',1,'M','K'],
  ['Q','P','MKX',2,'K','M'],
  ['Q','P','KMX',2,'M','K']
]

test('recover origin, response mark and ordinal separately in every cell',async()=>{
  const rows=await draw()
  assert.equal(rows.length,32)
  for(const row of rows) {
    const [first,second,marks,rank,p,q]=expected[row.line-1]
    assert.equal(row.marks,marks)
    assert.equal(row.panels[0][0],first)
    assert.equal(row.panels[1][0],second)
    assert.deepEqual(choice(row,p),{answer:p,position:rank,selected:'P'})
    assert.deepEqual(choice(row,q),{answer:q,position:3-rank,selected:'Q'})
    for(const other of ['N','U'])
      assert.deepEqual(choice(row,other),{answer:other,position:null,selected:other})
  }
  const ids=rows.map(r=>r.key)
  assert.throws(()=>lineup([...ids.slice(1),ids[1]].join(' ')))
  assert.throws(()=>lineup(ids.slice(1).join(' ')))
})

test('one mark, one screen position and one shop lead to different conclusions',async()=>{
  const rows=await draw()
  const answers=choose=>new Map(rows.map(r=>[r.id,choose(r)+'\nreason\n'+[...r.marks,r.pin].join(' ')]))
  for(const [choose,shops,position,mark] of [
    [()=>'K','PQPQ','same shop','same mark'],
    [r=>r.marks[0],'PPQQ','same position','same shop'],
    [r=>expected[r.line-1][4],'PPPP','same shop','same shop'],
    [()=>'U','UUUU','U','U'],
    [()=>'N','NNNN','N','N']
  ]) for (const r of compare(rows,answers(choose))) {
    assert.equal(r.shops,shops)
    assert.deepEqual(r.order,[position,position])
    assert.deepEqual(r.mark,[mark,mark])
  }
  const records=answers(()=>'M')
  records.delete(rows[0].id)
  assert.throws(()=>compare(rows,records))
  assert.throws(()=>readTable('11\tN\tK M X\treason\n11\tU\tM K X\tother'))
  for(const vote of ['M','K U\nreason\nM K X','','no idea'])
    assert.throws(()=>decode(rows[0],vote))
  for(const row of rows) {
    const wrong=row.marks==='KMX'?'M K X':'K M X'
    assert.throws(()=>decode(row,'K\nreason\n'+wrong+' '+row.pin),/check exposure/)
    assert.throws(()=>decode(row,'K\nreason\n'+[...row.marks,'0000'].join(' ')),/check exposure/)
  }
})

test('one pixel can answer all twelve natural cases but follows the wrong surface after a swap',async()=>{
  const rows=await draw()
  await withBrowser('chromium',async b=>{
    const {images,notes}=await collect(b)
    for(const row of rows) {
      const byColor=choice(row,corner(row,notes)).selected
      const want=row.origin==='R'?'N':row.origin
      if(row.group.startsWith('real'))assert.equal(byColor,want)
      else if(row.group.startsWith('cross'))assert.equal(byColor,want==='P'?'Q':'P')
      else assert.equal(byColor,'U')
    }
    const page=await b.newPage({deviceScaleFactor:1})
    const row=rows.find(r=>r.key==='realP1')
    const clips=row.panels.map(id=>images[id])
    const [p,q,x]=clips
    const labels=await labelStrip(page,row.marks,row.pin)
    const frame=await sheet(page,row.marks,clips,row.pin)
    await checkPixels(page,frame,clips,labels)
    const swapped=await labelStrip(page,'MKX',row.pin)
    const other=await labelStrip(page,row.marks,rows.find(r=>r.key==='realQ1').pin)
    await assert.rejects(checkPixels(page,frame,clips,other),/labels/)
    await assert.rejects(checkPixels(page,frame,clips,swapped),/labels/)
    for(const wrong of [[q,p,x],[p,p,x],[p,q,images['Q-book']],[p,q,p]])
      await assert.rejects(checkPixels(page,frame,wrong,labels),/panel/)
  })
})

test('published observations preserve the exception and the ambiguous case',async()=>{
  const text=await readFile(new URL('../research/identity/recognition/observations.tsv',import.meta.url),'utf8')
  const rows=await draw(),answers=readTable(text)
  const groups=compare(rows,answers)
  const r=groups.find(x=>x.group==='realR')
  assert.deepEqual(r,{group:'realR',answers:'NMNN',shops:'NPNN',order:['N','mixed'],mark:['mixed','N']})
  const odd=decode(rows.find(x=>x.key==='realR2'),answers.get('23'))
  assert.deepEqual([odd.origin,odd.selected,odd.position],['R','P',1])
  const shared=rows.filter(x=>x.group==='shared')
  assert.equal(shared.length,4)
  for(const row of shared) {
    assert.equal(row.origin,null)
    assert.equal(decode(row,answers.get(row.id)).selected,'P')
  }
  for (const r of groups.filter(r=>!['realR','shared'].includes(r.group))) {
    assert.equal(r.shops,r.group.at(-1).repeat(4))
    assert.deepEqual([...r.order,...r.mark],Array(4).fill('same shop'))
  }
})
