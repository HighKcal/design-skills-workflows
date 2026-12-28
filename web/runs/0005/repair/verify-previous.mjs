import assert from 'node:assert/strict'
import {readFile,readdir,realpath} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {cases,engines,same} from '../checks/facts.mjs'
import {digest} from '../checks/receipts.mjs'
import {withBrowser} from '../../../research/browser.mjs'
import {inventory,confirmCopy} from './workspace.mjs'
import {identify,agreement} from './jobs.mjs'
import {navigation,sequence,view,lastEntry} from './verify-return.mjs'
import {target} from './return.mjs'
import {trials,copy} from './previous.mjs'

export function prior(row) {
  const {site,method,condition,hide,initial,trip}=row
  const y=site==='ay1'
  const old={site,values:y?['F18','right']:['여울','70'],guides:y?false:null}
  const last={site,values:target(site).map(String),guides:y?true:null}
  const events=y?[['sleeve','F18'],['sleeve','F27'],['edge','left'],['toggle','on']]:
    [['pattern','여울'],['pattern','물장구'],['rod','90']]
  const actions=hide.actions
  assert.deepEqual(actions.map(e=>[e.name,e.value]),events)
  let t=0
  for (const e of actions) {
    assert.ok(e.trusted && e.checked && t<=e.ms)
    t=e.ms
  }
  assert.ok(t<=hide.at)
  assert.equal(initial.start,trip.before.start)
  assert.deepEqual(initial.saved,condition==='fresh'?null:old)
  // Require the actual states. A run in which the timer won the race is
  // evidence for another condition, even if it ends at the intended value.
  assert.deepEqual(trip.before.saved,condition==='ready'?last:initial.saved)
  // A failure to write on hide or carry the entry across is an outcome.
  // Only the state before leaving defines the timer condition.
  assert.ok(['timer','flush'].includes(method))
  return {gap:hide.at-t,entry:hide.saved,after:trip.after.saved}
}

export function attempts(r) {
  assert.deepEqual(r.target,['F18','right'])
  const gap=sequence(r)
  const saved=lastEntry(r)
  const delta=r.events.changes.map((e,i)=>e.value!==e.saved?i+1:0).filter(Boolean)
  const counted=r.condition==='counted'
  if (counted) assert.deepEqual(r.calls.map(c=>c.value),r.events.changes.map(e=>e.value))
  else assert.deepEqual(r.calls,[])
  const failed=r.calls.map((c,i)=>{
    if (c.failure===null) return 0
    assert.equal(c.failure,'SecurityError')
    return i+1
  }).filter(Boolean)
  for (const e of [...r.errors,...r.driver]) {
    assert.equal(e.name,'SecurityError')
    assert.match(e.message,/replaceState/i)
  }
  return {gap,saved,driver:r.driver.length,page:r.errors.length,
    failures:counted?failed.length:null,first:failed[0]??null,
    firstDifferent:delta[0]??null,different:delta.length}
}

async function bytes(dir,name) {
  const f=join(dir,name)
  assert.equal(await realpath(f),f)
  return readFile(f)
}

async function readJob(dir,site,id,pending,files) {
  const {file,screen}=pending
  const txt=id+'.txt'
  files.push(txt)
  assert.deepEqual(identify(site.slice(1),{
    name:file.name,bytes:await bytes(dir,txt)
  }),file)
  if (screen!==null) {
    const picture=id==='early'?'early.jpg':'late.png'
    files.push(picture)
    assert.equal(digest(await bytes(dir,picture)),screen)
  }
}

// Detect the earlier white document and a uniform first panel independently
// of the fields on this particular 1440 x 900 page. An unrecognised frame
// does not establish that the workshop was visible.
export async function landmark(reader,jpeg) {
  return reader.evaluate(async src=>{
    const image=new Image()
    image.src=src
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=image.naturalWidth
    canvas.height=image.naturalHeight
    if (canvas.width!==1440 || canvas.height!==900) throw Error('Check frame bounds')
    const ctx=canvas.getContext('2d')
    ctx.drawImage(image,0,0)
    function green(x,y) {
      const [r,g,b]=ctx.getImageData(x,y,1,1).data
      return Math.abs(r-24)+Math.abs(g-62)+Math.abs(b-51)<=25
    }
    if (!green(700,41)) return {panel:'unknown'}
    const rect=ctx.getImageData(660,300,210,320).data
    let dark=0
    for (let i=0;i<rect.length;i+=4) if (rect[i+1]<130) dark++
    const first=green(183,445), third=green(182,715)
    return {panel:dark>=400?'grain':dark<25?'flat':'unclear',
      sleeve:first===third?null:first?'F17':'F27',left:green(110,816),toggle:green(1229,158),
      label:green(947,355)}
  },'data:image/jpeg;base64,'+jpeg.toString('base64'))
}

async function inspect(root,r,ref,reader) {
  const {site,method,condition,trip,late}=r
  const dir=join(root,r.id)
  const files=[]
  navigation(trip)
  assert.deepEqual(trip.before.returns,[])
  assert.deepEqual(trip.after,late.stamp)
  view(site,ref,late)
  const burst=site==='ay1' && method==='eager'
  if (burst) assert.equal(late.screen,undefined)
  else {
    assert.ok(late.screen)
    assert.deepEqual(r.driver,[])
    const left=r.departure
    view(site,ref,left)
    assert.deepEqual(left.key,target(site))
    assert.ok(agreement(left).display && agreement(left).guide)
    if (site!=='bx2') assert.equal(left.checked,true)
  }
  await readJob(dir,site,'late',burst?{...late,screen:null}:late,files)
  let facts
  if (condition==='paint') {
    const p=trip.pending
    assert.deepEqual(p.before,p.after)
    assert.equal(p.status.phase,'interactive')
    assert.deepEqual(p.status.returns,[])
    assert.equal(p.status.start,trip.after.start)
    assert.ok(p.screen)
    await readJob(dir,site,'early',p,files)
    const first=await bytes(dir,'first.jpg')
    files.push('first.jpg')
    assert.equal(digest(first),p.first)
    assert.ok(Number.isInteger(p.count) && p.count>=1 && p.elapsed>0)
    const start=await landmark(reader,first)
    const end=await landmark(reader,await bytes(dir,'early.jpg'))
    assert.ok(['flat','grain'].includes(end.panel),'Check the last image manually')
    const {sleeve,edge,checked,lines,heading,numbers}=p.before
    assert.deepEqual(end,{panel:end.panel,sleeve,left:edge==='left',toggle:checked,label:lines},
      'Visible control or ruler sample differs from the document. Inspect the frame.')
    facts={key:[sleeve,edge],checked,lines,heading,numbers,txt:p.file.key,start,end,
      frames:p.count,elapsed:p.elapsed}
  } else {
    assert.equal(trip.pending,undefined)
    facts=burst?attempts(r):prior(r)
  }
  assert.deepEqual((await readdir(dir)).sort(),files.sort())
  const goal=burst?['F18','right']:target(site)
  const retained=same(late.key,goal) && (site==='bx2' || late.checked===!burst)
  const agree=Object.values(agreement(late)).every(Boolean)
  return {id:r.id,files:files.length,late:late.key,checked:late.checked,txt:late.file.key,retained,agree,facts}
}

export async function verify(folder) {
  assert.match(folder,/^work\/0005\/previous-[\w-]+$/)
  const root=resolve(folder)
  const d=JSON.parse(await bytes(root,'results.json'))
  assert.ok(engines.includes(d.engine) && d.version)
  assert.deepEqual(d.baseline,await inventory())
  assert.deepEqual(d.records.map(r=>[r.site,r.method,r.condition]),trials)
  assert.deepEqual(d.records.map(r=>r.id),trials.map(row=>row.join('-')))
  for (const site of ['ay1','ay2']) {
    assert.deepEqual(Object.values(d.refs[site].lids),cases.y.map(r=>r.key))
  }
  const rows=[]
  await withBrowser('chromium',async browser=>{
    const reader=await browser.newPage()
    for (const r of d.records) {
      await confirmCopy(root,r.site,r.method,copy(r.method,r.condition))
      rows.push(await inspect(root,r,d.refs[r.site],reader))
    }
  })
  return {engine:d.engine,version:d.version,rows}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  assert.ok(process.argv.length>2)
  for (const input of process.argv.slice(2)) console.log(JSON.stringify(await verify(input)))
}
