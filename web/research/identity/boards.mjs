// Six independent viewing sheets. Keep file names off the rendered sheet.
import {join,relative,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile,realpath,mkdtemp,writeFile} from 'node:fs/promises'
import {withBrowser,settle,outputFolder} from '../browser.mjs'

export const boards=[
  ['a',140,['pool','moon','leaves','coast']],
  ['b',140,['coast','leaves','moon','pool']],
  ['c',96,['leaves','pool','coast','moon']],
  ['d',96,['moon','coast','pool','leaves']],
  ['e',210,['moon','pool','coast','leaves']],
  ['f',210,['leaves','coast','pool','moon']]
]

export async function render(browser,dir,night='moon') {
  if (!['dusk','moon'].includes(night)) throw Error('Unknown edition')
  const images={}
  for (const id of boards[0][2]) {
    const path=resolve('research/identity/shelf/art/'+(id==='moon'?night:id)+'.svg')
    if (await realpath(path)!==path) throw Error('Unexpected path')
    const data=await readFile(path)
    images[id]='<img src="data:image/svg+xml;base64,'+data.toString('base64')+'">'
  }
  for (const [key,width,order] of boards) {
    const page=await browser.newPage({viewport:{width:(width+24)*4,height:width*1.5+36}})
    try {
      await page.setContent('<style>body{margin:0;display:flex;justify-content:space-around;align-items:end;padding-top:18px;background:#eee}img{width:'+width+'px}</style>'+order.map(id=>images[id]).join(''))
      await settle(page)
      if (!await page.evaluate(width=>[...document.images].every(img=>img.naturalWidth && img.width===width
        && img.getBoundingClientRect().bottom===innerHeight),width)) throw Error('Unexpected sheet')
      await writeFile(join(dir,key+'.png'),await page.screenshot(),{flag:'wx'})
    } finally {await page.close()}
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const dir=await mkdtemp(join(await outputFolder('work/continuity'),'boards-'))
  console.log(relative(process.cwd(),dir))
  await withBrowser('chromium',browser=>render(browser,dir,process.argv[2]))
}
