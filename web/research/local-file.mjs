// Exercise trusted, standalone lab submissions by opening the local index directly.
import {realpath,stat} from 'node:fs/promises'
import {join,resolve,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {settle} from './browser.mjs'
import {memoryClipboard} from './clipboard.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))

export async function visitFile(browser,dir,viewport,use,{acceptDownloads=false}={}) {
  if(typeof acceptDownloads!=='boolean') throw TypeError('Specify a boolean for acceptDownloads')
  const folder=resolve(dir)
  const file=join(folder,'index.html')
  if(!folder.startsWith(root) || await realpath(file)!==file || !(await stat(file)).isFile())
    throw Error('Expected a dedicated static lab submission')
  const context=await browser.newContext({
    viewport,deviceScaleFactor:1,locale:'ko-KR',timezoneId:'Asia/Seoul',colorScheme:'light',
    reducedMotion:'reduce',serviceWorkers:'block',offline:true,acceptDownloads
  })
  try{
    const issues=[]
    await context.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.protocol==='file:' && fileURLToPath(url).startsWith(folder+sep))return route.continue()
      issues.push('Unexpected request '+url.protocol+' '+url.hostname)
      return route.abort()
    })
    const page=await context.newPage()
    page.setDefaultTimeout(4000)
    page.on('pageerror',error=>issues.push(error.message))
    page.on('requestfailed',request=>{
      const url=new URL(request.url())
      if(url.protocol==='file:')issues.push('Failed file '+url.pathname.split('/').at(-1))
    })
    // Firefox and WebKit may not report file subresources via requestfailed.
    await page.addInitScript(()=>{
      const failed=[]
      Object.defineProperty(window,'labFailedAssets',{get:()=>failed.slice()})
      addEventListener('error',event=>{
        const el=event.target
        if(!(el instanceof Element))return
        const src=el.currentSrc||el.src||el.href
        if(typeof src==='string'&&src){
          const url=new URL(src,document.baseURI)
          if(url.protocol==='file:')failed.push('Failed file '+url.pathname.split('/').at(-1))
        }
      },true)
    })
    await memoryClipboard(page)
    await page.goto(pathToFileURL(file).href)
    await settle(page)
    for(const issue of await page.evaluate(()=>window.labFailedAssets)){
      if(!issues.includes(issue))issues.push(issue)
    }
    const lines=()=>page.evaluate(()=>window.labCopiedLines)
    if(!Array.isArray(await lines()))throw Error('Missing clipboard stub')
    return await use(page,issues,lines)
  }finally{
    await context.close()
  }
}
