// Reconstruct the registered shot and the last visible positions before
// the explanation and the first download. Preserve the original W6 material.
import assert from 'node:assert/strict'
import {mkdtemp, readFile, writeFile} from 'node:fs/promises'
import {join, relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder, screens, settle, visit, withBrowser} from '../../browser.mjs'
import {watchDownloads} from '../../downloads.mjs'
import {activate, connect, expose, save, select, visiblePoint} from '../../../runs/0006/checks/journey.mjs'
import {run, targets} from '../../../runs/0006/checks/plans.mjs'
import {decode} from '../../../runs/0006/checks/retrace.mjs'

export function times(recipe) {
  const {ys,save:[first,second],plan,change}=recipe
  const steps=plan.concat(change)
  for(const i of [first,second])assert.match(steps[i-1],/^c \d+ \d+$/)
  // Frame 1 precedes input 1. Answering produces no new action or scroll.
  return {explain:ys[plan.length],take:ys[first-1],next:ys[second-1]}
}

export function together(bounds,height,max) {
  assert.ok(bounds.length && Number.isInteger(height) && Number.isInteger(max) && height>0 && max>=0)
  let lo=0,hi=max
  for(const {top,bottom} of bounds){
    assert.ok(Number.isFinite(top)&&Number.isFinite(bottom)&&bottom>top)
    lo=Math.max(lo,Math.ceil(bottom-height))
    hi=Math.min(hi,Math.floor(top))
  }
  return lo<=hi?[lo,hi]:null
}

function measure(button, pair) {
  const flow={}
  const rect=(key,rects)=>{
    if(!rects.length||rects.some(r=>r.left<0||r.right>innerWidth||r.width<=0||r.height<=0))throw Error('No usable range for '+key)
    flow[key]={top:Math.min(...rects.map(r=>r.top))+scrollY,bottom:Math.max(...rects.map(r=>r.bottom))+scrollY}
  }
  function spans(key,...nodes){
    const rects=[]
    for(const el of nodes) {
      const it=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
      for(let node=it.nextNode();node;node=it.nextNode()){
        if(!node.textContent.trim()||node.parentElement.closest('svg,[hidden]'))continue
        // Hidden unit words in the W6 sources have real text ranges.
        const clipped=node.parentElement.closest('.sr-only,.visually-hidden,.reader,.sr')
        if(clipped&&getComputedStyle(clipped).clipPath==='inset(50%)')continue
        const r=document.createRange()
        r.selectNodeContents(node)
        rects.push(...[...r.getClientRects()].filter(b=>b.width&&b.height))
      }
    }
    rect(key,rects)
  }
  const by=selector=>{
    const elements=document.querySelectorAll(selector)
    if(elements.length!==1)throw Error('Expected one '+selector)
    return elements[0]
  }
  const bar=button.closest('.export')
  const fixed=bar && getComputedStyle(bar).position==='fixed'
  const height=fixed?Math.floor(bar.getBoundingClientRect().top):innerHeight
  if(!fixed)rect('save',[button.getBoundingClientRect()])
  if(pair.startsWith('y')){
    const pulls=by('#pulls,#drawers').children
    const drops=by('#drops,#benches').children
    spans('peacock',pulls[0])
    spans('curl',pulls[2])
    spans('bench',drops[0].querySelector('h3'),drops[0].querySelector('.tutor'))
    const rows=drops[0].querySelector('ul').children
    spans('six',rows[0])
    spans('fourteen',rows[1])
    spans('route',...drops)
  }else{
    if(pair==='x1'){
      spans('meeting',by('#gathering,.meet-at'),by('#marker,.lamp-name'))
      spans('shows',by('#shows,.stops'))
    }else{
      const ticket=document.querySelector('#summary')
      spans('meeting',by(ticket?'.meet':'#meet'))
      spans('shows',by(ticket?'#summary ol':'#schedule'))
      if(!ticket)spans('captions',by('.shows'))
    }
  }
  const max=document.documentElement.scrollHeight-innerHeight
  return {flow,height,max,fixed:Boolean(fixed)}
}

export function groups({flow,height,max,fixed}) {
  const set='shows' in flow?{plan:['meeting','shows']}:
    {A31:['peacock','bench','six'],A33:['curl','bench','fourteen'],route:['route']}
  const box=names=>together(names.map(k=>flow[k]),height,max)
  return Object.fromEntries(Object.entries(set).map(([k,keys])=>[k,
    {read:box(keys),withSave:box(fixed?keys:[...keys,'save'])}]))
}

export const includes=(range,y)=>range!==null && y>=range[0] && y<=range[1]

// Count visits, not distinct layouts. An interval alone makes no claim
// about whether somebody looked at, understood, or even saw the words.
export function summarize(records,width){
  const samples=records.filter(r=>r.name.endsWith('-'+width))
  const counts={},changes={visits:0,explainTake:0,firstTake:0,takeNext:0}
  for(const {first,ranges,samples:rows} of samples)for(const {explain,take,next} of rows){
    changes.visits++
    changes.explainTake+=Number(explain!==take)
    changes.firstTake+=Number(first!==take)
    changes.takeNext+=Number(take!==next)
    for(const [name,{read,withSave}] of Object.entries(ranges)){
      const c=counts[name]??={visits:0,first:0,explain:0,take:0,possible:0}
      c.visits++
      c.first+=Number(includes(withSave,first))
      c.explain+=Number(includes(read,explain))
      c.take+=Number(includes(withSave,take))
      c.possible+=Number(withSave!==null)
    }
  }
  return {changes,counts}
}

async function examine(browser,root,rows,order) {
  const {pair,side,width}=rows[0]
  const name=pair+side+'-'+width
  assert.equal(rows.length,2)
  const folder=join(run,order[side==='A'?0:1],'out',pair)
  const goal=targets(pair).one
  const size=screens.find(s=>s.width===width)
  assert.ok(size)
  let record,files
  try{
    await visit(browser,folder,size,async(page,errors)=>{
      const ui=await connect(page,pair)
      if(ui.start)await activate(ui.start)
      await select(ui,goal)
      const first=(await expose(ui.save)).scroll
      await page.mouse.move(1,1)
      await settle(page)
      const layout=await ui.save.evaluate(measure,pair)
      const ranges=groups(layout)
      const samples=rows.map(r=>({id:r.id,...times(r)}))
      const ys=new Set([first,...samples.flatMap(s=>[s.explain,s.take])])
      for(const interval of Object.values(ranges))for(const range of Object.values(interval)){
        if(range)for(const y of range)ys.add(y)
      }
      const shots=[]
      for(const y of ys){
        await page.evaluate(top=>window.scrollTo({top,behavior:'instant'}),y)
        await settle(page)
        assert.equal(await page.evaluate(()=>scrollY),y)
        await ui.verify(goal)
        assert.deepEqual(await ui.save.evaluate(measure,pair),layout)
        const fits=Object.entries(layout.flow).filter(([,r])=>r.top>=y&&r.bottom<=y+layout.height).map(([k])=>k)
        if(layout.fixed||fits.includes('save'))await visiblePoint(ui.save)
        const shot=name+'-'+y+'.png'
        await page.screenshot({path:join(root,shot)})
        shots.push({y,shot,fits})
      }
      // Finish capturing before a click gives the download link an outline.
      for(const row of rows){
        const y=times(row).take
        await page.evaluate(top=>window.scrollTo({top,behavior:'instant'}),y)
        await settle(page)
        assert.equal(await page.evaluate(()=>scrollY),y)
        await visiblePoint(ui.save)
        const step=[...row.plan,...row.change][row.save[0]-1]
        const [,x,clickY]=step.split(' ').map(Number)
        assert.ok(await ui.save.evaluate((el,[x,y])=>el.contains(document.elementFromPoint(x,y)),[x,clickY]))
        const {receipt}=await save(ui,goal,files,()=>page.mouse.click(x,clickY))
        assert.equal(receipt.sha256,row.hashes[0])
        assert.equal(await page.evaluate(()=>scrollY),y)
        samples.find(s=>s.id===row.id).hash=receipt.sha256
      }
      record={name,first,samples,layout,ranges,shots}
      assert.deepEqual(errors,[])
    },{acceptDownloads:true},page=>{files=watchDownloads(page)})
  }finally{files?.close()}
  return record
}

async function main() {
  const state=JSON.parse(await readFile(join(run,'state.json'),'utf8'))
  assert.equal(state.stage,'closed')
  const recipes=decode(await readFile(join(run,'paths.tsv'),'utf8'))
  const root=await mkdtemp(join(await outputFolder('work/continuity'),'save-'))
  console.log(relative(process.cwd(),root))
  const groups=Object.groupBy(recipes,row=>[row.pair,row.side,row.width].join(' '))
  const results=[]
  await withBrowser('chromium',async browser=>{
    for(const rows of Object.values(groups)){
      const entry=await examine(browser,root,rows,state.order)
      results.push(entry)
      console.log(entry.name,entry.first,entry.samples.map(s=>s.explain+'/'+s.take))
    }
  })
  assert.equal(results.length,16)
  for(const w of [390,1440])console.log(w,summarize(results,w))
  await writeFile(join(root,'positions.json'),JSON.stringify(results,null,2)+'\n',{flag:'wx'})
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
