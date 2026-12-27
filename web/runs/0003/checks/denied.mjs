// Follow up the blocked-copy route. No shortcut, no system clipboard.
import assert from 'node:assert/strict'
import {mkdtemp} from 'node:fs/promises'
import {join} from 'node:path'
import {outputFolder,screens,settle,withBrowser} from '../../../research/browser.mjs'
import {visitCopy} from '../../../research/clipboard.mjs'
import {site} from './driver.mjs'
import {engines} from './conditions.mjs'
import {views} from './fair.mjs'
import {fair} from '../frozen/bench/reference.mjs'
import {checkCopy} from './copy.mjs'

const out=process.argv.includes('--render')?
  await mkdtemp(join(await outputFolder('work/0003/diagnostics'),'blocked-')):null
if(out)console.error(out)
const sample=page=>page.evaluate(()=>{
  const element=document.activeElement
  const field=element.matches('textarea')
  const selection=getSelection()
  const chosen=field?element.value.slice(element.selectionStart,element.selectionEnd):String(selection)
  const bounds=field?element.getBoundingClientRect():selection.rangeCount?selection.getRangeAt(0).getBoundingClientRect():null
  return {chosen,field,scrollY,focus:element.tagName,top:bounds?.top,bottom:bounds?.bottom,
    internal:field?element.scrollHeight-element.clientHeight:0}
})
for(const engine of engines)await withBrowser(engine,async browser=>{
  for(const [name,[,controls]] of Object.entries(views)){
    const [id,side]=name.split('/')
    for(const mode of ['denied','legacy','fallback'])for(const viewport of [screens[3],screens[1]]){
      await visitCopy(browser,site(side,id),viewport,async(page,issues,lines)=>{
        const ui=controls(page)
        const step=target=>(ui.hit?ui.hit(target):target).click()
        await step(ui.duration(40))
        await step(ui.start('11:00'))
        await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
        await settle(page)
        const from=await page.evaluate(()=>scrollY)
        await step(ui.copy)
        await page.waitForTimeout(200)
        await settle(page)
        const writes=await lines()
        const selected=await sample(page)
        const notice=await ui.failure.evaluate(el=>({
          text:el.innerText,bottom:el.getBoundingClientRect().bottom,
          below:Math.max(0,el.getBoundingClientRect().bottom-innerHeight)
        }))
        const {width}=viewport
        if(out && engine==='chromium'&&width===320&&mode==='denied')
          await page.screenshot({path:join(out,[id,side].join('-')+'.png')})
        let parsed=true
        try{checkCopy(writes[0]??selected.chosen,fair(40,15),1)}catch{parsed=false}
        await step(ui.duration(30))
        const remaining=await ui.failure.innerText()
        assert.deepEqual(issues,[])
        console.log(JSON.stringify({id,side,mode,engine,width,from,notice,selected,writes,parsed,remaining}))
      },{},mode)
    }
  }
})
