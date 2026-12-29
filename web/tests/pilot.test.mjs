import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import test from 'node:test'
import {report} from '../research/continuity/pilot/read.mjs'
import {assign,draw} from '../research/continuity/pilot/make.mjs'

test('first impression and last slip have separate factors',async()=>{
  const rows=await draw()
  assert.equal(rows.length,32)
  for (const size of 'mw')for(const order of '01'){
    const set=rows.filter(r=>r.size===size&&r.from===order)
    for(const style of 'pt'){
      const same=set.filter(r=>r.style===style&&r.from===r.to)
      assert.equal(same.length,2)
      assert.deepEqual(same.map(r=>r.thumbs),[order,order])
      const changed=set.filter(r=>r.style===style&&r.from!==r.to)
      assert.deepEqual(changed.map(r=>r.thumbs).sort(),['0','1'])
    }
  }
  assert.equal(rows.filter(r=>r.thumbs===r.to).length,24)
  assert.equal(rows.filter(r=>r.thumbs===r.from).length,24)
  assert.equal(rows.filter(r=>r.from!==r.to&&r.thumbs!==r.to).length,8)
})
test('duplicate or incomplete draws fail before packing',async()=>{
  const order=await readFile(new URL('../research/continuity/pilot/order.txt',import.meta.url),'utf8')
  const list=order.trim().split(/\s+/)
  for(const wrong of [list.slice(1),[...list.slice(1),list.at(-1)]])
    assert.throws(()=>assign(wrong.join(' ')))
})

const evidence=()=>readFile(new URL('../research/continuity/pilot/observations.tsv',import.meta.url),'utf8')

function alter(table,change){
  return table.trim().split('\n').map(line=>{
    const cells=line.split('\t')
    change(cells,cells[1])
    return cells.join('\t')
  }).join('\n')
}

test('do not count a label or a copied initial image as evidence for both rows',async()=>{
  const rows=await draw(),data=await evidence()
  const got=report(rows,data)
  assert.equal(got.grounded,true)
  for(const column of [2,3]){
    const same=alter(data,(cells,key)=>{cells[4]=key[column]})
    assert.equal(report(rows,same).grounded,false)
  }
  const repeat=alter(data,cells=>{cells[6]='일치'})
  assert.equal(report(rows,repeat).grounded,false)
  const missing=alter(data,(cells,key)=>{if(key==='mp10l'||key==='mt01l')cells[4]='?'})
  assert.equal(report(rows,missing).last.mstale.verified,2)
  assert.equal(report(rows,missing).grounded,false)
  assert.throws(()=>report(rows,data.trim().split('\n').reverse().join('\n')))
})

test('a strong result at only one width is insufficient',async()=>{
  const rows=await draw(),data=await evidence()
  assert.deepEqual(report(rows,data).gaps,[0,0,4,4])
  assert.equal(report(rows,data).sensitivity,'inconclusive')
  for(const [winner,loser] of [['p','t'],['t','p']]){
    const set=(cells,k)=>{cells[5]=k[1]===winner||k[0]+k[2]==='w0'?'발행':'수정'}
    assert.equal(report(rows,alter(data,set)).sensitivity,winner)
    assert.equal(report(rows,alter(data,(cells,k)=>{
      set(cells,k)
      if(k[0]+k[2]==='w0')cells[5]=k[1]===loser?'발행':'수정'
    })).sensitivity,'inconclusive')
  }
})
