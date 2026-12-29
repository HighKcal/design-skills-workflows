import assert from 'node:assert/strict'
import test from 'node:test'
import {agenda,layout} from '../research/continuity/placement/design.mjs'
import {axes,compare,header,judge,parse,reading,visible} from '../research/continuity/placement/score.mjs'

const schedule=await agenda()
function packet(pick,edit=()=>{}){
  const lines=schedule.map(row=>{
    const one=row.mode==='one'
    const label=one?'답':row.mode==='c'?'동일':pick(row)
    const parts=[row.id,row.key,one?visible(row)+'+':'ok',one?'-':'LR'[row.write],
      '합성 답',JSON.stringify(['근거',label+' 내용'])]
    edit(parts,row)
    return parts.join('\t')
  })
  return [header,...lines].join('\n')+'\n'
}
const A=r=>r.sequence[0]==='A'?'왼쪽':'오른쪽'
const side=i=>['왼쪽','오른쪽'][i]
const run=(...args)=>parse(schedule,packet(...args))

test('each schedule position has exactly the intended drawing, writing and ballot order',()=>{
  assert.equal(schedule.length,56)
  assert.equal(new Set(schedule.map(r=>r.key)).size,56)
  for(const row of schedule.filter(r=>r.mode!=='one')){
    const [look,vote]=row.questions
    assert.ok(look.includes('먼저 '+side(row.write)+', 다음 '+side(1-row.write)))
    assert.ok(vote.includes(side(row.choices)+' / '+side(1-row.choices)+' / 동률'))
    if(row.mode==='c')continue
    assert.equal('AB'[row.key[2]],row.sequence[0])
    assert.equal('AB'[row.key[3]],row.sequence[row.write])
    assert.equal('AB'[row.key[4]],row.sequence[row.choices])
  }
  const keys=schedule.map(r=>r.key)
  const i=keys.indexOf('r1111'),j=keys.indexOf('p1111')
  ;[keys[i],keys[j]]=[keys[j],keys[i]]
  assert.throws(()=>layout(keys.join(' ')))
})

test('same implementation, same side, last described, second word are separable',()=>{
  for(const [pick,changed] of [[A,''],[()=> '오른쪽','picture'],[r=>side(1-r.write),'writing'],[r=>side(1-r.choices),'options']]){
    const report=compare(run(pick))
    assert.equal(report.ready,true)
    for(const site of report.sites){
      assert.equal(site.conclusion,changed?null:'A')
      assert.equal(site.right,changed==='picture'?8:4)
      for(const [k,x] of Object.entries(site.checks))assert.equal(x.flip,changed&&(k===changed||k==='wordingFixed')?4:0)
    }
  }
})

test('identical, repeat, order, grounding, missing and neutral choices remain distinct',()=>{
  for(const [key,col,replacement] of [
    ['c1A00',5,JSON.stringify(['근거','동률'])],['r1000',5,JSON.stringify(['근거','오른쪽'])],
    ['p1000',3,'R'],['p1111',2,'unknown']
  ]){
    const report=compare(run(A,(parts,row)=>{if(row.key===key)parts[col]=replacement}))
    assert.equal(report.ready,false)
    assert.ok(report.sites.every(s=>s.conclusion===null))
  }
  const {sites}=compare(run(A,(parts,r)=>{if(r.key==='p1001')parts[2]='wrong'}))
  assert.deepEqual(sites[0].supported,[7,0])
  assert.equal(sites[0].conclusion,'A')
  assert.equal(sites[0].checks.writing.missing,1)
  const neutral=compare(run(()=>'동률'))
  assert.equal(neutral.sites[0].nonDirectional,8)
  assert.equal(neutral.sites[0].conclusion,null)
  assert.throws(()=>axes([]))
})

test('answer outside the viewport and missing item in a complete list require different evidence',()=>{
  const rows=run(A)
  assert.equal(reading(rows).correct,32)
  assert.equal(reading(rows).absent,4)
  const absent=rows.find(r=>r.key==='1Aw0')
  const item=rows.find(r=>r.key==='2Am')
  assert.throws(()=>judge(absent,'RRRO+','-',['답','이유']))
  assert.throws(()=>judge(item,'RRRN+','-',['답','이유']))
  const summary=reading(run(A,(parts,r)=>{if(r.key==='2Ad2')parts[2]='RRRF+'}))
  assert.deepEqual(summary.sameSource,{'11':7,'10':1,'01':0,'00':0})
  assert.equal(summary.original,4)
  assert.equal(summary.small,3)
})
