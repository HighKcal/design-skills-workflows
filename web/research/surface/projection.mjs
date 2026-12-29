// Which piece affects the light beyond the brass hoop?
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {withBrowser,visit,outputFolder,settle} from '../browser.mjs'

const out=await mkdtemp(join(await outputFolder('work'),'projection-'))
console.log(out)

function probe() {
  const n=sample.width
  const windowless=makeSunCatcher(Goldfish,{resolution:n,backdrop:false})
  const bytes=c=>c.getContext('2d').getImageData(0,0,n,n).data
  const mask=bytes(windowless.paint())
  const before=bytes(sample)
  // Rectangles on a 700-unit plate. Ignore the actual glass, joins,
  // hardware and every partly covered pixel within each rectangle.
  const areas={under:[240,620,462,700],lower:[505,470,700,700],upper:[520,255,700,430]}
  const offsets={}
  for(const [name,rect] of Object.entries(areas)) {
    const [left,top,right,bottom]=rect.map(v=>Math.floor(v*n/700))
    const region=offsets[name]=[]
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const p=(y*n+x)*4
      if(mask[p+3]===0)region.push(p)
    }
  }
  function count(pixels,region) {
    let high=0,at=null
    const changes={8:0,16:0,32:0}
    for(const p of region) {
      const r=before[p]-pixels[p],g=before[p+1]-pixels[p+1],b=before[p+2]-pixels[p+2]
      const delta=Math.max(r,g,b)
      for(const limit of [8,16,32])if(delta>=limit)changes[limit]++
      if(r+g+b>high) {
        high=r+g+b
        at=[p/4%n,Math.floor(p/4/n)]
      }
    }
    return {changes,high,at}
  }
  const readings=Goldfish.panes.map(({id})=>{
    const pixels=bytes(renderer.paint({[id]:'#000000'}))
    const row={id}
    for(const [name,region] of Object.entries(offsets))row[name]=count(pixels,region)
    return row
  })
  const after=bytes(renderer.paint())
  const restored=before.every((channel,i)=>after[i]===channel)
  const counts=Object.fromEntries(Object.entries(offsets).map(([k,v])=>[k,v.length]))
  return {n,areas,counts,restored,readings}
}

for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,b=>
  visit(b,'research/surface/fins/plate',{width:700,height:700},async(page,issues)=>{
    await page.goto(new URL('?res=1280',page.url()).href)
    await settle(page)
    const report=await page.evaluate(probe)
    await writeFile(join(out,engine+'.json'),JSON.stringify(report,null,2)+'\n')
    assert.deepEqual(issues,[])
    assert.equal(report.n,1280)
    assert.equal(report.readings.length,28)
    assert.ok(report.restored)
    for(const [name,size] of Object.entries(report.counts)){
      const top=report.readings.toSorted((a,b)=>b[name].changes[16]-a[name].changes[16])
      console.log(engine,name,size,top.slice(0,4).map(r=>[r.id,r[name].changes[16]]))
    }
  }))
