import test from 'node:test'
import assert from 'node:assert/strict'
import {settle,visit,withBrowser} from '../research/browser.mjs'
import {visitFile} from '../research/local-file.mjs'
import {contrast,opaqueRGB} from '../research/contrast.mjs'

const site='research/surface/fins'
const scenes=[
  {key:'eye',title:'호박빛 눈',legend:'머리 색',
    names:['청록','주홍'],variants:['','-vermilion'],detail:{head:[579,208],eye:[334,201]}},
  {key:'breast',title:'배의 작은 세모',legend:'세모 색',
    names:['연노랑','산호'],variants:['','-coral'],detail:{triangle:[447,130],left:[100,60]}},
  {key:'ribbon',title:'윗꼬리의 물빛',legend:'가운데 띠 색',
    names:['물빛','다홍'],variants:['','-red'],detail:{ribbon:[493,238],wall:[587,434]}},
  {key:'light',title:'고리 아래의 금빛',legend:'파랗게 바꿀 곳',
    names:['원래 모습','아래꼬리','물결'],variants:['','-tail','-wave'],
    detail:{wave:[342,289],tail:[687,212],below:[459,373],tip:[741,366]}}
]
// Observations on the displayed canvas, independent of the drawing model.
const points={
  head:[187,232],triangle:[314,348],ribbon:[582,300],eye:[136,238],wall:[610,359],
  wave:[311,595],tail:[515,550],below:[380,645],tip:[547,641]
}
const changes=[['head'],['triangle'],['ribbon','wall'],['wave','below']]
async function inspect(page,scene,index=0) {
  await settle(page)
  const {key,title,legend,names,variants,detail}=scenes[scene]
  const data=await page.evaluate(({points,detail})=>{
    const q=s=>document.querySelector(s)
    const all=s=>Array.from(document.querySelectorAll(s))
    function sample(canvas,places,k,r) {
      const values={}
      for(const [name,[x,y]] of Object.entries(places)) {
        const side=2*r+1
        const pixels=canvas.getContext('2d').getImageData(Math.floor(k*x)-r,Math.floor(k*y)-r,side,side).data
        const totals=[0,0,0]
        pixels.forEach((v,i)=>{if(i%4!==3)totals[i%4]+=v})
        values[name]=totals.map(n=>Math.round(n/side**2))
      }
      return values
    }
    const full=q('#full')
    return {
      current:all('nav a[aria-current]').map(a=>a.getAttribute('href')),
      heading:q('h2').innerText,chosen:all('input:checked').map(i=>i.nextElementSibling.innerText),
      legend:q('legend').textContent, names:all('label:not([hidden]) span').map(n=>n.innerText),
      enabled:all('input:enabled').map(i=>i.value),
      close:q('#closeup').getAttribute('aria-label'), hash:location.hash,
      art:sample(full,points,full.width/700,1),detail:sample(q('#closeup'),detail,1,5),
      inks:all('.mark').map(n=>[getComputedStyle(n).color,getComputedStyle(n,'::before').backgroundColor])
    }
  },{points,detail})
  assert.deepEqual(data.current,['#'+key])
  assert.equal(data.heading.trim().replace(/\s+/g,' '),(scene+1)+' '+title)
  assert.equal(data.legend,legend)
  assert.deepEqual(data.chosen,[names[index]])
  assert.deepEqual(data.enabled,names.map((_,i)=>String(i)))
  assert.deepEqual(data.names,names)
  assert.ok(data.close.startsWith(title+' 확대.')&&data.close.includes(names[index]))
  assert.equal(data.hash,'#'+key+variants[index])
  for(const [fg,bg] of data.inks)assert.ok(contrast(opaqueRGB(fg),opaqueRGB(bg))>4.5)
  return data
}

function expectChange(names,before,after) {
  for(const view of ['art','detail']){
    for(const [name,pixel] of Object.entries(before[view])){
      const amount=Math.max(...pixel.map((v,i)=>Math.abs(v-after[view][name][i])))
      const expected=names.includes(name)
      assert.ok(expected?amount>38:amount<=2,
        `${view} ${name} changed by ${amount} (expected changes at ${names})`)
    }
  }
}

async function press(page,key){
  await page.keyboard.press(key)
  await settle(page)
}
async function selectedAtKeys(page,index) {
  const result=await page.evaluate(()=>{
    const control=document.activeElement
    const name=control.nextElementSibling
    const inside=(n,pad)=>{
      if(!n)return false
      const r=n.getBoundingClientRect()
      return r.left>=pad&&r.right<=innerWidth-pad&&r.top>=pad&&r.bottom<=innerHeight-pad&&
        r.width>0&&r.height>0
    }
    return [control.matches('input:checked:focus'),control.value,
      inside(name,6),name&&getComputedStyle(name).outlineStyle,inside(document.querySelector('legend'),0)]
  })
  assert.deepEqual(result,[true,String(index),true,'solid',true])
}

async function returnToTint(page,issues) {
  await page.goto(new URL('look.html#breast',page.url()).href)
  await settle(page)
  // Back link, four topic links, then one tab stop for the radio group.
  for(let i=0;i<6;i++)await press(page,'Tab')
  await selectedAtKeys(page,0)
  const before=await inspect(page,1)
  await press(page,'ArrowRight')
  const after=await inspect(page,1,1)
  expectChange(changes[1],before,after)
  await page.goBack()
  await inspect(page,1)
  await selectedAtKeys(page,0)
  await press(page,'ArrowRight')
  await selectedAtKeys(page,1)
  await inspect(page,1,1)
  await page.setViewportSize({width:390,height:460})
  await settle(page)
  await selectedAtKeys(page,1)
  await press(page,'ArrowLeft')
  await inspect(page,1)
  await page.mouse.wheel(0,-1500)
  await page.waitForFunction(()=>scrollY===0)
  await page.setViewportSize({width:360,height:390})
  await settle(page)
  assert.equal(await page.evaluate(()=>scrollY),0)
  await press(page,'ArrowRight')
  await selectedAtKeys(page,1)
  await inspect(page,1,1)
  assert.deepEqual(issues,[])
}

async function zoom(page,issues) {
  await page.locator('.start').tap()
  await page.waitForURL('**/look.html')
  await settle(page)
  for(const i of [1,0,3,2]) {
    await page.locator('.mark').nth(i).tap()
    const start=await inspect(page,i)
    const labels=page.locator('label:visible')
    if(i===3) {
      await labels.nth(1).tap()
      expectChange(['tail','tip'],start,await inspect(page,i,1))
    }
    await labels.last().tap()
    const last=scenes[i].names.length-1
    expectChange(changes[i],start,await inspect(page,i,last))
    await page.locator('nav a').nth(i).tap()
    await inspect(page,i,last)
  }
  // Test the drawing itself, including the small triangle and the light on the wall.
  for(const [i,name] of [[1,'triangle'],[0,'eye'],[3,'tail'],[2,'ribbon'],[3,'wave'],[1,'triangle'],[3,'below']]){
    const full=page.locator('#full')
    await full.scrollIntoViewIfNeeded()
    const rect=await full.boundingBox()
    const [x,y]=points[name]
    await page.touchscreen.tap(rect.x+x*rect.width/700,rect.y+y*rect.height/700)
    await inspect(page,i)
  }
  assert.deepEqual(issues,[])
}

// Follow all three choices back through a change of chapter. An arrow
// pointing into the group works both with and without native wrapping.
async function chapters(page,issues) {
  await page.goto(new URL('look.html#ribbon-red',page.url()).href)
  await page.locator('nav a').last().hover()
  const red=await inspect(page,2,1)
  const fills=red.inks.map(([,bg])=>bg)
  assert.equal(fills[0],fills[3])
  assert.notEqual(fills[2],fills[3])
  const marks=await page.locator('.mark').evaluateAll(nodes=>
    nodes.map(n=>getComputedStyle(n,'::before').outlineStyle))
  assert.deepEqual(marks,['none','none','none','solid'])
  for(let i=0;i<5;i++)await press(page,'Tab')
  await press(page,'Enter')
  await press(page,'Tab')
  await selectedAtKeys(page,0)
  const original=await inspect(page,3)
  for(const index of [1,2]){
    await press(page,'ArrowRight')
    await selectedAtKeys(page,index)
    expectChange(index===1?['tail','tip']:changes[3],original,await inspect(page,3,index))
  }
  for(const [scene,index] of [[3,1],[3,0],[2,1]]) {
    await page.goBack()
    await inspect(page,scene,index)
    await selectedAtKeys(page,index)
  }
  await press(page,'ArrowLeft')
  expectChange(changes[2],red,await inspect(page,2))
  await selectedAtKeys(page,0)
  await page.locator('nav a').last().click()
  await page.locator('label').last().click()
  await inspect(page,3,2)
  await page.locator('.back').click()
  await page.waitForURL('**/index.html')
  await page.goBack()
  await inspect(page,3,2)
  await page.reload()
  await inspect(page,3,2)
  assert.deepEqual(issues,[])
}

async function small(page,issues) {
  await page.goto(new URL('look.html#breast',page.url()).href)
  await inspect(page,1)
  // Four seams meet 71.8% of the way down this crop. Leave room to
  // recognize the downward seam as well as the triangle itself.
  const crop=await page.locator('#closeup').boundingBox()
  assert.ok(crop.y+crop.height*.718+10<=640)
  for(const [width,height] of [[320,640],[667,375],[390,844]]) {
    await page.setViewportSize({width,height})
    await settle(page)
    const names=await page.locator('nav a').evaluateAll(links=>links.map(a=>{
      const rect=a.getBoundingClientRect(), text=new Range()
      text.selectNodeContents(a.lastChild)
      const fits=rect.top>=0&&rect.bottom<=innerHeight&&rect.left>=0&&rect.right<=innerWidth
      return fits&&text.getClientRects().length===1&&a.contains(document.elementFromPoint(
        rect.x+rect.width/2,rect.y+rect.height/2))
    }))
    assert.deepEqual(names,[true,true,true,true])
  }
  assert.deepEqual(issues,[])
}

async function lastPage(page,issues) {
  await press(page,'Tab')
  assert.equal(await page.locator('.front:focus').count(),1)
  await Promise.all([page.waitForURL('**/look.html#light'),page.keyboard.press('Enter')])
  await inspect(page,3)
  for(let k=0;k<6;k++)await press(page,'Tab')
  for(const index of [1,2]){
    await press(page,'ArrowRight')
    await inspect(page,3,index)
    await selectedAtKeys(page,index)
  }
  await press(page,'Tab')
  assert.equal(await page.locator('.return:focus').count(),1)
  const box=await page.locator('.return').boundingBox()
  assert.ok(box.y>=7 && box.y+box.height<=page.viewportSize().height-7)
  await Promise.all([page.waitForURL('**/index.html'),page.keyboard.press('Enter')])
  await page.locator('#full').click()
  await page.waitForURL('**/look.html#light')
  await inspect(page,3)
  assert.deepEqual(issues,[])
}

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' • compare each material, its setting and the enlarged view on touch',()=>
    withBrowser(engine,b=>visit(b,site,{width:390,height:844},zoom,{hasTouch:true,isMobile:engine!=='firefox'})))
  test(engine+' • distinguish a pointer from the current subject, return through three choices',()=>
    withBrowser(engine,b=>visitFile(b,site,{width:1440,height:900},chapters)))
  test(engine+' • show the junction in the first view and keep the names together',()=>
    withBrowser(engine,b=>visit(b,site,{width:320,height:640},small)))
  test(engine+' • use the painting, compare the lights and reopen the cover',()=>
    withBrowser(engine,b=>visitFile(b,site,{width:390,height:844},lastPage)))
  for(const open of [visit,visitFile]){
    test(engine+' • '+open.name+' • Back then arrow, narrowed viewport and deliberate scroll',()=>
      withBrowser(engine,b=>open(b,site,{width:390,height:844},returnToTint)))
  }
}
