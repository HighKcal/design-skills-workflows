// Capture all four paper planners again. Never read an old pair or change its views.
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,screens,settle,visit,withBrowser} from '../../browser.mjs'
import {digest} from '../../observe.mjs'
import {watchDownloads} from '../../downloads.mjs'
import {spread} from '../../spread.mjs'
import {run,targets} from '../../../runs/0006/checks/plans.mjs'
import {connect,expose,save,select,visiblePoint} from '../../../runs/0006/checks/journey.mjs'
import {decode} from '../../../runs/0006/checks/retrace.mjs'
import {times} from '../at-save/positions.mjs'
import {agenda,versions} from './design.mjs'

const read=path=>readFile(path,'utf8')
const put=(path,text)=>writeFile(path,text,{flag:'wx'})
const json=x=>JSON.stringify(x,null,2)+'\n'
const sessions=['09:20','11:40','14:10']

async function render(browser,site,mode,order,rows) {
  const [n,side]=site,pair='y'+n
  const dir=join(run,order[side==='A'?0:1],'out',pair)
  const mobile=!mode.startsWith('w')
  const session=sessions[mobile?1:Number(mode[1])]
  const initial=targets(pair).one
  const key=[initial[0],session]
  const viewport=screens[mobile?1:0]
  const observation=mode.startsWith('e')?rows[Number(mode[1])-1]:null
  const y=observation?times(observation).explain:0
  let result,files
  try{
    await visit(browser,dir,viewport,async(page,issues)=>{
      const ui=await connect(page,pair)
      await select(ui,initial)
      if(session!==initial[1])await select(ui,key)
      const start=await expose(ui.save)
      assert.equal(start.scroll,0)
      await page.mouse.move(1,1)
      if(y)await page.evaluate(top=>window.scrollTo({top,behavior:'instant'}),y)
      await settle(page)
      const confirm=async()=>{
        await ui.verify(key)
        assert.equal(await page.evaluate(()=>scrollY),y)
      }
      await confirm()
      const bytes=await page.screenshot()
      await confirm()
      // Reading at the benches can be a scroll away from the download.
      const saveAt=await expose(ui.save)
      await visiblePoint(ui.save)
      const {receipt}=await save(ui,key,files)
      assert.deepEqual(issues,[])
      if(session==='11:40')for(const row of rows)assert.equal(row.hashes[0],receipt.sha256)
      if(session==='14:10')for(const row of rows)assert.equal(row.hashes[1],receipt.sha256)
      result={bytes,info:{key,width:viewport.width,y,from:observation?.id??null,
        saveAt:saveAt.scroll,receipt:receipt.sha256,screen:digest(bytes)}}
    },{acceptDownloads:true},page=>{files=watchDownloads(page)})
  }finally{files?.close()}
  return result
}

export async function prepare(){
  const state=JSON.parse(await read(join(run,'state.json')))
  assert.equal(state.stage,'closed')
  assert.deepEqual(state.order,['before','after'])
  const recipes=decode(await read(join(run,'paths.tsv')))
  const shots=new Map(),visits={},pairs={},plan=await agenda()
  const dir=await mkdtemp(join(await outputFolder('work/continuity'),'placement-'))
  console.log(relative(process.cwd(),dir))
  await withBrowser('chromium',async browser=>{
    const canvas=await browser.newPage({deviceScaleFactor:1})
    for(const site of versions){
      const [n,side]=site
      const small=recipes.filter(r=>r.pair==='y'+n&&r.side===side&&r.width===390)
      const wide=recipes.filter(r=>r.pair==='y'+n&&r.side===side&&r.width===1440)
      assert.equal(small.length,2)
      assert.equal(wide.length,2)
      // Within a site e1 is the lower visit id. The first exposure schedule
      // reversed the visit turn in some cells. Keep those actual ids.
      for(const mode of ['w0','w1','w2','m','e1','e2']){
        const {bytes,info}=await render(browser,site,mode,state.order,mode[0]==='w'?wide:small)
        visits[site+mode]=info
        shots.set(site+mode,bytes)
        if(mode==='w1'||mode==='w2'){
          const [a,b]=await spread(canvas,[bytes,bytes])
          assert.ok(a.equals(b))
          shots.set(site+'d'+mode[1],a)
        }
      }
      console.log(site,'six captures')
    }
    for(const row of plan){
      if(row.mode==='one')continue
      const label=row.n+row.sequence
      if(pairs[label])continue
      const keys=[...row.sequence].map(s=>row.n+s)
      const [left,right,sheet]=await spread(canvas,keys.map(k=>shots.get(k+'w1')))
      assert.ok(left.equals(shots.get(keys[0]+'d1')))
      assert.ok(right.equals(shots.get(keys[1]+'d1')))
      shots.set(label,sheet)
      pairs[label]=digest(sheet)
    }
    await canvas.close()
  })
  const hashes=Object.fromEntries([...shots].map(([key,data])=>[key,digest(data)]))
  assert.equal(Object.keys(hashes).length,40)
  const index=[]
  for(const {id,key,mode,n,sequence,questions} of plan){
    const name=mode==='one'?key:n+sequence
    const folder=await outputFolder(relative(process.cwd(),join(dir,id)))
    const sheet=questions.map(question=>({question,files:{'view.png':hashes[name]}}))
    await put(join(folder,'view.png'),shots.get(name))
    await put(join(folder,'show.json'),json(sheet))
    index.push([id,key,hashes[name],digest(json(sheet))])
  }
  await put(join(dir,'material.json'),json({visits,hashes,index}))
  console.log(index.length,'packets',digest(json({visits,hashes,index})))
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await prepare()
