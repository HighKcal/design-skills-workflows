// Within one viewport, first and returned covers can differ after resizing.
// Keep a second small sample after two more frames. Static artwork only.
import assert from 'node:assert/strict'
import {readFile,realpath,mkdtemp,writeFile} from 'node:fs/promises'
import {join,relative,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {outputFolder,withBrowser} from '../browser.mjs'

export const intervals=['000','002','020','022','200','202','220','222']
export const works={
  pool:['종점의 수영장','정소윤','구월선','pool-dust'],
  leaves:['밤이 된 온실','한예원','사면책방','greenhouse-tooth','greenhouse-ink'],
  coast:['해안선의 우편함','도연우','유리섬','paper'],
  moon:['해안선의 우편함','도연우','유리섬','paper']
}
const layer=/<(?:path|rect) [^>]*fill="url\(#([\w-]+)\)"[^>]*\/>/g
export function plain(id,body) {
  const names=works[id].slice(3)
  const found=[]
  const copy=body.replace(layer,(tag,name)=>{
    if (!names.includes(name)) return tag
    found.push(name)
    return ''
  })
  assert.deepEqual(found,names)
  return copy
}

const digest=data=>createHash('sha256').update(data).digest('hex')
async function compare(page,source,other) {
  return page.evaluate(async images=>{
    const [a,b]=await Promise.all(images.map(async data=>{
      const img=new Image()
      img.src='data:image/png;base64,'+data
      await img.decode()
      const canvas=document.createElement('canvas')
      const w=canvas.width=img.naturalWidth,h=canvas.height=img.naturalHeight
      const ctx=canvas.getContext('2d')
      ctx.drawImage(img,0,0)
      return {w,h,pixels:ctx.getImageData(0,0,w,h).data}
    }))
    if (a.w!==b.w || a.h!==b.h) throw Error('Different scenes')
    let count=0,max=0
    for (let i=0;i<a.pixels.length;i+=4) {
      const d=Math.max(Math.abs(a.pixels[i]-b.pixels[i]),Math.abs(a.pixels[i+1]-b.pixels[i+1]),
        Math.abs(a.pixels[i+2]-b.pixels[i+2]),Math.abs(a.pixels[i+3]-b.pixels[i+3]))
      if (d) count++
      max=Math.max(max,d)
    }
    return {count,max}
  },[source,other].map(img=>img.toString('base64')))
}

const frame=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
async function sample(browser,dir,body,id,scale,texture,wait) {
  const path=[id,scale,texture,wait].join('-')
  const natural=id==='moon'?1200:800
  const size=width=>({width,height:width*1200/natural})
  const context=await browser.newContext({viewport:size(140),deviceScaleFactor:scale,
    reducedMotion:'reduce',locale:'ko-KR',timezoneId:'Asia/Seoul',serviceWorkers:'block'})
  try {
    const page=await context.newPage()
    const issues=[]
    page.on('pageerror',e=>issues.push(e.message))
    await page.route('**/*',route=>{
      const url=route.request().url()
      if (url==='http://cover.invalid/') return route.fulfill({contentType:'text/html',
        body:'<!doctype html><meta charset="utf-8"><style>body{margin:0}img{display:block;width:100%;height:auto}</style><img src="book.svg" alt="책 표지">'})
      if (url==='http://cover.invalid/book.svg') return route.fulfill({contentType:'image/svg+xml',body})
      issues.push('Unexpected request')
      return route.abort()
    })
    await page.goto('http://cover.invalid/')
    const record={id,scale,texture,wait,art:digest(body),screens:{}}
    async function shoot(label) {
      const bytes=await page.screenshot()
      record.screens[label]=digest(bytes)
      await writeFile(join(dir,path+'-'+label+'.png'),bytes,{flag:'wx'})
      return bytes
    }
    async function show(width,steps,label) {
      await page.setViewportSize(size(width))
      const dimensions=await page.evaluate(async()=>{
        const img=document.images[0]
        await img.decode()
        return [img.naturalWidth,img.naturalHeight,img.width,img.height,devicePixelRatio]
      })
      assert.deepEqual(dimensions,[natural,1200,width,size(width).height,scale])
      if (steps===2) await frame(page)
      return shoot(label)
    }
    const first=await show(140,Number(wait[0]),'first')
    await show(400,Number(wait[1]),'large')
    const back=await show(140,Number(wait[2]),'back')
    await frame(page)
    const end=await shoot('end')
    record.firstBack=await compare(page,first,back)
    record.firstEnd=await compare(page,first,end)
    record.backEnd=await compare(page,back,end)
    assert.deepEqual(issues,[])
    return record
  } finally {await context.close()}
}

// Distinct PNG files are candidates for comparison. Encoding alone may differ.
export function variants(rows) {
  const groups=new Map()
  for (const {id,scale,texture,screens} of rows) {
    for (const [step,hash] of Object.entries(screens)) {
      const key=[id,scale,texture,step].join('-')
      if (!groups.has(key)) groups.set(key,new Set())
      groups.get(key).add(hash)
    }
  }
  return [...groups].filter(([,hashes])=>hashes.size>1).map(([key,hashes])=>[key,hashes.size])
}

export async function measure(engine,subset=Object.keys(works),reverse=false) {
  assert.ok(subset.length>0 && new Set(subset).size===subset.length)
  assert.ok(subset.every(id=>Object.hasOwn(works,id)))
  const dir=await mkdtemp(join(await outputFolder('work/continuity'),'plates-'))
  console.log('Results',relative(process.cwd(),dir))
  await withBrowser(engine,async browser=>{
    const rows=[]
    for (const id of subset) {
      const path=resolve('research/identity/shelf/art/'+id+'.svg')
      assert.equal(await realpath(path),path)
      const full=await readFile(path,'utf8')
      for (const scale of [1,2]) for (const texture of ['full','plain']) {
        const art=texture==='plain'?plain(id,full):full
        for (const wait of reverse?[...intervals].reverse():intervals) {
          const row=await sample(browser,dir,art,id,scale,texture,wait)
          rows.push(row)
          console.log(id,scale,texture,wait,row.firstBack.count,row.firstEnd.count,row.backEnd.count)
        }
      }
    }
    const report={engine,version:browser.version(),reverse,rows,variants:variants(rows)}
    console.log('PNG variants',JSON.stringify(report.variants))
    await writeFile(join(dir,'results.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const args=process.argv.slice(3)
  const reverse=args[0]==='--reverse'
  if (reverse) args.shift()
  await measure(process.argv[2],args.length?args:undefined,reverse)
}
