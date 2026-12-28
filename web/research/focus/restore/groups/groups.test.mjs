import assert from 'node:assert/strict'
import { test } from 'node:test'
import { documentFor } from './fixture.mjs'
import { routes, category } from './run.mjs'
import { checkBatch, checkTrial } from './verify.mjs'

function example() {
  const prior=['triangle','ivory']
  const pair=['circle','mint']
  const summary=pair.join(' / ')
  const trace=[
    {event:'rendered',values:['circle','ivory']},
    {event:'change',values:prior},
    {event:'change',values:['triangle','mint']}
  ]
  const show={event:'show',values:pair,persisted:false,navigation:'back_forward'}
  const rendered={event:'rendered',values:pair,summary}
  return {
    engine:'webkit',version:'mock',wrapper:'div',mode:'file',policy:'render',
    layout:['element','html'],order:'01',prior,
    before:{pair:trace[2].values,summary:'triangle / mint',trace},
    after:{pair,summary,trace:[show,rendered]},
    persisted:false,navigation:'back_forward',match:true,file:summary,status:'new'
  }
}

test('a valid combination may have no previous step in this interaction',()=>{
  const r=example()
  assert.equal(checkTrial(r),'01')
  assert.equal(category(r.after.pair,r.prior),'new')
  assert.equal(category(r.after.pair,['circle','mint']),'middle')
  assert.equal(category(['circle','ivory'],r.prior),'initial')
  assert.equal(category(['triangle','mint'],r.prior),'last')
  for (const pair of [null,[],['triangle'],['square','mint'],[null,'mint']]){
    assert.equal(category(pair,r.prior),'other')
  }
})

test('do not infer successful preservation from an internally consistent export',()=>{
  for(const changes of [
    {order:'10'}, {status:'middle'}, {policy:'history'}, {policy:'reset'},
    {file:'triangle / ivory'}, {prior:['circle','mint']}, {mode:'extra'}
  ]) assert.throws(()=>checkTrial({...example(),...changes}))
  const r=example()
  r.before.trace[1].values=['circle','mint']
  assert.throws(()=>checkTrial(r))
  const wrong=example()
  wrong.after.trace[0].values=['triangle','mint']
  assert.throws(()=>checkTrial(wrong))
})

test('a repeated entry cannot replace a missing route',()=>{
  assert.equal(routes().length,112)
  assert.equal(routes().filter(r=>r.placement).length,16)
  assert.throws(()=>checkBatch([example()]))
  assert.throws(()=>checkBatch(Array.from({length:448},example)))
})

test('the insertions on either side of the closing tag are otherwise identical',()=>{
  for(const wrapper of ['form','div'])for(const order of [['html','markup'],['markup','html']]){
    const inside=documentFor(order,'render',wrapper,'inside')
    const outside=documentFor(order,'render',wrapper,'outside')
    const end='</'+wrapper+'>'
    const insert=inside.match(/<script>document\.querySelector\(.*?<\/script>/)[0]
    assert.ok(inside.includes(insert+end))
    assert.ok(outside.includes(end+insert))
    assert.equal(inside.replace(insert,''),outside.replace(insert,''))
  }
  assert.throws(()=>documentFor(['html','html'],'render','form','outside'))
  assert.throws(()=>documentFor(['html','html'],'unknown'))
  assert.throws(()=>documentFor(['html','html'],'render','custom'))
})
