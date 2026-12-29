import assert from 'node:assert/strict'
import {settle} from '../browser.mjs'

export const studio='research/surface/afterglow'

// Independent guide to the twelve pieces in the original drawing.
// Samples are inside the pane but away from its numbered circle and solder.
export const names=['해','왼쪽 하늘','왼쪽 햇살','하늘빛','오른쪽 햇살','오른쪽 하늘',
  '수평선','잔물결','먼 파도','너울','깊은 물','밤바다']
export const inks=['홍시','귤','꿀','옥수수','복숭아','모래','이슬','옥빛','비취','바다','군청','남빛']
export const swatches=['ef502a','fc8a19','ecad2c','ffeaa2','ffbc9e','ffefd3',
  'c9e2db','68c4ab','00a598','137e9b','18467b','133354']
export const original=[0,2,3,5,3,1,6,7,8,6,9,11]
export const samples=[[166,201],[84,188],[129,103],[200,100],[271,103],[316,188],
  [121,249],[291,270],[294,316],[207,359],[120,403],[326,436]]

export async function inspect(page,png) {
  return page.evaluate(async ({samples,png})=>{
    function average(ctx,x,y,r=0) {
      const side=r*2+1
      const data=ctx.getImageData(Math.floor(x)-r,Math.floor(y)-r,side,side).data
      const values=[0,0,0,0]
      for (let i=0;i<data.length;i++) values[i%4]+=data[i]
      return values.map(n=>Math.round(n/(side*side)))
    }
    function point(ctx,x,y) {
      const scale=ctx.canvas.width/432
      return average(ctx,(x+16)*scale,(y+260)*scale,Math.floor(6*scale))
    }
    if (png) {
      const picture=new Image()
      picture.src='data:image/png;base64,'+png
      await picture.decode()
      const width=picture.naturalWidth,height=picture.naturalHeight
      const ctx=Object.assign(document.createElement('canvas'),{width,height}).getContext('2d')
      ctx.drawImage(picture,0,0)
      const chips=samples.map((_,i)=>average(ctx,(i<6?62:573)+273,1074+i%6*68))
      return {width,height,chips,art:samples.map(([x,y])=>average(ctx,210+x*1.65,232+y*1.65,10))}
    }
    const el=s=>document.querySelector(s)
    const elems=s=>Array.from(document.querySelectorAll(s))
    const ctx=el('main .ornament').getContext('2d')
    return {
      art:samples.map(([x,y])=>point(ctx,x,y)),
      selected:Number(el('.dot.selected').textContent)-1,
      label:el('#part').textContent, checked:Number(el('input:checked')?.value),
      caption:el('#color').textContent, panes:elems('#all strong').map(p=>p.textContent),
      bench:el('#bench').getAttribute('aria-pressed')==='true',
      assigned:elems('#all span').map(p=>p.textContent),
      list:elems('#names span').map(p=>p.textContent),
      accessible:el('#summary').textContent,
      redo:el('#redo').getAttribute('aria-disabled')==='false',
      undo:el('#undo').getAttribute('aria-disabled')==='false'
    }
  },{samples,png:png?.toString('base64')})
}

const rgb=swatches.map(code=>code.match(/../g).map(pair=>parseInt(pair,16)))
export const dyeOf=changes=>changes.map(k=>inks[k])

export function assertStudio(got,colors,part,bench) {
  assert.equal(got.selected,part)
  assert.equal(got.label,names[part])
  assert.equal(got.checked,colors[part])
  assert.equal(got.bench,bench)
  assert.deepEqual(got.panes,names)
  assert.deepEqual(got.assigned,dyeOf(colors))
  assert.deepEqual(got.list,dyeOf(colors))
  const labels=colors.map((c,i)=>`${i+1}번 ${names[i]} · ${inks[c]}`)
  assert.equal(got.caption,labels[part])
  assert.equal(got.accessible,labels.join(', '))
  assert.ok(got.art.every(x=>x[3]===255))
}

export async function receive(page,watch,colors,{list=false,viaKey=false,opened=false}={}) {
  if(!opened)await page.locator('#view').click()
  await settle(page)
  const picture=page.locator('#picture')
  assert.ok(await picture.isVisible())
  const source=await picture.evaluate(img=>img.src)
  assert.match(source,/^data:image\/png;base64,/)
  const alt=await picture.getAttribute('alt')
  for(const [i,dye] of colors.entries())assert.ok(alt.includes(`${i+1}번 ${names[i]} · ${inks[dye]}`))
  if(list){
    await page.locator('#words').click()
    assert.ok(await picture.isHidden() && await page.locator('#record').isVisible())
    const rows=await page.locator('#dyes li').evaluateAll(rows=>rows.map(row=>
      [...row.children].map(el=>el.textContent)))
    assert.deepEqual(rows,colors.map((c,i)=>[String(i+1).padStart(2,'0'),names[i],inks[c]]))
  }
  if(viaKey){
    for(let i=0;i<4;i++){
      if(await page.evaluate(()=>document.activeElement.id==='save'))break
      await page.keyboard.press('Tab')
      await settle(page)
    }
    assert.equal(await page.evaluate(()=>document.activeElement.id),'save')
  }
  const received=await watch.during(()=>viaKey?page.keyboard.press('Enter'):page.locator('#save').click())
  assert.equal(received.length,1)
  const [{name,bytes}]=received
  assert.match(name,/\.png$/)
  assert.ok(bytes.equals(Buffer.from(source.split(',')[1],'base64')))
  const file=await inspect(page,bytes)
  assert.deepEqual([file.width,file.height],[1080,1540])
  await page.keyboard.press('Escape')
  await settle(page)
  assert.equal(await page.evaluate(()=>document.activeElement.id),'view')
  return {bytes,file}
}

export async function takeSheet(page,watch,colors,options) {
  const received=await receive(page,watch,colors,options)
  assert.deepEqual(received.file.chips,colors.map(i=>[...rgb[i],255]))
  return received
}
