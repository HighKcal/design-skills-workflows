import { results } from './output.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { screens } from '../../../research/browser.mjs'
import { sites } from './paths.mjs'

const read = file=>readFile(results+file,'utf8')
const rows = async file=>(await read(file)).trim().split('\n').map(line=>JSON.parse(line))
const engines=['chromium','firefox','webkit']
const get=(step,key,i=0)=>step.controls[key][i]
const bottom=item=>item.box[1]+item.box[3]
const counts={visits:0,observations:0,compared:0,normal:0,downloadChecks:0,versions:{}}
const limits=[]
for (const engine of engines) for(const site of Object.keys(sites)) for(const {width,height} of screens)
  for(const size of [100,200]) {
    const files=await Promise.all(['raw','repair'].map(async variant=>{
      const key=[engine,site,width,size,variant]
      const r=JSON.parse(await read(key.join('-')+'.json'))
      assert.deepEqual([r.engine,r.site,r.width,r.size,r.variant],key)
      assert.equal(r.height,height)
      assert(!r.error,r.error)
      assert.deepEqual(r.issues,[])
      counts.visits++
      counts.versions[engine]=r.version
      counts.observations+=Object.keys(r.steps).length
      if(site!=='story')counts.downloadChecks++
      return r.steps
    }))
    const [a,b]=files
    const target=width===320&&size===200
    assert.equal(Object.keys(b).length,site==='story'?6:site==='list'?13:width===1440?14:15)
    assert.deepEqual(Object.keys(a),Object.keys(b))
    for (const [phase,t] of Object.entries(b)) {
      const u=a[phase]
      assert.equal(t.root,0)
      assert.equal(t.dialog,0)
      assert.equal(t.scrollX,0)
      assert.deepEqual(t.base,u.base)
      assert.deepEqual(Object.keys(t.controls),Object.keys(u.controls))
      if(site!=='cards')assert.equal(t.pairs.length,0)
      for(const [sel,els] of Object.entries(t.controls)){
        assert.equal(els.length,u.controls[sel].length)
        for(const [i,x] of els.entries()){
          const y=get(u,sel,i)
          counts.compared++
          assert.equal(x.size,y.size)
          assert(x.displayed)
          if(size===100){
            counts.normal++
            assert(x.box.every((v,j)=>Math.abs(v-y.box[j])<=.5),[engine,site,width,phase,sel].join(' '))
          }
        }
      }
    }
    if(site==='story'){
      for(const phase of ['photo','full']){
        const t=b[phase]
        const credit=get(t,'.plate figcaption .source'),scale=get(t,'#scale')
        assert(credit.hit===9&&scale.hit===9)
        assert(bottom(credit)<=scale.box[1] && bottom(scale)<=get(t,'#passage').box[1])
        if(target){
          assert.equal(a[phase].dialog,6)
          assert(get(a[phase],'.plate figcaption .source').hit<9)
          assert(a[phase].pairs.length>0)
        }
      }
      assert(bottom(get(b['passage-end'],'#passage'))<=height+1)
      if(target)assert(a.credits.pairs.length>0)
      assert.equal(get(b.credits,'.to-top').hit,9)
    }else if(site==='list'){
      if(target)assert.deepEqual(['start','assigned0','assigned1','assigned2','result'].map(k=>a[k].root),[0,12,28,31,31])
      if(size===200&&width<=390)assert(a.picker.pairs.length>0)
      assert.equal(b.picker.controls['#choices .choice'].length,6)
      for(const x of b.result.controls.textarea)assert(x.vertical<=1)
    }else{
      if(target){
        assert.equal(get(a.result,'.exercise label').mast,9)
        assert.equal(get(a.result,'textarea').hit,9)
        assert.equal(get(a.assigned0,'textarea',1).hit,0)
        assert.equal(get(a.focus0,'.exercise label').hit,9)
        assert.equal(a.photo.dialog,20)
      }
      for (const phase of ['assigned0','assigned1','assigned2','typed0','typed1','typed2','result','focus0','focus1']) {
        const i=['assigned0','typed0','focus1'].includes(phase)?1:0
        for(const sel of ['.exercise label','textarea']){
          const item=get(b[phase],sel,i)
          assert.equal(item.hit,9)
          if(item.box[1]<0 || bottom(item)>height+1) {
            assert(!target)
            limits.push([engine,width,size,phase,sel,Math.round(bottom(item)-height)])
          }
        }
      }
      if(b.jump)assert.equal(get(b.jump,'#sheet-title').hit,9)
    }
  }
const paired=await rows('paired.jsonl')
assert.equal(paired.length,48)
assert.equal(new Set(paired.map(r=>[r.engine,r.width,r.scale,r.variant].join('/'))).size,48)
for(const r of paired)for(const phase of ['near','whole']){
  assert.equal(r[phase].images.length,2)
  for(const img of r[phase].images){
    assert(img.decoded)
    if(r.variant==='raw'&&r.width===320&&r.scale===200)assert.deepEqual(img.size,[0,0])
    if(r.variant==='repair'){
      assert(img.beforeCredit&&img.beforeTools)
      assert(Math.min(...img.size)>=44)
      assert.equal(r[phase].overflow,0)
    }
  }
}
const sweep=await rows('sweep.jsonl')
assert.equal(sweep.length,20)
for(const r of sweep.filter(v=>v.variant==='repair'))assert.deepEqual(r.exceptions,[])
const isolated=await rows('isolated.jsonl')
assert.equal(isolated.length,12)
console.log(JSON.stringify({...counts,paired:paired.length,sweep:sweep.length,
  isolated:isolated.length,limits},null,2))
