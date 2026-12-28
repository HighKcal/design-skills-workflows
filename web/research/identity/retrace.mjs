// Replay the closed 390 x 844 first visits on the shelf after a96dd15.
// Coordinates are observations of these pages, not a way to locate a fresh control.
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {act,holdPointer} from '../review-console.mjs'
import {outputFolder,settle,visit,withBrowser} from '../browser.mjs'

const routes={
  midnight:'135,81 w840 216,347 74,626 w580 w530 122,636 284,740 w455 277,434 164,499 81,279 147,498 94,437 136,506 308,506 200,320 211,532 reload 65,318',
  binding:'151,81 w650 219,537 92,668 w520 w640 106,587 264,765 w456 263,472 138,538 87,315 130,541 85,463 133,546 311,540 209,319 208,529 reload 68,318',
  jong:'127,78 w793 102,404 86,649 w565 w601 102,566 271,746 w481 253,427 142,492 85,273 128,503 83,428 155,490 320,494 234,325 96,777 reload 89,324'
}

function observe() {
  for (const method of ['setItem','removeItem','clear']) {
    const original=Storage.prototype[method]
    Storage.prototype[method]=function(...args) {
      if (this===localStorage) {
        const log=JSON.parse(sessionStorage.getItem('writeTrace')||'[]')
        log.push([method,...args])
        sessionStorage.setItem('writeTrace',JSON.stringify(log))
      }
      return original.apply(this,args)
    }
  }
}

const out=await mkdtemp(join(await outputFolder('work/return-readers'),'replay-'))
console.log(relative(process.cwd(),out))
await withBrowser('chromium',async browser=>{
  for (const [shop,sequence] of Object.entries(routes)) {
    const dir=process.argv[2]??'research/identity/shelf'
    const viewport={width:390,height:844}
    await visit(browser,dir,viewport,async(page,errors)=>{
      await page.goto(new URL('?shop='+shop,page.url()).href)
      const name=pair=>'smallshops.1.'+shop+'.'+pair
      const expected=new Map([
        [12,['setItem',name('sep.coast.audio'),'1']],
        [14,['setItem',name('sep.coast.paper'),'1']],
        [16,['setItem',name('aug.coast.paper'),'1']],
        [19,['removeItem',name('sep.coast.paper')]]
      ])
      const trace=[],keys=new Map(),events=[]
      for (const step of ['open',...sequence.split(' ')]) {
        const index=events.length+1
        const line=step.includes(',')?'c '+step.replace(',',' '):step.replace(/^w/,'w ')
        if (line!=='open') {
          assert.ok(!await holdPointer(page,line))
          await act(page,line)
        }
        await wait(180)
        await settle(page)
        const image=String(index).padStart(3,'0')+'.png'
        await page.screenshot({path:join(out,shop+'-'+image),caret:'hide'})
        const state=await page.evaluate(()=>({
          keys:Object.entries(localStorage).sort(),calls:JSON.parse(sessionStorage.getItem('writeTrace')||'[]')
        }))
        if (expected.has(index)) {
          const change=expected.get(index)
          trace.push(change)
          if(change[0]==='removeItem')keys.delete(change[1])
          else keys.set(change[1],change[2])
        }
        assert.deepEqual(state.calls,trace,shop+' '+image+' storage calls')
        assert.deepEqual(state.keys,[...keys].sort(),shop+' '+image+' stored values')
        events.push({index,name:image,line,keys:state.keys})
      }
      assert.equal(events.length,21)
      assert.deepEqual(errors,[])
      await writeFile(join(out,shop+'.json'),JSON.stringify({events,trace}))
      console.log(shop,events.length,trace.length)
    },{},page=>page.addInitScript(observe))
  }
})
