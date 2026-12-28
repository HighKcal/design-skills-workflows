// Locate the fish in full-page screenshots. The inspection sheet copies the original
// pixels at 1:1 from each box, with room for a tail. Never show this to the readers.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { outputFolder, withBrowser } from '../../../../research/browser.mjs'
import { kind, lookup, sides, engines } from '../facts.mjs'
import { readFish } from '../curtains.mjs'

function sheet({jobs,cellWidth,cellHeight}) {
  const page = document.createElement('canvas')
  const gap = 4
  page.width = (cellWidth + gap) * 8
  page.height = (cellHeight + gap) * jobs.length
  const c = page.getContext('2d')
  c.fillStyle = '#283746'
  c.fillRect(0,0,page.width,page.height)
  return (async () => {
    const contrast = []
    for (const [y,{rows,bytes}] of jobs.entries()) {
      const img = new Image()
      img.src = 'data:image/png;base64,' + bytes
      await img.decode()
      const step = []
      for (const [x,{box,pupil:[u,v],radius:r}] of rows.entries()) {
        const [l,t,a,b] = box
        const left = Math.floor((l+a-cellWidth)/2)
        const top = Math.floor((t+b-cellHeight)/2)
        const dx = gap/2+x*(gap+cellWidth), dy = gap/2+y*(gap+cellHeight)
        if (!(left <= l && top<=t && a<=left+cellWidth && b<=top+cellHeight &&
              u>=0 && v>=0 && u < img.width && v < img.height && r>0))
          throw Error('Verify screenshot and eye coordinates')
        // Do not let fragments of a neighbouring fish fill a larger cell.
        const ox = Math.floor(l)-1, oy = Math.floor(t)-1
        const w = Math.ceil(a)-ox+1, h = Math.ceil(b)-oy+1
        c.drawImage(img,ox,oy,w,h,dx+ox-left,dy+oy-top,w,h)
        const rr = Math.ceil(r*1.7)
        const px = c.getImageData(dx+Math.floor(u)-left-rr, dy+Math.floor(v)-top-rr,
          rr*2+1,rr*2+1).data
        const values = []
        for (let i=0;i<px.length;i+=4) values.push(.213*px[i]+.715*px[i+1]+.072*px[i+2])
        // Only a way to prioritize inspection. A flower in front may also have high contrast.
        step.push(Math.round(Math.max(...values)-Math.min(...values)))
      }
      contrast.push(step)
    }
    return {image:page.toDataURL('image/png').split(',')[1],contrast}
  })()
}

const work = await mkdtemp(join(await outputFolder('work/0005'),'fish-'))
console.log('Sheets',relative(process.cwd(),work))
const results = []
await withBrowser('chromium',async browser=>{
  const context = await browser.newContext({offline:true,deviceScaleFactor:1})
  try {
    const page = await context.newPage()
    for (const base of process.argv.slice(2)) {
      assert.match(base,/^work\/0005\/matrix-[\w-]+$/)
      assert.equal(await realpath(base),resolve(base))
      const {engine,trials} = JSON.parse(await readFile(join(base,'matrix.json'),'utf8'))
      assert.ok(engines.includes(engine))
      for (const {pair,side,width,states} of trials) {
        if (kind(pair)!=='x') continue
        assert.ok([...sides,'A','B'].includes(side) && [1440,390].includes(width))
        const folder = [pair,side,width].join('-')
        const jobs = []
        for (const [i,{observed:{key,rows}}] of states.entries()) {
          const path = join(base,folder,String(i+1).padStart(2,'0')+'.png')
          assert.equal(await realpath(path),resolve(path))
          assert.deepEqual(readFish(rows),lookup(pair,key).fish)
          rows.sort((a,b)=>a.x-b.x)
          jobs.push({key,rows,bytes:(await readFile(path)).toString('base64')})
        }
        assert.equal(jobs.length,12)
        const rows = jobs.flatMap(job=>job.rows)
        assert.equal(rows.length,72)
        const size = i=>10+Math.ceil(Math.max(...rows.map(f=>f.box[i+2]-f.box[i])))
        const {image,contrast} = await page.evaluate(sheet,{jobs,cellWidth:size(0),cellHeight:size(1)})
        const file = engine+'-'+folder+'.png'
        await writeFile(join(work,file),Buffer.from(image,'base64'),{flag:'wx'})
        const entries = contrast.flatMap((line,j)=>line.map((delta,i)=>({key:jobs[j].key,
          image:j+1,slot:i+1,delta})))
        const {image:n,slot,delta} = entries.toSorted((a,b)=>a.delta-b.delta)[0]
        console.log(file,entries.length,'smallest range near a pupil',delta,'frame',n,'slot',slot)
        results.push({file,entries})
      }
    }
  } finally { await context.close() }
})
assert.ok(results.length)
await writeFile(join(work,'eyes.json'),JSON.stringify(results,null,2)+'\n',{flag:'wx'})
