// Compare computed names before sending pointer input. No changes to the submission on disk.
import assert from 'node:assert/strict'
import {mkdtemp, writeFile} from 'node:fs/promises'
import {join, relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder, settle, visit, withBrowser} from '../../../research/browser.mjs'
import {nameSamples} from '../../../research/focus/names.mjs'
import {audit} from '../../../research/signals.mjs'
import {watchDownloads} from '../../../research/downloads.mjs'
import {connect,save,select} from './journey.mjs'
import {run,sides,targets} from './plans.mjs'

async function examine(page,dir,id) {
  const ui=await connect(page,'y1')
  const key=targets('y1').one
  await select(ui,key)
  await page.mouse.move(0,0)
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
  const button=ui.kind==='list'?'#download':'#save'
  const link=page.locator(button)
  const label=await link.getAttribute('aria-label')
  const measure=async phase=>{
    await settle(page)
    await ui.verify(key)
    const [item]=await nameSamples(page,[button])
    const visible=item.fragments.map(x=>x.text).join(' ')
    const shot=await link.screenshot({path:join(dir,id+'-'+phase+'.png')})
    const scan=await audit(page)
    const warning=scan.violations.some(x=>x.id==='label-content-name-mismatch')
    return {item,visible,shot,warning}
  }
  const original=await measure('original')
  const scenarios={original}
  try {
    await link.evaluate(el=>el.removeAttribute('aria-label'))
    scenarios.automatic=await measure('automatic')
    // Keep the action verb for the compact icon + TXT button.
    // The other layout can use its responsive, visible button text.
    const fix=async()=>link.evaluate((el,short)=>{
      if(short)el.setAttribute('aria-label','Download TXT')
      else el.removeAttribute('aria-label')
    },ui.kind==='list')
    await fix()
    scenarios.revised=await measure('revised')
    const revised=scenarios.revised
    assert.ok(revised.item.name.includes(revised.visible))
    assert.ok(revised.item.name.startsWith('Download '))
    assert.deepEqual(revised.item.fragments,original.item.fragments)
    await link.evaluate((el,label)=>el.setAttribute('aria-label',label),label)
    scenarios.restored=await measure('restored')
    assert.deepEqual(scenarios.restored.item,original.item)
    await fix()
    const renamed=page.getByRole('button',{name:revised.item.name,exact:true})
    const files=watchDownloads(page)
    try {
      const file=await save({...ui,save:renamed},key,files)
      revised.file=file.receipt
    } finally {files.close()}
  } finally {
    await link.evaluate((el,label)=>el.setAttribute('aria-label',label),label)
  }
  return Object.fromEntries(Object.entries(scenarios).map(([phase,{shot,...data}])=>
    [phase,{...data,sameButtonPixels:shot.equals(original.shot)}]))
}

async function batch() {
  const dir=await mkdtemp(join(await outputFolder('work/0006'),'names-'))
  console.log(relative(process.cwd(),dir))
  const rows=[]
  await withBrowser('chromium',async browser=>{
    for (const side of sides) for(const width of [320,390,514,515,745,746,768,1440]) {
      const id=side+'-'+width
      const viewport={width,height:width===320?640:width<768?844:900}
      await visit(browser,join(run,side,'out/y1'),viewport,async(page,errors)=>{
        const result=await examine(page,dir,id)
        const row={side,width,...result}
        console.log(id,row.original.visible,Object.values(result).map(v=>[v.item.name,v.warning,v.sameButtonPixels]))
        assert.deepEqual(errors,[])
        rows.push(row)
      },{acceptDownloads:true})
    }
  })
  await writeFile(join(dir,'names.json'),JSON.stringify(rows,null,2)+'\n',{flag:'wx'})
  console.log(rows.length,'comparisons', rows.filter(x=>x.revised.sameButtonPixels).length,'identical button PNGs')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await batch()
