import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {visit,withBrowser,settle} from '../research/browser.mjs'
import {editions,openShop} from '../research/continuity/check.mjs'
import {exercise,evidence,inspect} from '../research/continuity/turn.mjs'

const engines=['chromium','webkit','firefox']
const ledger=await readFile(new URL('../research/continuity/turn.tsv',import.meta.url),'utf8')
const [headers,...lines]=ledger.trimEnd().split('\n')
const columns=headers.split('\t')
const rows=lines.map(line=>Object.fromEntries(line.split('\t').map((value,i)=>[columns[i],value])))
const small={width:320,height:320}

test('the recorded 14 sizes have a separate key and touch visit in each edition and engine',()=>{
  const sizes=new Set(rows.map(r=>r.size))
  assert.equal(sizes.size,14)
  assert.equal(rows.length,252)
  for(const engine of engines)for(const edition of editions)for(const size of sizes){
    const group=rows.filter(r=>r.engine===engine&&r.edition===edition&&r.size===size)
    assert.deepEqual(group.map(r=>r.mode).sort(),['keys','touch'])
  }
  const counts=editions.map(edition=>{
    const group=rows.filter(r=>r.edition===edition)
    const count=(...keys)=>group.filter(r=>keys.every(k=>r[k]==='1')).length
    return [
      count('entryName'),count('chosenArt'),count('backName'),count('backBoth'),
      count('backName','backControl','backPair'),count('frontArt'),count('repeatName'),
      count('keyPath'),group.filter(r=>r.mode==='touch'&&r.steps==='2').length
    ]
  })
  assert.deepEqual(counts,[
    [72,30,42,0,24,34,42,33,21],
    [84,84,84,0,84,84,84,42,0],
    [84,60,84,84,84,54,84,42,33]
  ])
})

test('an open comparison hides the editor, and its own frame can clip the address',async()=>{
  await withBrowser('chromium',b=>openShop(b,'together',{width:1440,height:900},async(page,issues)=>{
    assert.equal((await page.evaluate(inspect)).art,true)
    await page.locator('#verify').click()
    await page.locator('#compare').waitFor()
    const open=await page.evaluate(inspect)
    assert.equal(open.bothNames,true)
    assert.equal(open.price,false)
    assert.equal(open.activePair,true)
    const onstage=await page.locator('#view').boundingBox()
    assert.ok(onstage.y>=0&&onstage.y+onstage.height<900)
    await page.addStyleTag({content:'#compare{max-height:160px;overflow:hidden}'})
    const clipped=await page.evaluate(inspect)
    assert.ok(clipped.addressBox[1]>0&&clipped.addressBox[3]<900)
    assert.equal(clipped.name,false)
    assert.equal(clipped.bothNames,false)
    assert.deepEqual(issues,[])
  }))
})

for(const engine of engines)for(const edition of ['studio','together']){
  test(engine+' '+edition+' flips again without a new tap location and returns to the intended print',async()=>{
    await withBrowser(engine,async browser=>{
      for(const mode of ['keys','touch']){
        const conditions={size:'320x320',edition,mode,engine}
        const row=await openShop(browser,edition,small,(p,issues)=>exercise(p,issues,conditions),
          visit,{hasTouch:mode==='touch'})
        const [labels,line]=evidence([row]).trimEnd().split('\n')
        assert.equal(labels,headers)
        assert.ok(lines.includes(line),line)
        assert.throws(()=>evidence([row,row]))
      }
    })
  })
}

for(const engine of engines)for(const edition of ['studio','together']){
  test(engine+' '+edition+' respects a reading scroll until the next navigation key',async()=>{
    await withBrowser(engine,b=>openShop(b,edition,{width:1440,height:900},async(page,issues)=>{
      const key=k=>page.keyboard.press(k)
      const dual=edition==='together'
      await page.locator('#rename').click()
      await page.locator('[name=first]').fill('반짝반짝빛나는별')
      await page.locator('[name=second]').fill('반짝반짝빛나는달')
      await key('Enter')
      await page.locator('.who').last().click()
      await page.locator('[value=spin]').click()
      await key('ArrowRight')
      for(const step of ['choice','button','reverse','close']){
        if(step!=='choice')await key(step==='button'?'Tab':'Enter')
        await settle(page)
        for(const [width,height] of [[320,320],[844,390],[480,320],[741,820],[320,320]]){
          await page.setViewportSize({width,height})
          await settle(page)
          const s=await page.evaluate(inspect)
          const message=JSON.stringify([step,width,height,s])
          assert.equal(s.choice,'strike',message)
          assert.equal(s.current,1,message)
          assert.ok(s.center&&s.outline,message)
          assert.equal(s.back,step==='reverse',message)
          if(s.back)assert.ok(dual?s.bothNames:s.name,message)
          else if(!dual)assert.ok(s.art,message)
        }
      }
      await page.mouse.move(87,70)
      await page.mouse.wheel(0,-1000)
      await page.waitForFunction(()=>scrollY===0)
      await page.setViewportSize({width:332,height:348})
      await settle(page)
      const away=await page.evaluate(inspect)
      assert.equal(away.scroll,0)
      assert.equal(away.outline,false)
      await key('Shift+Tab')
      await settle(page)
      const back=await page.evaluate(inspect)
      assert.equal(back.focus,'art')
      assert.ok(back.outline&&back.center&&back.sample)
      assert.deepEqual(issues,[])
    }))
  })
}
