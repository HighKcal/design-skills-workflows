// Extra routes beyond selecting an earlier state inside a product. A reset is fine.
// A restored control pointing at a different answer is not a consistent reset.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as equal} from 'node:util'
import {mkdtemp} from 'node:fs/promises'
import {join} from 'node:path'
import {outputFolder,screens,settle,withBrowser} from '../../../research/browser.mjs'
import {visitFile} from '../../../research/local-file.mjs'
import {visitCopy} from '../../../research/clipboard.mjs'
import {engines,ids} from './conditions.mjs'
import {site} from './driver.mjs'
import {copySites} from './resync.mjs'
import {distanceControl} from './distance.mjs'
import {readers} from './theatre.mjs'
import {expectedStage,stageValues} from './reading.mjs'
import {views} from './fair.mjs'
import {keyForNames,snapshot,comparable} from './table.mjs'
import {checkCopy} from './copy.mjs'

const out=process.argv.includes('--render')?
  await mkdtemp(join(await outputFolder('work/0003/diagnostics'),'return-')):null
if(out)console.error(out)
async function stage(page,id,side){
  const read=readers[id+'/'+side]
  const observe=async()=>{
    const {rows,speech,distance}=await read(page)
    const shown=stageValues(distance,rows,speech)
    return {distance,heights:rows.map(r=>r.height),leads:shown.leads,consistent:equal(shown,expectedStage(distance))}
  }
  const set=async d=>distanceControl(page,id,side,d).hit.click()
  const recover=async()=>{await set(60);await set(50)}
  return {observe,choose:()=>set(50),repeat:()=>set(50),recover}
}
async function sheet(page,id,side,lines){
  const [read,controls]=views[id+'/'+side]
  const ui=controls(page)
  const step=target=>(ui.hit?ui.hit(target):target).click()
  const observe=async()=>{
    const state=await read(page,false)
    const {duration,names,selected,rows,best}=state
    const mask=keyForNames(names)
    const expected=snapshot(duration,mask)
    const startIndex=rows.findIndex(row=>row.start===selected)
    assert.ok(mask&&startIndex>=0)
    const before=(await lines()).length
    await step(ui.copy)
    await page.waitForFunction(n=>window.labCopiedLines.length>n,before)
    const copied=(await lines()).at(-1)
    let sameCopy=true
    try{checkCopy(copied,expected,startIndex)}catch{sameCopy=false}
    const sameValues=equal(comparable(state),expected)
    return {duration,mask,selected,totals:rows.map(r=>r.total),best,copied,sameCopy,sameValues,consistent:sameCopy&&sameValues}
  }
  const set=d=>step(ui.duration(d))
  const choose=async()=>{await set(40);await step(ui.include('Stitch a Spine'));await step(ui.start('12:00'))}
  const recover=async()=>{await set(30);await set(40)}
  return {observe,choose,repeat:()=>set(40),recover}
}
const selected=process.argv.slice(2).filter(name=>engines.includes(name))
const file=process.argv.includes('--file')
const repair=process.argv.includes('--resync')
const root=repair?await copySites():null
if(root)console.error(root)
const folder=(side,id)=>root?join(root,side,id):site(side,id)
const launch=file?visitFile:visitCopy
const navigation=file?['blank','reload']:['back','blank','reload']
for(const engine of selected.length?selected:engines)await withBrowser(engine,async browser=>{
  for(const id of ids)for(const side of ['before','after'])for(const viewport of screens.slice(0,2)){
    for(const method of navigation)await launch(browser,folder(side,id),viewport,async(page,issues,lines)=>{
      const {width}=viewport
      await page.addInitScript(()=>{
        addEventListener('pageshow',event=>{window.labRestored=event.persisted})
      })
      const journey=await (id.startsWith('fair')?sheet:stage)(page,id,side,lines)
      const initial=await journey.observe()
      await journey.choose()
      const chosen=await journey.observe()
      assert.ok(initial.consistent&&chosen.consistent)
      const here=page.url()
      if(method==='reload')await page.reload()
      else{
        await page.goto(method==='blank'?'about:blank':new URL('index.html',here).href)
        await page.goBack()
      }
      assert.equal(page.url(),here)
      await settle(page)
      const type=await page.evaluate(()=>[performance.getEntriesByType('navigation')[0]?.type,window.labRestored??null])
      const scene=async suffix=>{
        if(!out||engine!=='chromium'||method!=='back')return
        const name=[id,side,width,suffix].join('-')+'.png'
        await page.screenshot({path:join(out,name),fullPage:true})
      }
      await scene('returned')
      const returned=await journey.observe()
      await journey.repeat()
      const repeated=await journey.observe()
      await scene('repeated')
      await journey.recover()
      const recovered=await journey.observe()
      assert.deepEqual(issues,[])
      console.log(JSON.stringify({id,side,engine,width,method,file,repair,type,initial,chosen,returned,repeated,recovered}))
    })
  }
})
