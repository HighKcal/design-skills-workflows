// Do the bookshop observations survive a second, isolated scan?
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,withBrowser,settle,visit} from '../browser.mjs'
import {shops,pages} from './scenes.mjs'
import {inconclusive,controls} from './uncertain.mjs'
import {inspectBackground} from './backdrop.mjs'
import {inspectStrokes} from './strokes.mjs'
import {inspectPhrase} from './phrase.mjs'

export async function recheck(engine,phrase=false) {
  const inspect=phrase?inspectPhrase:inspectStrokes
  const out=await mkdtemp(join(await outputFolder('work/continuity'),phrase?'phrase-':'strokes-'))
  console.log(relative(process.cwd(),out),engine)
  const rows=[]
  await withBrowser(engine,async browser=>{
    await visit(browser,'research/identity/shelf',{width:390,height:844},async(page,issues)=>{
      for (const shop of shops) for(const view of pages) for (const width of [390,1440]) {
        await page.setViewportSize({width,height:width===390?844:900})
        await page.goto(new URL('?shop='+shop+'&view='+view,page.url()).href)
        await settle(page)
        const {pending,fail}=await inconclusive(page)
        const entry={shop,view,width,fail,targets:[]}
        const [scene,selector,color]=controls[shop]
        if (view===scene) {
          const style=await page.addStyleTag({content:selector+'{color:'+color+'!important}'})
          try {entry.control=(await inspect(page,selector)).report}
          finally {await style.evaluate(el=>el.remove());await settle(page)}
        }
        if (pending.length) {
          const {rows:batch}=await inspectBackground(page,pending.map(n=>n.target[0]))
          for(const {selector,minimum,label,fg} of batch) {
            const {report}=await inspect(page,selector)
            assert.equal(report.label,label)
            assert.deepEqual(report.fg,fg)
            entry.targets.push({batch:minimum,...report})
          }
        }
        assert.deepEqual(issues,[])
        rows.push(entry)
        await writeFile(join(out,'visit-'+rows.length+'.json'),JSON.stringify(entry)+'\n',{flag:'wx'})
        console.log(rows.length,shop,view,width,entry.targets.length,entry.targets.filter(x=>x.local===null).length)
      }
    })
  })
  const all=rows.flatMap(r=>r.targets)
  const both=all.filter(t=>t.batch!==null&&t.local!==null)
  console.log({engine,targets:all.length,both:both.length,changes:both.filter(t=>t.local!==t.batch).length,
    controls:rows.filter(r=>r.control).map(r=>r.control.local)})
  if(phrase){
    const samples=all.filter(t=>t.phrase.minimum!==null)
    console.log({whole:samples.length,recovered:samples.filter(t=>t.local===null).length,
      controls:rows.filter(r=>r.control).map(r=>r.control.phrase.minimum)})
  }
  await writeFile(join(out,'summary.json'),JSON.stringify({engine,rows})+'\n',{flag:'wx'})
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await recheck(process.argv[2]??'chromium',process.argv[3]==='--phrase')
