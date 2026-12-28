import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {withBrowser} from '../../../research/browser.mjs'
import {watchDownloads} from '../../../research/downloads.mjs'
import {connect} from '../checks/sites.mjs'
import {choose,state} from '../checks/observe.mjs'
import {receive} from '../checks/receipts.mjs'
import {engines} from '../checks/facts.mjs'
import {sync,arms} from './sync.mjs'
import {paced} from './pending.mjs'
import {sites,workspace,original} from './workspace.mjs'
import {open,listen,travel} from './passage.mjs'
import {agreement,classification,identify} from './jobs.mjs'
import {target} from './return.mjs'
import {navigation,view,sequence,lastEntry,expected} from './verify-return.mjs'

test('all eight sites build for all policies, with the original control unchanged',async()=>{
  for (const site of sites) {
    const base={}
    for (const file of ['main.js','style.css','index.html']) base[file]=await readFile(join(original(site),file),'utf8')
    for (const arm of arms) {
      const data={...base}
      sync(arm)(data,site)
      if (arm==='original') assert.equal(data['main.js'],base['main.js'])
      else assert.equal(data['main.js'].split('pageshow').length,2)
      assert.equal(data['index.html'],base['index.html'])
      assert.equal(data['style.css'],base['style.css'])
      assert.doesNotThrow(()=>new Function(data['main.js']))
    }
  }
})

test('the same partial combination can be intermediate or never visited',()=>{
  const one=['F17','right'], two=['F27','left'], mixed=['F17','left']
  assert.equal(classification(mixed,[one,mixed,two]),'earlier')
  assert.equal(classification(mixed,[one,['F27','right'],two]),'unvisited')
  assert.equal(classification(one,[one,two]),'initial')
  assert.equal(classification(two,[one,two]),'last')
  assert.equal(classification(one,[one,two,one]),'last')
})

test('departing, repeating, and changing have distinct requested values',()=>{
  const original=['F17','right'], middle=['F27','right'], last=['F27','left']
  const r={site:'ay1',steps:[original,middle,last],departure:{checked:true},
    late:{key:original,checked:false},changed:{key:['F18','right'],checked:false}}
  const goal=id=>expected(r,id)
  assert.equal(classification(original,goal('late').steps),'initial')
  assert.equal(classification(original,goal('repeat').steps),'last')
  assert.equal(classification(original,goal('changed').steps),'initial')
  assert.equal(classification(r.changed.key,goal('changed').steps),'last')
  assert.equal(classification(last,goal('final').steps),'earlier')
  assert.deepEqual(['late','repeat','changed','final'].map(id=>goal(id).checked),[true,false,false,false])
  delete r.changed
  assert.equal(classification(original,goal('final').steps),'last')
})

test('retained form, guide, canvas, and TXT may disagree independently',()=>{
  const key=['F27','left'], other=['F17','right']
  const row={key,shown:key,art:key,readings:[32,66,52],first:'right',paint:'x',
    checked:true,lines:true,file:{key}}
  const ref={lids:{x:key,y:other}}
  view('ay1',ref,row)
  assert.throws(()=>view('ay1',ref,{...row,paint:'y'}))
  assert.throws(()=>view('ay1',ref,{...row,paint:undefined,art:undefined}))
  assert.throws(()=>view('ay1',ref,{...row,readings:[32,134,52]}))
  assert.deepEqual(agreement(row),{display:true,guide:true,file:true})
  assert.deepEqual(agreement({...row,art:other}),{display:false,guide:true,file:true})
  assert.deepEqual(agreement({...row,checked:false,file:{key:other}}),{display:true,guide:false,file:false})
})

test('a cache claim needs matching document clock and pageshow',()=>{
  const before={start:1,phase:'complete',returns:[]}
  const after={...before,returns:[true]}
  navigation({before,after,persisted:true})
  navigation({before,after:{...before,start:2,returns:[false]},persisted:false})
  assert.throws(()=>navigation({before,after,persisted:false}))
  assert.throws(()=>navigation({before,after:{...after,start:2},persisted:true}))
  assert.throws(()=>navigation({before,after:{...after,returns:[false]},persisted:true}))
})

test('reject missing and artificial changes in the burst',()=>{
  const changes=Array.from({length:121},(_,ms)=>({ms,trusted:true,value:ms%2?'a':'b'}))
  const sample=()=>sequence({events:{changes,at:200},raw:['a','b']})
  assert.equal(sample(),80)
  changes[20].trusted=false
  assert.throws(sample)
  changes[20].trusted=true
  changes.pop()
  assert.throws(sample)
})

test('the last change also needs the correct site, companion choice and ruler',()=>{
  const correct={site:'ay2',values:['F18','Right'],guides:false}
  function check(saved,after=saved) {
    return lastEntry({site:'ay2',raw:['F17','F18'],events:{saved},trip:{after:{saved:after}}})
  }
  assert.equal(check(correct),true)
  assert.equal(check(null),false)
  assert.equal(check({...correct,values:['F17','Right']}),false)
  for (const diff of [{site:'by2'},{values:['F18','Left']},{guides:true}])
    assert.throws(()=>check({...correct,...diff}))
  assert.throws(()=>check(correct,null))
})

test('a partial job is ignored as a unit and other entry data survives',async()=>{
  await withBrowser('chromium',async browser=>{
    const page=await browser.newPage()
    const data={'main.js':'function render(){} function showGuides(){}'}
    sync('eager')(data,'by1')
    await page.setContent('<input type=radio name=sleeve value=F17 checked><input type=radio name=sleeve value=F27>'+
      '<input type=radio name=edge value=left><input type=radio name=edge value=right checked><input type=checkbox id=guides>')
    await page.evaluate(()=>history.replaceState({note:3,workshop:{site:'by1',values:['F27','missing'],guides:true}},''))
    await page.addScriptTag({content:data['main.js']})
    assert.deepEqual(await page.locator('input:checked').evaluateAll(ns=>ns.map(n=>n.value)),['F17','right'])
    await page.locator('input[value=left]').click()
    assert.deepEqual(await page.evaluate(()=>history.state),{note:3,workshop:{site:'by1',values:['F17','left'],guides:false}})
  })
})

// Exercise an actual new choice while returning, before the delayed script finishes.
// Never let a saved job from departure overwrite this newer edit.
for (const engine of engines) test(engine+' keeps an edit during the pending load',async()=>{
  const {make,finish}=await workspace('editing')
  const records=[]
  await withBrowser(engine,async browser=>{
    for (const site of ['bx1','ay2']) {
      const pair=site.slice(1)
      const folder=await make(site,'flush',paced('flush',true))
      await open(browser,folder,'paused',async(page,issues,gate)=>{
        await listen(page)
        const ui=await connect(page,folder,pair)
        const departure=target(site), edited=departure.with(0,site==='bx1'?'여울':'F18')
        await choose(page,ui,pair,departure)
        const trip=await travel(page,gate,async()=>{
          assert.deepEqual(await ui.read(),departure)
          await ui.option(0,edited[0]).click()
          assert.deepEqual(await ui.read(),edited)
          return edited
        })
        await state(page,ui,pair,edited)
        const tracker=watchDownloads(page)
        try {
          const file=identify(pair,await receive(tracker,()=>ui.save.click()))
          assert.deepEqual(file.key,edited)
          records.push({site,departure,edited,trip,file})
          assert.deepEqual(issues,[])
        } finally {tracker.close()}
      })
    }
    await finish({engine,version:browser.version(),records})
  })
})
