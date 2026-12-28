// Vary the response header with the same two documents, no request interception.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { settle } from '../../../browser.mjs'

export function serve(noStore) {
  return async (browser,folder,viewport,use,options)=>{
    const pages=new Map()
    for(const key of ['index.html','next.html']){
      pages.set('/'+key,await readFile(join(folder,key)))
    }
    const headers={'content-type':'text/html'}
    if(noStore) headers['cache-control']='no-store'
    const server=createServer((req,res)=>{
      if(!pages.has(req.url))return res.writeHead(404).end()
      res.writeHead(200,headers).end(pages.get(req.url))
    })
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    let context
    try {
      context=await browser.newContext({
        viewport,deviceScaleFactor:1,locale:'ko-KR',timezoneId:'Asia/Seoul',
        colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block',...options
      })
      const errors=[]
      const page=await context.newPage()
      page.setDefaultTimeout(4000)
      page.on('pageerror',error=>errors.push(error.message))
      await page.goto('http://127.0.0.1:'+server.address().port+'/index.html')
      await settle(page)
      return await use(page,errors)
    } finally {
      try { await context?.close() }
      finally { server.closeAllConnections(); server.close() }
    }
  }
}
