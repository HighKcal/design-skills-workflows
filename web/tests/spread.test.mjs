import test from 'node:test'
import assert from 'node:assert/strict'
import {draw,order} from '../research/continuity/pairs/make.mjs'
import {summarize} from '../research/continuity/pairs/measure.mjs'
import {withBrowser} from '../research/browser.mjs'
import {spread} from '../research/spread.mjs'

const table=(rows,vote)=>rows.map(r=>{
  const pos=r.presentation==='h'?['왼쪽','오른쪽']:['먼저','나중']
  const [value,status]=vote(r)
  return [r.id,r.key,status||'ok',pos[value]??value].join('\t')
}).join('\n')
const consistent=r=>[r.topic==='i'?'동일':Number(r.key.at(-1))]

test('reverse the screens, keep both modes and both widths',async()=>{
  const rows=await draw()
  assert.equal(rows.length,40)
  assert.equal(rows.filter(r=>r.topic==='i'&&r.labels[0]===r.labels[1]).length,8)
  for(const r of rows.filter(r=>r.key.endsWith('0'))){
    const other=rows.find(s=>s.key===r.key.slice(0,-1)+'1')
    assert.deepEqual([...r.labels].reverse(),other.labels)
  }
  assert.throws(()=>order(rows.slice(1).map(r=>r.key).join(' ')))
})

test('always choosing the same slot fails even after noticing duplicates',async()=>{
  const data=await draw()
  for(const n of [0,1])for(const q of summarize(data,table(data,r=>[r.topic==='i'?'동일':n]))){
    assert.equal(q.identical,4)
    assert.equal(q.controls,0)
    assert.equal(q.live,0)
    assert.equal(q.eligible,false)
    assert.equal(q.cells.xm,'slot'+(n+1))
  }
  for(const q of summarize(data,table(data,consistent)))assert.equal(q.eligible,true)
})

test('a tie, short evidence and unsupported differences are distinct',async()=>{
  const data=await draw()
  const result=fn=>summarize(data,table(data,fn))
  for(const q of result(r=>r.topic==='r'?['동률']:consistent(r))){
    assert.equal(q.cells.rm,'tie')
    assert.equal(q.eligible,false)
  }
  for(const q of result(r=>[consistent(r)[0],r.topic==='s'?'short':'ok']))assert.equal(q.eligible,false)
  for(const q of result(r=>r.key.startsWith('im')?[0]:consistent(r))){
    assert.equal(q.identical,2)
    assert.equal(q.eligible,false)
  }
})

test('compare both sides to their own repeated or reversed renders',async()=>{
  await withBrowser('chromium',async b=>{
    const p=await b.newPage({viewport:{width:390,height:844}})
    const images=[]
    for(const color of ['#007766','#320874']){
      await p.setContent('<body style="background:'+color+'">테니스</body>')
      images.push(await p.screenshot())
    }
    const [a,c,both]=await spread(p,images)
    assert.ok(a.equals(images[0])&&c.equals(images[1]))
    const [d,e,flip]=await spread(p,[...images].reverse())
    assert.ok(d.equals(c)&&e.equals(a)&&!both.equals(flip))
    await assert.rejects(spread(p,[a,both]))
  })
})
