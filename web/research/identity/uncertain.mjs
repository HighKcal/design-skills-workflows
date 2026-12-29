// Focused follow-up for axe's undecided text contrast on the three bookshops.
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,withBrowser,settle,visit} from '../browser.mjs'
import {audit} from '../signals.mjs'
import {shops,pages} from './scenes.mjs'
import {inspectBackground} from './backdrop.mjs'

export async function inconclusive(page) {
  const {incomplete,violations}=await audit(page)
  const filter=rules=>rules.find(r=>r.id==='color-contrast')?.targets??[]
  const pending=filter(incomplete)
  if (!pending.length) return {pending:[],fail:filter(violations)}
  const nodes=await page.evaluate(async()=>{
    const result=await window.axe.run(document,{runOnly:['color-contrast']})
    return result.incomplete.flatMap(rule=>rule.nodes.map(n=>({
      target:n.target,reason:n.any[0]?.data?.messageKey,
      expected:n.any[0]?.data?.expectedContrastRatio
    })))
  })
  assert.deepEqual(nodes.map(n=>n.target),pending)
  assert.ok(nodes.every(n=>n.reason&&n.target.length===1&&typeof n.target[0]==='string'))
  return {pending:nodes,fail:filter(violations)}
}

// Change only the text color for a deliberately low-contrast example.
// Use the same three phrases, at two widths, in each engine.
export const controls={
  binding:['book&book=coast&edition=audio','.link[href="?shop=binding&view=all"]','#dad5ca'],
  jong:['book&book=coast&edition=audio','.local','#dfcb73'],
  midnight:['home','.deck','#374957']
}

async function lowerContrast(page,shop,view) {
  const [scene,selector,low]=controls[shop]
  if (view!==scene)return
  const first=await page.screenshot({fullPage:true})
  const style=await page.addStyleTag({content:selector+'{color:'+low+'!important}'})
  let result
  try {
    await settle(page)
    const report=await page.evaluate(async sel=>{
      const report=await window.axe.run(document,{runOnly:['color-contrast']})
      return ['violations','incomplete','passes'].filter(group=>
        report[group].some(rule=>rule.nodes.some(n=>n.target.length===1&&n.target[0]===sel)))
    },selector)
    const {rows:[row]}=await inspectBackground(page,[selector])
    assert.equal(report.length,1)
    assert.equal(row.fg&&'#'+row.fg.map(n=>n.toString(16).padStart(2,'0')).join(''),low)
    assert.ok(row.minimum!==null&&row.minimum<3)
    result={report:report[0],...row}
  } finally {await style.evaluate(el=>el.remove())}
  await settle(page)
  assert.ok(first.equals(await page.screenshot({fullPage:true})),'Failed to restore control')
  return result
}

export async function probe(engine,dir='research/identity/shelf') {
  const out=await mkdtemp(join(await outputFolder('work/continuity'),'ink-'))
  console.log(relative(process.cwd(),out))
  const rows=[]
  await withBrowser(engine,async browser=>{
    await visit(browser,dir,{width:390,height:844},async(page,issues)=>{
      for (const shop of shops) for (const view of pages) for (const width of [390,1440]){
        await page.setViewportSize({width,height:width===390?844:900})
        await page.goto(new URL('?shop='+shop+'&view='+view,page.url()).href)
        await settle(page)
        const {pending,fail}=await inconclusive(page)
        const scene={shop,view,width,fail,targets:[]}
        rows.push(scene)
        scene.control=await lowerContrast(page,shop,view)
        if (!pending.length)continue
        const evidence=await inspectBackground(page,pending.map(n=>n.target[0]))
        scene.stable=evidence.stable
        scene.image=`scene-${rows.length}.png`
        await writeFile(join(out,scene.image),evidence.before)
        if(!scene.stable)await writeFile(join(out,'restored-'+scene.image),evidence.restored)
        scene.targets=evidence.rows.map((data,i)=>{
          const {reason,expected}=pending[i]
          assert.ok(['3:1','4.5:1'].includes(expected))
          return {reason,expected,...data}
        })
      }
      assert.deepEqual(issues,[])
    })
  })
  await writeFile(join(out,'ink.json'),JSON.stringify({engine,rows}))
  const examined=rows.flatMap(r=>r.targets)
  const estimates=examined.filter(t=>t.minimum!==null)
  console.log({engine,scenes:rows.length,failed:rows.filter(r=>r.fail.length).length,
    pending:rows.filter(r=>r.targets.length).length,targets:examined.length,
    controlReports:rows.flatMap(r=>r.control?[r.control.report]:[]),
    estimates:estimates.length,below:estimates.filter(t=>t.minimum<parseFloat(t.expected)).length})
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  await probe(process.argv[2]??'chromium',process.argv[3])
