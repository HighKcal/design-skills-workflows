// From web/ run ./with-env node runs/0005/checks/trace/obscured.mjs
// Synthetic controls only. Each screenshot contains one leaf and its two joined copies.
import assert from 'node:assert/strict'
import {mkdtemp, writeFile} from 'node:fs/promises'
import {withBrowser, outputFolder} from '../../../../research/browser.mjs'
import {screenshotReader} from './pixels.mjs'
import facts from '../../frozen/bench/y/facts.json' with {type:'json'}

const {sleeves,joining_edges}=facts
const variants=[[0,0],[4,8],[-4,8],[4,30],[-4,30]]
const marks=['bare','badge','away','hairline','blank','moved','pointer','off']
const scales=[.8,2,4]
const observations=[]
const examples=process.argv.includes('--examples') ? await mkdtemp((await outputFolder('work/0005'))+'/obscured-') : null
if(examples) console.error('Sample PNGs',examples)

// Hold the base bitmap fixed while changing the annotation layer. The band centre
// uses a smooth bend of signed height dx, tapering off at |y-70| = reach.
function paint({sleeve,edge,s,dx,reach}) {
  const base=document.querySelector('#base'), annotation=document.querySelector('#mark')
  base.width=annotation.width=innerWidth
  base.height=annotation.height=innerHeight
  const b=base.getContext('2d'), a=annotation.getContext('2d')
  const X=sleeve.band_x
  const leaves=[[0,false],[110,edge==='left'],[210,edge==='right']]
  const smooth=x=>x*x*(3-2*x)
  for(const [start,flip] of leaves) {
    b.fillStyle='#ead8b9'
    b.fillRect(start*s,0,100*s,140*s)
    b.fillStyle='#a4785d'
    for(let j=0;j<base.height;j++) {
      const y=(j+.5)/s, k=Math.floor(y/35), t=y/35-k
      const d=Math.abs(y-70)
      const bump=d<reach ? dx*(1-smooth(Math.max(0,(d-2)/(reach-2)))) : 0
      const x=X[k]+(X[k+1]-X[k])*smooth(t)+bump
      const left=Math.round((x-5)*s)
      b.fillRect(start*s+(flip ? 90*s-left : left), j, 10*s, 1)
    }
  }
  a.scale(s,s)
  a.textAlign='center'
  a.textBaseline='middle'
  a.font='bold 4px sans-serif'
  window.annotate=mode=>{
    annotation.hidden=mode==='off' // Hide the last layer without clearing or redrawing the band.
    if(annotation.hidden)return
    a.clearRect(0,0,310,140)
    for(const [start,flip] of leaves) {
      const at=x=>start+(flip ? 100-x : x)
      const x=at(X[2]+(mode==='moved'?6:0))
      if(mode==='badge'||mode==='away') {
        const y=mode==='badge'?70:55
        a.fillStyle='#101c25'
        a.fillRect(at(50)-7,y-5,14,10)
        a.fillStyle='white'
        a.fillText(String(X[2]),at(50),y)
      } else if(mode==='hairline') {
        a.fillStyle='#101c25'
        a.fillRect(x-.5,60,1,20)
      } else if(['pointer','moved','blank'].includes(mode)) {
        a.fillStyle='#fffdf7'
        a.fillRect(x-17,60,34,20)
        if(mode==='blank')continue
        a.fillStyle='#101c25'
        a.fillText(String(X[2]),x,64)
        a.fillRect(x-1,67,2,9)
      }
    }
  }
}

// Independent check on decoded PNG pixels. Compare exact RGBA values across
// the whole frame and across every sampled y row, without using the generator.
async function compare({png,mark,reference,s}) {
  const image=new Image()
  image.src='data:image/png;base64,'+png
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=image.width
  canvas.height=image.height
  const c=canvas.getContext('2d')
  c.drawImage(image,0,0)
  const rgba=c.getImageData(0,0,image.width,image.height).data
  const pixels=new Uint32Array(rgba.buffer)
  if(mark==='bare')window.original=pixels
  if(reference) {
    window.baselines ??= {}
    window.baselines[mark]=pixels
  }
  const equal=(other,from=0,to=pixels.length)=>{
    for(let i=from;i<to;i++)if(pixels[i]!==other[i])return false
    return true
  }
  const y=Math.round(70*s), w=image.width
  const xs=[]
  for(let x=0;x<100*s;x++){
    const i=4*(y*w+x)
    if(rgba[i]===164 && rgba[i+1]===120 && rgba[i+2]===93) xs.push(x)
  }
  const match=window.baselines[mark]
  return {
    sameFrame:equal(match),
    sameRows:equal(match,Math.floor(68.5*s)*w,Math.ceil(71.5*s)*w),
    restored:equal(window.original),
    centre:xs.length===10*s ? (xs[0]+xs.at(-1)+1)/(2*s) : null
  }
}

async function run(browser,screenshotReader) {
  const context=await browser.newContext({offline:true,deviceScaleFactor:1})
  try {
    const page=await context.newPage(), second=await context.newPage()
    const measure=await screenshotReader(context)
    const baseline=new Map()
    await page.setContent('<style>canvas{position:absolute;inset:0}</style><canvas id="base"></canvas><canvas id="mark"></canvas>')
    console.error('Chromium',browser.version(),'DPR 1')
    for(const s of scales) {
      await page.setViewportSize({width:310*s,height:140*s})
      const boxes={single:[0,0,100*s,140*s],lid:[110*s,0,200*s,140*s]}
      for(const sleeve of sleeves)for(const edge of joining_edges)for(const [dx,reach] of variants) {
        await page.evaluate(paint,{sleeve,edge,s,dx,reach})
        for(const mark of marks) {
          await page.evaluate(name=>window.annotate(name),mark)
          const png=await page.screenshot()
          const m=await measure({png,boxes,sleeve,edge,save:false})
          const check=await second.evaluate(compare,{png:png.toString('base64'),mark,reference:dx===0,s})
          const orientation=edge==='left' ? -1 : 1
          const signed=[2,7,12].map((i,j)=>m.mmError[i]===null ? null : m.mmError[i]*[1,orientation,-orientation][j])
          const desc=[s,sleeve.id,edge,dx,reach,mark,signed].join(' ')
          if(!dx)baseline.set(mark,signed)
          const unchanged=signed.every((v,i)=>v===baseline.get(mark)[i])
          const covered=['blank','pointer','moved'].includes(mark)
          if(['bare','badge','away','off'].includes(mark)){
            // A dark badge can win even with the whole band exposed at mid-height.
            assert(check.centre!==null && Math.abs(check.centre-sleeve.band_x[2]-dx)<=.5/s+.01,desc)
          }
          if(mark==='off')assert(check.restored,desc)
          if(['bare','away','off'].includes(mark))
            assert(signed.every(v=>Math.abs(v-dx)<=.5/s+.01),desc)
          if(mark==='badge')assert(signed.every(v=>Math.abs(v+sleeve.band_x[2]-50)<7),desc)
          if(covered)assert.equal(check.centre,null,desc)
          if(mark==='blank') assert(signed.every(x=>x===null),desc)
          else assert(signed.every(Number.isFinite),desc)
          if(dx) {
            assert.equal(unchanged,covered||mark==='badge',desc)
            assert.equal(check.sameRows,covered,desc)
            assert.equal(check.sameFrame,covered&&reach===8,desc)
          }
          observations.push({mark,s,dx,reach,signed,unchanged,...check})
          if(examples && s===4 && sleeve.id==='F17' && edge==='left' && dx>=0)
            await writeFile(examples+'/'+reach+'-'+mark+'.png',png)
        }
      }
      console.error(s,'px/mm',observations.length,'screenshots')
    }
  } finally { await context.close() }
}

await withBrowser('chromium',browser=>run(browser,screenshotReader))

const n=scales.length*sleeves.length*joining_edges.length
assert.equal(observations.length,marks.length*variants.length*n)
const range=arr=>{
  const nums=arr.filter(Number.isFinite)
  if(!nums.length)return 'null'
  const fmt=v=>Math.abs(v)<.005?'0.00':v.toFixed(2)
  return [fmt(Math.min(...nums)),fmt(Math.max(...nums))].join('..')
}
console.log('mark\tdx0_mm\tdx+4_mm\tdx-4_mm\tabs_dx0_mm\tunchanged_readings\tidentical_rows\tidentical_short\tidentical_long')
for(const mark of marks) {
  const current=observations.filter(r=>r.mark===mark)
  const readings=dx=>current.filter(r=>r.dx===dx).flatMap(r=>r.signed)
  const count=(rows,key)=>rows.filter(r=>r[key]).length+'/'+rows.length
  console.log([mark,...[0,4,-4].map(dx=>range(readings(dx))),
    range(readings(0).map(x=>x===null ? null : Math.abs(x))),
    count(current.filter(r=>r.dx),'unchanged'), count(current.filter(r=>r.dx),'sameRows'),
    ...[8,30].map(reach=>count(current.filter(r=>r.reach===reach),'sameFrame'))
  ].join('\t'))
}
