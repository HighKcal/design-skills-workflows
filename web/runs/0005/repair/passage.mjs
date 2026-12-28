// Navigation harness for trusted local workshop pages. No response interception
// in the full-browser cache pair. Use the same headers in both of those arms.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile,realpath} from 'node:fs/promises'
import {createServer} from 'node:http'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {visit,settle,withBrowser,screens} from '../../../research/browser.mjs'
import {visitFile} from '../../../research/local-file.mjs'
import {engines} from '../checks/facts.mjs'

export const modes=['normal','file','paused','enabled','disabled','loop']
const full=mode=>['enabled','disabled','loop'].includes(mode)
export async function useEngine(engine,mode,run) {
  assert.ok(engines.includes(engine) && modes.includes(mode))
  if (!full(mode)) return withBrowser(engine,run)
  assert.equal(engine,'chromium')
  const browser=await chromium.launch({channel:'chromium',
    ignoreDefaultArgs:mode==='disabled'?[]:['--disable-back-forward-cache']})
  try { return await run(browser) } finally { await browser.close() }
}

async function cached(browser,folder,use) {
  const content=new Map()
  for (const [name,type] of Object.entries({
    'index.html':'text/html','away.html':'text/html','main.js':'text/javascript','style.css':'text/css'
  })) {
    const file=join(folder,name)
    assert.equal(await realpath(file),file)
    content.set('/'+name,{type,bytes:await readFile(file)})
  }
  const requests=[]
  const server=createServer((req,res)=>{
    if (req.url==='/favicon.ico') return res.writeHead(204).end()
    const file=req.url.replace(/^\/away\.html\?visit=[1-9]$/,'/away.html')
    requests.push(file)
    const item=content.get(file)
    if (!item) return res.writeHead(404).end()
    res.writeHead(200,{'content-type':item.type+'; charset=utf-8',
      'cache-control':'private, max-age=120'}).end(item.bytes)
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  let context
  try {
    context=await browser.newContext({
      viewport:screens[0],deviceScaleFactor:1,locale:'ko-KR',timezoneId:'Asia/Seoul',
      colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block',acceptDownloads:true
    })
    const page=await context.newPage()
    page.setDefaultTimeout(6000)
    const issues=[]
    page.on('pageerror',e=>issues.push(e.message))
    page.on('request',r=>{
      const url=new URL(r.url())
      if (!['data:','blob:'].includes(url.protocol) && url.origin!==origin) issues.push('External request')
    })
    page.on('response',r=>{if(r.status()>=400)issues.push(r.status())})
    await page.goto(origin+'/index.html')
    await settle(page)
    const result=await use(page,issues)
    assert.ok(requests.every(x=>content.has(x)))
    return {...result,requests}
  } finally {
    try { await context?.close() } finally { server.closeAllConnections();server.close() }
  }
}

export async function open(browser,folder,mode,use) {
  if (full(mode)) return cached(browser,folder,use)
  if (mode==='file') return visitFile(browser,folder,screens[0],(p,i)=>use(p,i),{acceptDownloads:true})
  if (mode==='normal') return visit(browser,folder,screens[0],use,{acceptDownloads:true})
  assert.equal(mode,'paused')
  let arrived=0
  const gate=Promise.withResolvers()
  return visit(browser,folder,screens[0],async (page,issues)=>{
    const pending={release:gate.resolve,count:()=>arrived}
    const timer=setTimeout(gate.resolve,12000)
    try { return await use(page,issues,pending) }
    finally { clearTimeout(timer);gate.resolve() }
  },{acceptDownloads:true},async page=>{
    await page.route('**/barrier.js',async route=>{
      assert.equal(new URL(route.request().url()).hostname,'127.0.0.1')
      if (++arrived===2) await gate.promise
      await route.fulfill({status:200,contentType:'text/javascript',
        headers:{'cache-control':'no-store'},body:'/* load marker */'})
    })
  })
}

function watch() {
  if (window!==window.top) return
  window.studyReturns=[]
  window.addEventListener('pageshow',event=>window.studyReturns.push(event.persisted))
}

export async function listen(page) {
  await page.addInitScript(watch)
  await page.evaluate(watch)
}

export async function stamp(page) {
  return page.evaluate(()=>({
    start:performance.timeOrigin,phase:document.readyState,returns:window.studyReturns,
    saved:history.state?.workshop??null
  }))
}

export async function travel(page,gate,early,path='single') {
  assert.ok(['single','long','forward'].includes(path))
  const before=await stamp(page)
  const home=page.url()
  if (path==='long') {
    for (let i=1;i<=9;i++) await page.goto(new URL('away.html?visit='+i,home).href)
    // Return from the driver call before the old JS execution context is suspended.
    await page.evaluate(()=>setTimeout(()=>history.go(-9),40))
  } else if (path==='forward') {
    await page.evaluate(()=>setTimeout(()=>history.forward(),40))
    await page.waitForURL(new URL('away.html?visit=1',home).href,{waitUntil:'commit'})
    await page.waitForFunction(()=>location.search==='?visit=1' && document.readyState==='complete' &&
      window.studyReturns?.length>0)
    await settle(page)
    await page.evaluate(()=>setTimeout(()=>history.back(),40))
  } else {
    await page.goto(new URL('away.html',home).href)
    await page.goBack({waitUntil:gate?'domcontentloaded':'commit'})
  }
  await page.waitForURL(home,{waitUntil:'commit'})
  let pending
  if (gate) {
    try {
      // A pending resource can itself delay document.fonts.ready in WebKit.
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
      const first=await stamp(page)
      assert.equal(first.phase,'interactive')
      assert.deepEqual(first.returns,[])
      assert.equal(gate.count(),2)
      pending=await early()
      const last=await stamp(page)
      assert.equal(last.phase,'interactive')
      assert.deepEqual(last.returns,[])
    } finally {
      gate.release()
    }
  }
  await page.waitForFunction(({start,count})=>window.studyReturns?.length>
    (performance.timeOrigin===start?count:0),{start:before.start,count:before.returns.length})
  await settle(page)
  const after=await stamp(page)
  const persisted=after.returns.at(-1)
  assert.equal(typeof persisted,'boolean')
  assert.equal(persisted,before.start===after.start,'Check document identity and pageshow')
  return {before,after,persisted,pending}
}
