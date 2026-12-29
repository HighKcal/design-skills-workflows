import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {settle,visit,withBrowser} from '../research/browser.mjs'
import {visibleContrast} from '../research/solid-contrast.mjs'
import {visitFile} from '../research/local-file.mjs'
import {watchDownloads} from '../research/downloads.mjs'
import {studio,names,original,inks,samples,inspect,assertStudio,takeSheet} from '../research/surface/glazing.mjs'

const tall={width:390,height:844}, wide={width:1440,height:900}
const short={width:844,height:390}
const edges=[[200,12,3],[12,204,1],[389,195,5],[391,452,11],[10,397,10],[200,184,0]]
const touch=(page,i)=>page.locator('.paints label').nth(i).tap()

test('edits have a finite undo stack and browsing preserves its future',async()=>{
  const script=await readFile(studio+'/recipe.js','utf8')
  const setup=runInNewContext(script+'\nrecipe')
  const {valid,initial,update,paint}=setup({panels:original.map(color=>({color})),palette:inks})
  const blank=initial()
  const changed=update(blank,'apply',3)
  const hidden=update(changed,'undo')
  let here=update(update(hidden,'choose',8),'bench',true)
  assert.equal(update(here,'apply',8),here)
  assert.equal(update(here,'reset'),here)
  assert.deepEqual([...paint(here)],original)
  const replay=update(here,'redo')
  assert.equal(replay.part,0)
  assert.equal(replay.bench,true)
  assert.equal(paint(replay)[0],3)
  const branch=update(here,'apply',11)
  assert.equal(update(branch,'redo'),branch)
  assert.deepEqual([...paint(blank)],original)
  assert.deepEqual([...paint(branch)],original.with(8,11))
  assert.equal(update(branch,'prev').part,7)
  assert.equal(update(blank,'prev').part,11)
  for (const off of [{part:-1},{at:2},{steps:[{colors:original.slice(1),part:0}]},
    {steps:[{colors:original.with(0,12),part:0}]},{steps:[]},{bench:1}]){
    assert.ok(!valid({...blank,...off}))
  }
  for(let i=0;i<120;i++)here=update(here,'apply',i%12)
  assert.ok(valid(here))
  assert.equal(here.at,100)
  assert.equal(here.steps.length,101)
  for(let i=0;i<100;i++)here=update(here,'undo')
  assert.equal(paint(here)[8],19%12)
  assert.equal(update(here,'undo'),here)
})

// Use natural points on each path. A curved ribbon need not cross the centre of its box.
async function point(page,[x,y]){
  const p=await page.locator('#pieces').evaluate((el,[x,y])=>{
    const r=el.getBoundingClientRect()
    const pt=[r.x+x*r.width/400,r.y+y*r.height/460]
    const hit=document.elementFromPoint(...pt)
    if(!hit || !(el.contains(hit)||hit.matches('.dot')))throw Error('Obscured pane '+[x,y])
    return pt
  },[x,y])
  await page.touchscreen.tap(...p)
}

async function panes(page,issues){
  const watch=watchDownloads(page,{maxBytes:8*1024*1024})
  const current=async()=>{await settle(page);return inspect(page)}
  const start=await current()
  assertStudio(start,original,0,false)
  for (const [x,y,i] of [...edges,...samples.map(([x,y],i)=>[x,y,i])]) {
    await point(page,[x,y])
    const got=await inspect(page)
    assertStudio(got,original,i,false)
    assert.ok(!got.undo&&!got.redo)
  }
  await touch(page,0)
  const painted=original.with(11,0)
  assertStudio(await current(),painted,11,false)
  await page.locator('#next').tap()
  await touch(page,11)
  const exchanged=painted.with(0,11)
  const night=await current()
  assertStudio(night,exchanged,0,false)
  assert.deepEqual(night.art.slice(1,-1),start.art.slice(1,-1))
  for(const i of [0,11])assert.notDeepEqual(night.art[i],start.art[i])
  const first=await takeSheet(page,watch,exchanged,{list:true})
  for(const before of [false,true]){
    if(before)await page.locator('#undo').tap()
    await page.setViewportSize(wide)
    await settle(page)
    if(!before)await page.locator('#undo').tap()
    await page.locator('#pick').tap()
    await page.locator('#names button').nth(2).tap()
    await touch(page,3)
    await page.locator('#help').tap()
    await page.keyboard.press('Escape')
    assertStudio(await current(),painted,2,false)
    await page.setViewportSize(tall)
    assert.ok((await current()).redo)
    await page.locator('#redo').tap()
    const final=await current()
    assertStudio(final,exchanged,0,false)
    assert.deepEqual(final.art,night.art)
    const next=await takeSheet(page,watch,exchanged)
    assert.ok(next.bytes.equals(first.bytes))
  }
  await page.locator('#bench').tap()
  await page.locator('#all button').nth(4).tap()
  assertStudio(await current(),exchanged,4,true)
  await page.locator('#reset').tap()
  const restored=await current()
  assertStudio(restored,original,4,true)
  const fresh=await takeSheet(page,watch,original,{viaKey:true})
  assert.ok(!fresh.bytes.equals(first.bytes))
  await page.locator('#undo').tap()
  assertStudio(await current(),exchanged,4,true)
  watch.close()
  assert.deepEqual(issues,[])
}

async function reach(page,selector){
  for(let i=0;i<25;i++){
    if(await page.evaluate(sel=>document.activeElement?.matches(sel),selector))return
    await page.keyboard.press('Tab')
  }
  assert.fail('Tab did not reach '+selector)
}

async function seeTarget(page,i,dye){
  await settle(page)
  const got=await page.evaluate(()=>{
    const item=document.activeElement
    const sample=item.nextElementSibling
    const visible=(el,pad=0)=>{
      const r=el.getBoundingClientRect()
      return r.width>0&&r.height>0&&r.top>=pad&&r.bottom<=innerHeight-pad&&
        r.left>=pad&&r.right<=innerWidth-pad&&(el.closest("label")||el).contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }
    const label=document.querySelector('#color'), style=getComputedStyle(sample)
    const radius=parseFloat(style.outlineWidth)+parseFloat(style.outlineOffset)
    return {focused:item.matches('input:checked'),visible:visible(label),word:label.textContent,
      outlined:style.outlineStyle==='solid'&&radius>0&&visible(sample,radius)}
  })
  assert.deepEqual(got,{focused:true,visible:true,word:`${i+1}번 ${names[i]} · ${inks[dye]}`,outlined:true})
}

async function sameDye(page,issues){
  const watch=watchDownloads(page,{maxBytes:8*1024*1024})
  for(const bench of [false,true])for(const i of [2,4]){
    await page.goto(new URL('?ray='+i+'&bench='+Number(bench),page.url()).href)
    await settle(page)
    const key=k=>page.keyboard.press(k)
    if(bench){
      await reach(page,'#bench')
      await key('Enter')
    }else{
      await reach(page,'#pick')
      await key('Enter')
    }
    await reach(page,(bench?'#all':'#names')+' button:nth-child('+(i+1)+')')
    await key('Enter')
    await reach(page,'input')
    await reach(page,'#view')
    await key('Enter')
    await page.locator('#proof').waitFor()
    await key('Escape')
    await page.locator('#proof').waitFor({state:'hidden'})
    await key('Shift+Tab')
    await seeTarget(page,i,3)
    await key('ArrowRight')
    await seeTarget(page,i,4)
    assertStudio(await inspect(page),original.with(i,4),i,bench)
    await key('Tab')
    await key('Shift+Tab')
    await page.setViewportSize(short)
    await seeTarget(page,i,4)
    await page.setViewportSize({width:667,height:375})
    await seeTarget(page,i,4)
    await page.mouse.move(80,140)
    await page.mouse.wheel(0,2400)
    await page.waitForFunction(()=>innerHeight+scrollY>=document.documentElement.scrollHeight-2)
    await seeTarget(page,i,4)
    await key('Tab')
    await key('Enter')
    await takeSheet(page,watch,original.with(i,4),{viaKey:true,opened:true})
    await page.mouse.wheel(0,-2400)
    await page.waitForFunction(()=>scrollY<2)
    await page.setViewportSize({width:390,height:540})
    await settle(page)
    assert.ok(await page.evaluate(()=>scrollY<2))
    await key('Shift+Tab')
    await seeTarget(page,i,4)
  }
  watch.close()
  assert.deepEqual(issues,[])
}

async function returnToGlass(page,issues){
  const watch=watchDownloads(page,{maxBytes:8*1024*1024})
  await page.locator('#prev').click()
  await page.locator('.paints label').nth(5).click()
  await page.locator('#zoom').click()
  const size=await page.evaluate(()=>[...document.querySelectorAll('.mount')].map(n=>n.clientWidth))
  assert.ok(size[1]>size[0])
  await page.keyboard.press('Escape')
  for(const second of [false,true]){
    if(second){
      await page.locator('#bench').click()
      await page.locator('#all button').nth(3).click()
      await page.locator('.paints label').nth(11).click()
    }
    const colors=original.with(11,5).with(3,second?11:5)
    const before=await inspect(page)
    assertStudio(before,colors,second?3:11,second)
    assert.equal(new URL(page.url()).hash,second?'#desk':'')
    await page.goto('about:blank')
    await page.goBack()
    await settle(page)
    assert.deepEqual(await inspect(page),before)
    await takeSheet(page,watch,colors,{list:second,viaKey:!second})
  }
  watch.close()
  assert.deepEqual(issues,[])
}

// Flat text away from the artwork. Include the unselected switch and every
// inventory row, even where an automated scan cannot infer a background.
async function labels(page,issues){
  const selectors=['.brand','#window','#bench','#help','#color','.paints label:nth-child(4) span','.series','.size']
  for(const bench of [false,true]){
    if(bench)await page.locator('#bench').click()
    const extra=bench?['small','span','strong'].flatMap(tag=>
      names.map((_,i)=>'#all button:nth-child('+(i+1)+') '+tag)):['#number','#part']
    for(const selector of [...selectors,...extra])assert.ok(await visibleContrast(page,selector)>=4.5,selector)
  }
  assert.deepEqual(issues,[])
}

for (const engine of ['chromium','firefox','webkit']) {
  test(engine+' • hit every piece, change the room and move undo across a resize',()=>
    withBrowser(engine,b=>visit(b,studio,tall,panes,{hasTouch:true,isMobile:engine!=='firefox'})))
  test(engine+' • the same swatch can change either ray after closing the proof',()=>
    withBrowser(engine,b=>visit(b,studio,{width:667,height:375},sameDye)))
  test(engine+' • contrast of flat text in both views',()=>
    withBrowser(engine,b=>visit(b,studio,tall,labels)))
  test(engine+' • reopen the local file twice and check each first download',()=>
    withBrowser(engine,b=>visitFile(b,studio,tall,returnToGlass,{acceptDownloads:true})))
}
