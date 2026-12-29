import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import test from 'node:test'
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
