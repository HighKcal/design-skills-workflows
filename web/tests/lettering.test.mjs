import assert from 'node:assert/strict'
import test from 'node:test'
import {withBrowser,settle,visit} from '../research/browser.mjs'
import {openShop} from '../research/continuity/check.mjs'
import {inspect,exercise} from '../research/continuity/turn.mjs'
import {enterNames} from '../research/surface/stars.mjs'
import {compareLayers} from '../research/surface/layers.mjs'
import {minimum,inspectPaper,people} from '../research/surface/lettering.mjs'

test('measure common ink, not common boxes, and keep weak evidence open',async()=>{
  await withBrowser('chromium',async b=>{
    const p=await b.newPage({viewport:{width:240,height:160}})
    await p.setContent(`<style>
      div {position:absolute;left:12px;top:14px;width:100px;height:100px}
      i {position:absolute;width:20px;height:10px;background:#000}
      #right i {left:15px}
    </style>
    <div id="left"><i></i></div><div id="right"><i></i></div>`)
    const read=()=>compareLayers(p,{first:'#left',second:'#right'},[['first','second']])
    const report=await read()
    assert.deepEqual(report.counts,{first:[200,200],second:[200,200]})
    assert.deepEqual(report.pairs[0],{labels:['first','second'],common:[50,50],bounds:[27,14,31,23]})
    await p.addStyleTag({content:'#right i {left:30px}'})
    assert.deepEqual((await read()).pairs[0].common,[0,0])
    await p.addStyleTag({content:'#right i {left:15px;background:#ccc}'})
    assert.deepEqual((await read()).pairs[0].common,[50,null])
    await p.addStyleTag({content:'#right i {background:white}'})
    assert.deepEqual((await read()).pairs[0].common,[null,null])
    await assert.rejects(compareLayers(p,{first:'#left',second:'i'},[['first','second']]),/Overlapping selectors/)
    await assert.rejects(compareLayers(p,{first:'#left',second:'#none'},[['first','second']]),/Missing layer/)
  })
})

test('a changing background invalidates the two masks',async()=>{
  await withBrowser('chromium',async b=>{
    const page=await b.newPage({viewport:{width:120,height:120}})
    await page.setContent('<p>별</p><b>달</b>')
    const report=await compareLayers(page,{star:'p',moon:'b'},[['star','moon']],async key=>{
      if(key==='blank')await page.evaluate(()=>{document.body.style.background='#dedede'})
    })
    assert.ok(report.moved>0)
    assert.deepEqual(report.pairs[0].common,[null,null])
  })
})

test('minimum 20 distinguishes the original letterpress stamp from both revised layouts',async()=>{
  await minimum(20,async browser=>{
    for(const edition of ['index','studio','together'])await openShop(browser,edition,{width:320,height:390},async(page,issues)=>{
      const row=await inspectPaper(page,edition)
      assert.equal(row.readings.moved,0)
      assert.ok(row.centred.paper.inside)
      if(edition==='index'){
        const result=row.readings.pairs.find(p=>p.labels.join('/')==='stamp/label')
        assert.ok(result.common[1]>0)
      }else{
        assert.equal(row.start.extraWidth,0)
        assert.ok(row.start.name.inside)
        for(const {common} of row.readings.pairs)assert.equal(common[0],0)
        assert.equal(row.split.changed,0)
        assert.equal(row.restored.changed,0)
        assert.deepEqual(row.last.pairs[0].common,[0,0])
      }
      assert.deepEqual(issues,[])
    })
  })
})

test('minimum 24 leaves the address and return control visible as the window changes',async()=>{
  const sizes=[[320,320],[365,390],[390,415],[320,500],[500,489],[620,320],[1440,499]]
  await minimum(24,async b=>{
    for(const edition of ['studio','together']){
      await openShop(b,edition,{width:375,height:667},async(page,issues)=>{
        await page.locator('#rename').click()
        assert.ok(await enterNames(page,people))
        await page.locator('.who').last().click()
        await page.locator('[value=spin]').click()
        for(const key of ['ArrowRight','Tab','Enter'])await page.keyboard.press(key)
        for(const [width,height] of sizes){
          await page.setViewportSize({width,height})
          await settle(page)
          const state=await page.evaluate(inspect)
          const context=JSON.stringify([edition,width,height,state])
          assert.ok(state.back&&state.name&&state.command&&state.center&&state.outline,context)
          assert.equal(state.person,people[1])
          assert.equal(state.choice,'strike')
          assert.equal(state.overflow,false)
          if(edition==='together'){
            assert.equal(state.bothNames,true,context)
            assert.equal(await page.locator('#compare').evaluate(d=>d.scrollHeight-d.clientHeight),0,context)
          }
        }
        assert.deepEqual(issues,[])
      })
    }
  })
})

test('closing a comparison does not put the next command under a repeated tap',async()=>{
  for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async browser=>{
    const edition='together',size='375x667'
    await openShop(browser,edition,{width:375,height:667},async(page,issues)=>{
      // Keep the secondary action on its own row even when both could fit.
      await page.addStyleTag({content:'.buy #view {flex-basis:100%}'})
      await exercise(page,issues,{size,engine,edition,mode:'touch'})
    },visit,{hasTouch:true})
  })
})
