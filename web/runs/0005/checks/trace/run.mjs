// From web/: ./with-env node runs/0005/checks/trace/run.mjs
import assert from 'node:assert/strict'
import {readFile, writeFile, mkdtemp} from 'node:fs/promises'
import {outputFolder, screens, withBrowser} from '../../../../research/browser.mjs'
import {draw} from './draw.mjs'
import {screenshotReader} from './pixels.mjs'

const out = await mkdtemp((await outputFolder('work/0005'))+'/trace-')
console.log('Samples', out.slice(process.cwd().length + 1))
const {sleeves,joining_edges} = JSON.parse(await readFile('runs/0005/frozen/bench/y/facts.json','utf8'))
const trials = ['solid','ring','svg-ring','tiny','thumbnail','copy','half-turn','wrong-edge','quarter','missing','offset','dashes']
const results = []
// Explicit screenshot boxes. For a new site annotate its visible veneer edges manually.
function frame(width){
  if(width===1440) return {single:[60,130,400,560],lid:[540,130,800,560]}
  if(width===768) return {single:[34,96,200,280],lid:[310,96,400,280]}
  if(width===390) return {single:[145,55,100,140],lid:[15,260,360,252]}
  return {single:[120,42,80,112],lid:[20,220,280,196]}
}
await withBrowser('chromium',async browser=>{
  const context=await browser.newContext({deviceScaleFactor:1,offline:true})
  const page=await context.newPage(), measure=await screenshotReader(context)
  await page.setContent('<style>body{margin:0}canvas:not([hidden]){display:block}</style><canvas></canvas>')
  console.log(browser.version(), 'DPR 1')
  for(const viewport of screens){
    const width=viewport.width, boxes=frame(width)
    await page.setViewportSize(viewport)
    for(const trial of trials)for(const sleeve of sleeves)for(const edge of joining_edges){
      const save=sleeve.id==='F18' && edge==='right'
      await page.evaluate(draw,{sleeve,edge,trial,boxes})
      const png=await page.screenshot()
      const m=await measure({png,boxes,sleeve,edge,save})
      if(save) {
        const key=out+'/'+width+'-'+trial
        await writeFile(key+'.png',png)
        await writeFile(key+'-marks.png',Buffer.from(m.overlay,'base64'))
        delete m.overlay
      }
      results.push({width,trial,sleeve:sleeve.id,edge,...m})
    }
    console.log(width,'complete')
  }
  await context.close()
})
await writeFile(out+'/readings.json',JSON.stringify(results,null,2)+'\n')
const maxError=(rows,a,b)=>Math.max(...rows.flatMap(m=>m.mmError.slice(a,b).map(Math.abs))).toFixed(2)
const range=arr=>[Math.min(...arr),Math.max(...arr)].map(v=>v.toFixed(1)).join('–')
console.log('width trial N all-dark exact-mirror max-single-mm max-band-mm max-middle-mm min-knot-contrast-range')
for(const viewport of screens)for(const trial of trials){
  const rows=results.filter(r=>r.width===viewport.width && r.trial===trial)
  if(rows.length!==8 || rows.some(m=>m.mmError.length!==15 || m.contrast.length!==3 || m.count!==12 || m.mmError.includes(null) || m.contrast.includes(null))) throw Error('missing samples')
  console.log(viewport.width,trial,rows.length,rows.filter(m=>m.dark===12).length,
    rows.filter(m=>m.unequal===0).length,maxError(rows,0,5),maxError(rows,5),Math.max(...rows.flatMap(m=>[Math.abs(m.mmError[7]),Math.abs(m.mmError[12])])).toFixed(2),
    range(rows.map(m=>Math.min(...m.contrast.slice(1)))))
}

// Regression assertions compare our own synthetic controls only.
for(const base of results.filter(m=>m.trial==='solid')){
  const other=(trial,edge=base.edge)=>results.find(r=>r.width===base.width &&
    r.sleeve===base.sleeve && r.edge===edge && r.trial===trial)
  const worst=(m,from=5,to=15)=>Math.max(...m.mmError.slice(from,to).map(Math.abs))
  assert(base.unequal>0)
  assert.equal(other('wrong-edge',base.edge==='left'?'right':'left').unequal,base.unequal)
  assert(other('svg-ring').dark < base.count)
  assert.equal(other('dashes').dark,base.count)
  assert.deepEqual(other('missing').contrast,other('offset').contrast)
  assert(worst(other('thumbnail'),0,5)>worst(base,0,5))
  for(const trial of ['copy','half-turn','wrong-edge','quarter'])
    assert(worst(other(trial))>worst(base),trial)
}
console.log(results.length, 'synthetic screenshots checked')
