// Identify the result without assuming it belongs to the checked options.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {settle} from '../../../research/browser.mjs'
import {cases,kind,same} from '../checks/facts.mjs'
import {choose} from '../checks/observe.mjs'
import {describe} from '../checks/restoration.mjs'
import {curtainNote,pressNote,receive,validateReceipt,digest} from '../checks/receipts.mjs'
import {connect} from '../checks/sites.mjs'
import {guides} from './sync.mjs'
import {open,stamp} from './passage.mjs'

export function identify(pair,file) {
  const txt=new TextDecoder('utf-8',{fatal:true}).decode(file.bytes)
  const {key}=(kind(pair)==='x'?curtainNote:pressNote)(txt)
  return {...validateReceipt(pair,key,file),name:file.name}
}

async function painted(ui) {
  return ui.canvas.evaluate(async c=>{
    const image=c.getContext('2d').getImageData(0,0,c.width,c.height)
    const bytes=await crypto.subtle.digest('SHA-256',image.data)
    return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('')
  })
}

export async function references(browser,source,mode,site) {
  if (!guides[site]) return {}
  const pair=site.slice(1)
  return open(browser,source,mode,async (page,issues)=>{
    const ui=await connect(page,source,pair)
    const lids={}
    for (const {key} of cases.y) {
      await choose(page,ui,pair,key)
      const hash=await painted(ui)
      assert.ok(!lids[hash],'Two jobs look identical on the canvas. Review the reference.')
      lids[hash]=key
    }
    assert.deepEqual(issues,[])
    return {lids}
  })
}

export async function snapshot(page,ui,site,ref) {
  const view=await describe(ui,site.slice(1))
  assert.equal(view.matches.length,1)
  const row={key:view.key,shown:view.matches[0]}
  if (guides[site]) {
    row.readings=view.metrics.checks
    row.first=view.metrics.first
    row.paint=await painted(ui)
    row.art=ref.lids[row.paint]
    assert.ok(row.art,'Unknown lid image')
    row.checked=await ui.guides.isChecked()
    row.lines=await page.locator(guides[site][1]).isVisible()
  } else {
    // The counts and actual positions, eye direction and colors all have to match.
    row.count=view.count
    row.fish=view.fish
    row.art=row.shown
  }
  return row
}

export function agreement(row) {
  return {
    display:same(row.key,row.shown) && same(row.key,row.art),
    guide:row.checked===row.lines,
    file:row.file && same(row.key,row.file.key)
  }
}

export function classification(key,steps) {
  if (same(key,steps.at(-1))) return 'last'
  if (same(key,steps[0])) return 'initial'
  if (steps.some(prev=>same(key,prev))) return 'earlier'
  return 'unvisited'
}

export async function capture(context,id,screen=false) {
  const {page,ui,site,ref,dir,tracker}=context
  const row=await snapshot(page,ui,site,ref)
  const stampAtClick=await stamp(page)
  const file=await receive(tracker,()=>ui.save.click({noWaitAfter:true}))
  await writeFile(join(dir,id+'.txt'),file.bytes,{flag:'wx'})
  const receipt=identify(site.slice(1),file)
  const current=await snapshot(page,ui,site,ref)
  assert.deepEqual(current,row,'Saving changed the observed job')
  const result={id,...row,stamp:stampAtClick,file:receipt}
  if (screen) {
    await settle(page)
    const screenshot=await page.screenshot({animations:'disabled',caret:'hide'})
    await writeFile(join(dir,id+'.png'),screenshot,{flag:'wx'})
    result.screen=digest(screenshot)
  }
  return result
}
