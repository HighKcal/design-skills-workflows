// Run with ./with-env node research/focus/restore/run.mjs from web/.
// Only the static local fixture below is served. No outside resources or services.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('.',import.meta.url)).replace(/\/$/,'')
assert.equal(await realpath(root),root)
assert.equal(root,join(process.cwd(),'research/focus/restore'))
const { outputFolder, settle } = await import('../../browser.mjs')
const dest = await outputFolder('work/radio-return')
const out = await mkdtemp(join(dest,'trial-'))
const { chromium, firefox, webkit } = await import('playwright')
const { readDownload } = await import('../../downloads.mjs')


const engines = {chromium, firefox, webkit, chromiumCache: chromium, firefoxCache: firefox}
const methods = ['base','show','persisted','load','timer','frame','lazy','history','ready','pop','click']
const modes = ['lab','file','plain','noStore','cached','disk','routed']
const layouts = ['form','bare','defer','off','radioOff']
function select(name,known,defaults=known) {
  const entries = process.env[name]?.split(',') ?? defaults
  for(const value of entries) assert(known.includes(value),value)
  return entries
}
const selectedEngines = select('ENGINES',Object.keys(engines),['chromium','firefox','webkit'])
const selectedMethods = select('METHODS',methods)
const selectedModes = select('MODES',modes)
const selectedLayouts = select('LAYOUTS',layouts,['form'])
const preDownload = process.env.PRE_DOWNLOAD !== '0'
const fixture = await readFile(join(root,'fixture.html'),'utf8')
const pages = new Map()
for(const layout of selectedLayouts) {
  for(const method of selectedMethods) {
    let html = fixture.replace('__METHOD__',method)
    if (layout === 'off') html = html.replace('<form>','<form autocomplete="off">')
    if (layout === 'radioOff') html = html.replaceAll('<input ','<input autocomplete="off" ')
    if (layout === 'bare') html = html.replace(/<\/?form>/g,'')
    if (layout === 'defer') {
      const script = html.match(/<script>([\s\S]+?)<\/script>/)[1]
      const scriptName = method + '.js'
      pages.set(scriptName,script)
      html = html.replace(/<script>[\s\S]+?<\/script>/,'').replace('<h1>', '<script src="./'+scriptName+'" defer></script>\n<h1>')
    }
    pages.set(layout+'-'+method+'.html',html)
  }
}
pages.set('other.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>Other</title><h1>Other document</h1></html>')
const folder = join(out,'site')
await mkdir(folder)
for (const [file,body] of pages) await writeFile(join(folder,file),body)

async function startServer(mode) {
  const requests = []
  if (mode === 'file' || mode === 'disk')
    return {base: pathToFileURL(folder + '/').href, requests, stop() {}}
  const server = createServer((req,res) => {
    const file = req.url.slice(1)
    if (!pages.has(file)) { res.writeHead(404).end(); return }
    requests.push(file)
    const headers = {'Content-Type': file.endsWith('.js') ? 'text/javascript; charset=utf-8':'text/html; charset=utf-8'}
    if (mode === 'lab' || mode === 'noStore') headers['Cache-Control'] = 'no-store'
    if (mode === 'cached') headers['Cache-Control'] = 'public, max-age=3600'
    res.writeHead(200,headers).end(pages.get(file))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return {
    requests,base: 'http://127.0.0.1:' + server.address().port + '/',
    stop() {server.closeAllConnections(); server.close()}
  }
}

async function test(browser,engine,mode,method,layout) {
  const server = await startServer(mode)
  const file = layout+'-'+method+'.html'
  const errors = []
  const result = {engine, version:browser.version(), mode, method, layout, preDownload, requests:server.requests, errors}
  let context
  try {
    context = await browser.newContext({
      locale:'ko-KR',timezoneId:'Asia/Seoul',colorScheme:'light',reducedMotion:'reduce',
      serviceWorkers:'block',acceptDownloads:true,offline:mode==='file'
    })
    if (['lab','file','routed'].includes(mode)) {
      await context.route('**/*',route => {
        if (route.request().url().startsWith(server.base)) return route.continue()
        errors.push('Unexpected request ' + new URL(route.request().url()).protocol)
        return route.abort()
      })
    }
    const page = await context.newPage()
    page.setDefaultTimeout(4500)
    if (engine === 'chromiumCache') {
      const diagnostic = await context.newCDPSession(page)
      await diagnostic.send('Page.enable')
      diagnostic.on('Page.backForwardCacheNotUsed', data=>{
        result.cacheReasons = data.notRestoredExplanations.map(e=>e.reason)
      })
    }
    page.on('pageerror',error=>errors.push(error.message))
    const target = server.base+file
    const A = page.locator('input[value=A]')
    const B = page.locator('input[value=B]')
    async function observe(download = true) {
      const sample = await page.evaluate(()=>({
        checked: document.querySelector('input:checked')?.value,
        shown: document.getElementById('display').innerText,
        named: document.getElementById('download').download
      }))
      if (!download) return sample
      const [item] = await Promise.all([page.waitForEvent('download'),page.locator('#download').click()])
      const {name,bytes} = await readDownload(item,256)
      const body = bytes.toString('utf8')
      assert.match(body,/^[AB]\n$/)
      assert.equal(name, body[0] + '.txt')
      return {...sample,name,value:body[0]}
    }
    await page.goto(target)
    await settle(page)
    assert(await A.isChecked())
    await B.click()
    result.before = await observe(preDownload)
    assert.equal(result.before.checked,'B')
    assert.equal(result.before.shown,'B')
    if (preDownload) assert.equal(result.before.value,'B')
    result.initialEvents = await page.evaluate(()=>window.trace)
    await page.locator('#leave').click()
    await page.waitForURL(server.base+'other.html')
    await page.getByRole('heading',{name:'Other document'}).waitFor()
    await page.goBack({waitUntil:'commit'})
    await page.waitForURL(target,{waitUntil:'commit'})
    await page.waitForFunction(()=>window.trace && window.trace.some(row=>row.event==='pageshow'))
    await settle(page)
    result.navigation = await page.evaluate(()=>{
      const nav = performance.getEntriesByType('navigation')[0]
      return {type: nav?.type, reasons: nav?.notRestoredReasons?.reasons?.map(item=>item.reason)}
    })
    result.returned = await observe()
    result.returnEvents = await page.evaluate(()=>window.trace)
    let count = result.returnEvents.length
    if (result.returned.checked === 'A') {
      await A.click()
      result.recheckDefault = await observe()
      result.recheckEvents = await page.evaluate(n=>window.trace.slice(n),count)
      count += result.recheckEvents.length
    }
    await B.click()
    result.reselect = await observe()
    result.reselectEvents = await page.evaluate(n=>window.trace.slice(n),count)
    await A.click()
    result.opposite = await observe()
    assert.equal(result.opposite.checked,'A')
    assert.equal(result.opposite.value,'A')
    assert.equal(result.opposite.shown,'A')
  } catch(error) {
    errors.push(error.message.replaceAll(root,'[probe]'))
  } finally {
    try {await context?.close()} finally {server.stop()}
  }
  await writeFile(join(out,[engine,mode,method,layout].join('-')+'.json'),JSON.stringify(result,null,2)+'\n')
  const state = sample => sample ? sample.checked+sample.shown+sample.value : 'ERR'
  const events = result.returnEvents||[]
  const show = events.findLast(ev=>ev.event==='pageshow')
  const last = events.findLastIndex(ev=>ev.event==='pagehide')
  const timeline = events.slice(last+1).filter(ev=>!ev.event.startsWith('sync:')).map(ev=>ev.event+'/'+ev.checked+ev.shown)
  console.log(engine,mode,method,layout,state(result.returned),state(result.reselect),show?.persisted?'persisted':'fresh',
    result.requests.filter(path=>path===file).length,timeline.join(' '),errors.join(','))
  return result
}
console.log('Results',out.slice(dest.length+1))
const all = []
await Promise.all(selectedEngines.map(async engine=>{
  const settings = engine === 'chromiumCache' ? {ignoreDefaultArgs:['--disable-back-forward-cache']}
    : engine === 'firefoxCache' ? {firefoxUserPrefs:{'browser.sessionhistory.max_total_viewers':8}} : {}
  const browser = await engines[engine].launch(settings)
  try {
    for (const layout of selectedLayouts)
      for (const mode of selectedModes)
        for (const method of selectedMethods)
          all.push(await test(browser,engine,mode,method,layout))
  } finally {await browser.close()}
}))
const failed = all.filter(result=>result.errors.length)
console.log(all.length,'runs,',failed.length,'instrument errors')
if (failed.length) process.exitCode = 1
