// Combine the ordinary, keyboard, offline and exhaustive traces. Never infer
// a design vote, accessibility result or successful manual fallback here.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {matchConditions,requireObservations} from '../../../research/coverage.mjs'
import {conditions,fields,ids} from './conditions.mjs'
import {fair,starts,time,sessions} from '../frozen/bench/reference.mjs'

const trace=readFileSync(0,'utf8').trim().split(/\n/).filter(Boolean).map(line=>JSON.parse(line))
const requested=process.argv.slice(2)
const chosen=requested.length?requested:ids
assert.ok(chosen.every(name=>ids.includes(name))&&new Set(chosen).size===chosen.length)
const visited=matchConditions(fields,chosen.flatMap(conditions),trace)
const count=(object,key)=>{object[key]=(object[key]??0)+1}

function verifyTable(notes){
  assert.equal(notes.results.length,50)
  const planned=[]
  for(const duration of [25,30,40])for(let mask=0;mask<=15;mask++)planned.push({duration,mask})
  const all=matchConditions(['duration','mask'],planned,notes.results.slice(0,48))
  for(const row of all){
    assert.equal(row.parts,4*fair(row.duration,row.mask).names.length)
    if(row.mask)assert.ok(starts.map(time).includes(row.selected))
  }
  assert.equal(all.reduce((count,v)=>count+v.parts,0),384)
  assert.equal(notes.copies,180)
  const contrast=[[25,3],[40,2]].map(([duration,mask])=>{
    const {rows,names}=fair(duration,mask)
    const {start,end,total}=rows[0]
    return {start,end,total,names}
  })
  assert.deepEqual(notes.sameTotals,contrast)
  return all
}

function graph(result,readings){
  for(const sample of readings){
    if(!sample.names&&!sample.mask&&sample.parts===0)continue
    if(!sample.graph){result.missingPlot++;continue}
    for(const k of ['part','total','offset']){
      assert.ok(Number.isFinite(sample.graph[k]))
      result.maxPlot[k]=Math.max(result.maxPlot[k],sample.graph[k])
    }
    result.measuredPlot++
  }
}

let failed=0
for(const id of chosen)for(const side of ['before','after']){
  const group=visited.filter(row=>row.id===id&&row.side===side)
  const reading=id.startsWith('theatre')
  const states=reading?['00-opening','05-lamp','06-last','07-return','08-home']:
    ['00-opening','05-middle','06-long','07-subset','08-empty','09-restored']
  const result={id,side,completed:{},incomplete:[],scenes:0,overflow:0,clipTags:{},audits:0,axe:{},
    manual:{},keyActions:0,noDirectHit:0,notFocusVisible:0}
  if(reading)Object.assign(result,{maxSVG:{feet:0,first:0,gain:0,shape:0},mismatchedMarkers:0})
  else Object.assign(result,{recommendations:0,startRows:0,parts:0,copies:0,contrasts:0,
    measuredPlot:0,missingPlot:0,maxPlot:{total:0,part:0,offset:0},refusals:[]})
  for(const row of group){
    const {engine,width,mode,notes}=row
    if(row.done!==true){
      result.incomplete.push([engine,width,mode,row.error])
      failed++
      continue
    }
    count(result.completed,mode)
    if(mode==='refusal'){
      assert.equal(typeof notes.notice,'string')
      result.refusals.push([engine,notes.notice,notes.button,notes.focus])
      continue
    }
    if(mode==='all'){
      const all=verifyTable(notes)
      result.recommendations+=all.length
      result.startRows+=all.length*starts.length
      result.parts+=all.reduce((value,v)=>value+v.parts,0)
      result.copies+=notes.copies
      result.contrasts+=notes.sameTotals.length
      graph(result,all)
      continue
    }
    assert.deepEqual(row.states,states)
    requireObservations(row.layout,states,'layout')
    for(const view of Object.values(row.layout)){
      result.scenes++
      if(view.overflow)result.overflow++
      for(const item of view.cut)count(result.clipTags,item.tag)
    }
    const scheduled=mode==='mouse'&&engine==='chromium'&&[1440,390].includes(width)
    requireObservations(row.audit,scheduled?states:[],'audit')
    for(const view of Object.values(row.audit)){
      result.audits++
      for(const flag of view.violations)count(result.axe,flag.id)
      for(const flag of view.incomplete)count(result.manual,flag.id)
    }
    if(mode==='keyboard'){
      assert.ok(row.keylog.length>0)
      for(const action of row.keylog){
        result.keyActions++
        if(!action.sample?.visiblePoints)result.noDirectHit++
        if(!action.sample?.matchesFocusVisible)result.notFocusVisible++
      }
    }
    if(reading){
      requireObservations(notes.graphic,states,'graphic')
      for(const item of Object.values(notes.graphic)){
        if(!item.crowns)result.mismatchedMarkers++
        for(const k of Object.keys(result.maxSVG)){
          assert.ok(Number.isFinite(item[k]))
          result.maxSVG[k]=Math.max(result.maxSVG[k],item[k])
        }
      }
    }else{
      assert.equal(notes.copies,2)
      assert.deepEqual(notes.clash,{start:'11:00',end:'11:25',total:5,names:[0,2,3].map(i=>sessions[i][0])})
      assert.deepEqual(notes.nonMinimum,{start:'11:30',end:'11:55',total:20,names:sessions.map(s=>s[0])})
      assert.deepEqual(notes.results.map(r=>[r.duration,r.mask]),[[25,15],[30,15],[40,15],[25,13],[25,0],[25,15]])
      graph(result,notes.results)
    }
  }
  console.log(JSON.stringify(result))
}
if(failed)throw Error(failed+' paths need review')
