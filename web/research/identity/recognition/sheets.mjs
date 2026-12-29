// One lossless contact sheet per independent inspection. Only this PNG is shown.
import assert from 'node:assert/strict'
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {withBrowser,settle,outputFolder} from '../../browser.mjs'
import {collect,viewport} from './pages.mjs'
import {draw,corner} from './lineup.mjs'

const gutter=72,gap=12
const bounds={width:gutter+viewport.width,height:viewport.height*3+gap*2}
const data=bytes=>'data:image/png;base64,'+bytes.toString('base64')

function ticket(pin) {
  assert.match(pin,/^[1-9]\d{3}$/)
  return `<small style="position:absolute;bottom:16px;left:0;width:${gutter}px;
    text-align:center;font:600 20px/1 'Liberation Sans',sans-serif;color:#454545">${pin}</small>`
}

export async function sheet(page,marks,panels,pin) {
  assert.match(marks,/^(KM|MK)X$/)
  assert.equal(panels.length,3)
  await page.setViewportSize(bounds)
  const style=`body{margin:0;background:#ddd;display:grid;grid-template-columns:${gutter}px 1fr;
    row-gap:${gap}px}b{display:grid;place-items:center;font:700 36px/1 'Liberation Sans',sans-serif;
    background:white;color:#131313}img{display:block}`
  const html=panels.map((bytes,i)=>`<b>${marks[i]}</b><img src="${data(bytes)}">`).join('')
  await page.setContent('<!doctype html><style>'+style+'</style>'+html+ticket(pin))
  await settle(page)
  assert.equal(await page.locator('b').allTextContents().then(a=>a.join('')),marks)
  return page.screenshot()
}

// Compare the decoded screen area in a saved sheet with each source, at 1:1.
// The left strip is checked separately against an independently rendered label strip.
export async function checkPixels(page,bytes,panels,labels) {
  const evidence=[bytes,...panels,labels].map(data)
  const different=await page.evaluate(async({evidence,bounds,viewport,gap,gutter})=>{
    const pictures=await Promise.all(evidence.map(async url=>{
      const img=new Image()
      img.src=url
      await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=img.width
      canvas.height=img.height
      const ctx=canvas.getContext('2d')
      ctx.drawImage(img,0,0)
      return {ctx,width:img.width,height:img.height}
    }))
    const target=pictures.shift(),key=pictures.pop()
    const mismatch=(source,x,y)=>{
      const {width,height}=source
      const a=target.ctx.getImageData(x,y,width,height).data
      const b=source.ctx.getImageData(0,0,width,height).data
      return a.some((n,i)=>n!==b[i])
    }
    const errors=[]
    if(target.width!==bounds.width||target.height!==bounds.height)errors.push('sheet')
    if(key.width!==gutter||key.height!==bounds.height||mismatch(key,0,0))errors.push('labels')
    pictures.forEach((img,i)=>{
      if(img.width!==viewport.width||img.height!==viewport.height||
        mismatch(img,gutter,(viewport.height+gap)*i))errors.push('panel '+(i+1))
    })
    return errors
  },{evidence,bounds,viewport,gap,gutter})
  assert.deepEqual(different,[])
}

export async function labelStrip(page,marks,pin) {
  const rows=[...marks].map(m=>`<div>${m}</div>`).join('')
  await page.setViewportSize({width:gutter,height:bounds.height})
  await page.setContent(`<!doctype html><style>body{background:#ddd;margin:0}
   div{height:${viewport.height}px;display:flex;align-items:center;justify-content:center;
   background:#fff;color:#131313;font:700 36px/1 'Liberation Sans',sans-serif}
   div+div{margin-top:${gap}px}</style>${rows}${ticket(pin)}`)
  await settle(page)
  return page.screenshot()
}

export async function build() {
  const rows=await draw()
  const dir=await mkdtemp(join(await outputFolder('work/recognition'),'lineup-'))
  console.log(relative(process.cwd(),dir))
  await withBrowser('chromium',async browser=>{
    const {images,notes}=await collect(browser)
    const page=await browser.newPage({deviceScaleFactor:1})
    for(const row of rows) {
      const paths=row.panels.map(id=>images[id])
      const labels=await labelStrip(page,row.marks,row.pin)
      const content=await sheet(page,row.marks,paths,row.pin)
      const folder=join(dir,row.id)
      await mkdir(folder)
      const dest=join(folder,'page.png')
      await writeFile(dest,content,{flag:'wx'})
      await checkPixels(page,await readFile(dest),paths,labels)
      row.byColor=corner(row,notes)
    }
    await writeFile(join(dir,'source.json'),JSON.stringify({version:browser.version(),notes,rows}))
    console.log(rows.length,'sheets verified')
  })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await build()
