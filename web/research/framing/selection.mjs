// web/에서 ./with-env node research/framing/selection.mjs
// 두 색상 중 파랑을 키보드로 선택한다. 새 파일 응답을 보류하고 가운데 픽셀과 문안을 비교한다.
// immediate는 선택 즉시 하나의 상태에서 모두 갱신한다. guarded는 이전 장면을 감추고 확정 단추를 잠시 비활성화한다.
import assert from 'node:assert/strict'
import {withBrowser} from '../browser.mjs'
async function probe(browser, mode, transition='normal') {
  const context=await browser.newContext({viewport:{width:360,height:400},deviceScaleFactor:1,serviceWorkers:'block'})
  let release
  const pending=new Promise(r=>{release=r})
  try {
    const page=await context.newPage()
    page.setDefaultTimeout(4000)
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    const html=`<!doctype html><style>body{margin:0} img{display:block}</style>
      <img width="200" height="150" src="/red.svg" alt="빨강">
      <button id="red" aria-pressed="true">빨강</button>
      <button id="blue" aria-pressed="false">파랑</button>
      <button id="choose">빨강 담기</button><span role="status"></span>
      <script>
        let photo=document.querySelector('img')
        const choose=document.querySelector('#choose')
        const state=document.querySelector('span')
        const options=[...document.querySelectorAll('[aria-pressed]')]
        let latest=0
        window.handled=0
        for(const option of options) option.onclick=async()=>{
          const ticket=++latest
          for(const button of options)button.setAttribute('aria-pressed',button===option)
          photo.alt=option.textContent
          choose.textContent=photo.alt+' 담기'
          const path='/'+option.id+'.svg'
          if('${mode}'==='guarded'){
            photo.style.visibility='hidden'
            choose.disabled=true
            state.textContent=photo.alt+' 불러오는 중'
            try {
              const next=new Image(photo.width,photo.height)
              next.alt=option.textContent
              next.src=path
              await next.decode()
              if(ticket!==latest)return
              photo.replaceWith(next)
              photo=next
              choose.disabled=false
              state.textContent=''
            } catch {
              if(ticket===latest)state.textContent='사진을 다시 선택하세요'
            }finally{window.handled++}
          } else photo.src=path
        }
      </script>`
    await page.route('**/*',async route=>{
      const {origin,pathname:path}=new URL(route.request().url())
      if(origin!=='http://local.test')return route.abort()
      if(path==='/')return route.fulfill({contentType:'text/html;charset=utf-8',body:html})
      if(!['/red.svg','/blue.svg'].includes(path))return route.abort()
      if(path==='/blue.svg'){
        await pending
        if(transition==='error')return route.abort()
      }
      const color=path==='/red.svg'?'red':'blue'
      const body='<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150"><rect width="200" height="150" fill="'+color+'"/></svg>'
      await route.fulfill({contentType:'image/svg+xml',body})
    })
    await page.goto('http://local.test/')
    const read=async()=>{
      const png=await page.screenshot({clip:{x:100,y:75,width:1,height:1}})
      return page.evaluate(async data=>{
        const img=document.querySelector('img')
        const screen=new Image()
        screen.src=data
        await screen.decode()
        const ctx=document.createElement('canvas').getContext('2d')
        ctx.drawImage(screen,0,0)
        return {
          choice:document.querySelector('[aria-pressed=true]').id,
          alt:img.alt,src:img.currentSrc.split('/').at(-1),complete:img.complete,
          action:document.querySelector('#choose').textContent,
          enabled:!document.querySelector('#choose').disabled,status:document.querySelector('span').textContent,
          rgb:[...ctx.getImageData(0,0,1,1).data].slice(0,3)
        }
      },'data:image/png;base64,'+png.toString('base64'))
    }
    const initial=await read()
    const ready=(sample,color)=>{
      const name=color==='blue'?'파랑':'빨강'
      assert.deepEqual(sample,{choice:color,alt:name,src:color+'.svg',complete:true,
        action:name+' 담기',enabled:true,status:'',rgb:color==='blue'?[0,0,255]:[255,0,0]})
    }
    ready(initial,'red')
    await page.locator('#blue').focus()
    await Promise.all([page.waitForRequest('**/blue.svg'),page.keyboard.press('Enter')])
    const during=await read()
    assert.equal(during.choice,'blue')
    assert.equal(during.action,'파랑 담기')
    assert.equal(during.alt,'파랑')
    if(mode==='guarded'){
      assert.equal(during.enabled,false)
      assert.equal(during.status,'파랑 불러오는 중')
      assert.deepEqual(during.rgb,[255,255,255])
    }
    if(transition==='return'){
      await page.locator('#red').press('Enter')
      await page.waitForFunction(()=>window.handled===1)
      ready(await read(),'red')
    }
    release()
    let failed
    if(transition==='error'){
      await page.waitForFunction(()=>window.handled===1)
      failed=await read()
      assert.equal(failed.status,'사진을 다시 선택하세요')
      assert.deepEqual(failed.rgb,[255,255,255])
      assert.equal(failed.enabled,false)
      await page.locator('#red').press('Enter')
    }
    if(transition==='normal'){
      await page.waitForFunction(()=>document.images[0].complete &&
        document.images[0].currentSrc.endsWith('blue.svg') && !document.querySelector('#choose').disabled)
    }else await page.waitForFunction(()=>window.handled===2)
    const after=await read()
    ready(after,transition==='normal'?'blue':'red')
    assert.deepEqual(errors,[])
    return {mode,transition,initial,during,failed,after}
  } finally {release();await context.close()}
}

for(const engine of ['chromium','firefox','webkit']){
  await withBrowser(engine,async browser=>{
    for(const [mode,path] of [['immediate','normal'],['guarded','normal'],['guarded','return'],['guarded','error']]){
      console.log(JSON.stringify({engine,...await probe(browser,mode,path)}))
    }
  })
}
