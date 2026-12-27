// web/에서 ./with-env node research/framing/density.mjs
// 각 경로는 별도 브라우저 컨텍스트에서 시작한다. 네트워크 응답과 사진은 모두 메모리에서 만든다.
// DPR 1, 틀 320×400, 8:5 사진, cover 30% 50%. 사진을 채울 때 폭 640, 왼쪽 96이 잘린다.
// 폭 640 기준 x=211,213의 검은 선은 화면 x=115,117이고 그 사이 x=116은 흰 틈이다.
import assert from 'node:assert/strict'
import {withBrowser} from '../browser.mjs'
import {coverPlan} from './cover.js'
const widths=[320,640,960,1280]
const viewport=width=>({width,height:500})

async function probe(browser, firstWidth, sizes) {
  const context=await browser.newContext({viewport:viewport(firstWidth),deviceScaleFactor:1,serviceWorkers:'block'})
  try {
    const page=await context.newPage()
    page.setDefaultTimeout(4000)
    const pngs=await page.evaluate(widths=>Object.fromEntries(widths.map(w=>{
      const canvas=document.createElement('canvas')
      canvas.width=w
      canvas.height=w*5/8
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='white'
      ctx.fillRect(0,0,w,canvas.height)
      ctx.scale(w/640,w/640)
      ctx.fillStyle='black'
      for (const x of [211,213]) ctx.fillRect(x,180,1,40)
      return ['/'+w+'.png',canvas.toDataURL().split(',')[1]]
    })),widths)
    const srcset=widths.map(w=>'/'+w+'.png '+w+'w').join(', ')
    const html='<!doctype html><style>body{margin:0} img{display:block;width:100%;height:auto;aspect-ratio:4/5;object-fit:cover;object-position:30% 50%}</style>'+
      '<img alt="검은 선 두 개" sizes="'+sizes+'" srcset="'+srcset+'">'
    await page.route('**/*',route=>{
      const {origin,pathname:path}=new URL(route.request().url())
      if(origin!=='http://local.test')return route.abort()
      if (path==='/') return route.fulfill({contentType:'text/html;charset=utf-8',body:html})
      if (Object.hasOwn(pngs,path)) return route.fulfill({contentType:'image/png',body:Buffer.from(pngs[path],'base64')})
      return route.abort()
    })
    // 모든 요청은 위에서 가로챈다. 실제로 포트를 열거나 접속하지 않는다.
    await page.goto('http://local.test/')
    const read=()=>page.evaluate(async()=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const img=document.querySelector('img')
      await img.decode()
      const file=new Image()
      file.src=img.currentSrc
      await file.decode()
      return {src:new URL(file.src).pathname,box:[img.clientWidth,img.clientHeight],
              natural:[img.naturalWidth,img.naturalHeight],raw:[file.naturalWidth,file.naturalHeight]}
    })
    const first=await read()
    if (firstWidth!==320) await page.setViewportSize(viewport(320))
    const last=await read()
    assert.deepEqual(last.box,[320,400])
    assert.ok(widths.includes(last.raw[0])&&last.raw[1]===last.raw[0]*5/8)
    assert.equal(last.src,'/'+last.raw[0]+'.png')
    const png=await page.screenshot({clip:{x:115,y:200,width:3,height:1}})
    const gray=await page.evaluate(async data=>{
      const img=new Image()
      img.src=data
      await img.decode()
      const ctx=document.createElement('canvas').getContext('2d')
      ctx.drawImage(img,0,0)
      return [...ctx.getImageData(0,0,3,1).data].filter((_,i)=>i%4===0)
    },'data:image/png;base64,'+png.toString('base64'))
    const keep=[210,179,215,221].map(n=>n*last.raw[0]/640)
    const {inside}=coverPlan(last.raw,last.box,keep,[30,50])
    assert.equal(inside,true)
    assert.equal(gray.length,3)
    assert.ok(gray.every(n=>Number.isInteger(n)&&n>=0&&n<=255))
    return {firstWidth,sizes,firstSrc:first.src,...last,inside,gray}
  } finally {await context.close()}
}

for (const engine of ['chromium','firefox','webkit']) {
  await withBrowser(engine,async browser=>{
    for (const [firstWidth,sizes] of [[320,'100vw'],[640,'100vw'],[320,'640px']]) {
      console.log(JSON.stringify({engine,version:browser.version(),...await probe(browser,firstWidth,sizes)}))
    }
  })
}
