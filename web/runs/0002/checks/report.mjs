// Read the original comparison, --audit and keyboard JSON lines on stdin.
// Keep program completion, optional diagnostics and design decisions separate.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { matchConditions,requireObservations } from '../../../research/coverage.mjs'

const tests=readFileSync(0,'utf8').trim().split(/\n/).filter(Boolean).map(line=>JSON.parse(line))
const tasks=['journal1','journal2','stock1','stock2']
const requested=process.argv.slice(2)
const chosen=requested.length?requested:tasks
assert.ok(new Set(chosen).size===chosen.length && chosen.every(id=>tasks.includes(id)))
const readId=row=>row.id??row.name?.split('/').at(-1)
assert.ok(tests.every(row=>chosen.includes(readId(row))),'Unexpected trace group')
let unfinished=0
for(const id of chosen){
  const journal=id.startsWith('journal')
  const rows=tests.filter(row=>readId(row)===id)
  const scenes=journal?['05-index','06-preview','07-large']:['05-selected','06-pull','07-pair']
  const modes=journal?['Escape','close','Back']:['Escape','close','return']
  const variant=journal?'jump':'last'
  const common=['engine','width']
  const article=[],ordinary=[],keyboard=[]
  for(const side of ['before','after'])for(const engine of ['chromium','firefox','webkit']){
    for(const width of [1440,390,768,320]){
      article.push({name:side+'/out/'+id,engine,width})
      ordinary.push({id,side,engine,width,touch:false})
      if(width===390)ordinary.push({id,side,engine,width,touch:true})
      if(width===1440 || width===320)for(const value of [true,false])for(const exit of modes){
        keyboard.push({id,side,engine,width,[variant]:value,exit})
      }
    }
  }
  const original=matchConditions([...common,'name'],article,rows.filter(r=>'name'in r))
  const flows=matchConditions([...common,'id','side','touch'],ordinary,rows.filter(r=>'touch'in r))
  const keys=matchConditions([...common,'id','side',variant,'exit'],keyboard,rows.filter(r=>'exit'in r))
  assert.equal(original.length+flows.length+keys.length,rows.length)
  const result={id,original:0,changed:0,flows:0,auditedScenes:0,violations:{},incomplete:{},overflow:0,
    clippedTags:{},keyboard:0,noReturn:0,zeroHit:0,reviewNext:0}
  const add=(map,key)=>{map[key]=(map[key]||0)+1}
  const report=(reason,r)=>console.error(reason,id,r.name||r.side,r.engine,r.width,r.exit||'',r[variant]??'',r.error||r.problem||'')
  for(const row of original){
    if(!row.sameContent || row.problem){
      report('Check original',row)
      unfinished++
      continue
    }
    assert.equal(row.samples,journal?7:3)
    result.original+=row.samples
    result.changed+=row.changed.length
  }
  for(const row of flows){
    if(row.done!==true){report('Incomplete path',row);unfinished++;continue}
    result.flows++
    requireObservations(row.layout,scenes,'layout')
    for(const check of Object.values(row.layout)){
      if(check.overflow!==0)result.overflow++
      for(const warning of check.cut)add(result.clippedTags,warning.tag)
    }
    const planned=row.engine==='chromium' && !row.touch && [390,1440].includes(row.width)
    requireObservations(row.audit,planned?scenes:[],'axe')
    for(const audit of Object.values(row.audit)){
      result.auditedScenes++
      for(const kind of ['violations','incomplete'])for(const rule of audit[kind])add(result[kind],rule.id)
    }
  }
  for(const row of keys){
    if(row.done!==true){report('Incomplete keyboard path',row);unfinished++;continue}
    result.keyboard++
    if(!row.leave.returned)result.noReturn++
    if(!row.leave.before?.visiblePoints || !row.leave.next?.visiblePoints)result.zeroHit++
    if(journal?(!row.neighbor || !row.nextTitle?.inside):!row.nextInResults){
      report('Inspect next action',row)
      result.reviewNext++
    }
  }
  console.log(JSON.stringify(result))
}
if(unfinished)throw Error(unfinished+' traces need investigation')
