// Can the two shades from the arched window identify the material in a second painting?
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {withBrowser,visit,settle,outputFolder} from '../browser.mjs'
import {readGlass} from './tints.mjs'
import {swatches} from './glazing.mjs'

export const plate='research/surface/fins/plate'

// Frozen from the first 700 px study. Check the piece labels at those
// coordinates before looking for sampling areas at the new scale.
export const landmarks={
  crown:[187,232], jaw:[108,289], cheek:[158,308], nape:[257,221], back:[301,228],
  ridge:[363,274], gill:[259,292], scale:[314,297], side:[357,318], flank:[347,360],
  breast:[314,348], belly:[188,371], crest:[302,176], dorsal:[391,126], tip:[384,212],
  pelvic:[193,436], sleeve:[231,350], fan:[302,478], cuff:[281,357], streamer:[506,266],
  ribbon:[582,300], hem:[477,361], wave:[537,500], silk:[454,441], tassel:[446,526],
  pool:[311,595], crestwater:[332,555], deep:[441,584]
}

// Largest axis-aligned squares of pixel centres labelled as one pane.
// Measure the displayed pixels, not the resolution of the off-screen master.
export function mapPanes() {
  const size=preview.width
  const keys=Goldfish.panes.map(p=>p.id)
  const squares=Object.fromEntries(keys.map(id=>[id,{side:0}]))
  const columns=Array(size+1).fill(null)
  const lengths=new Uint16Array(size+1)
  for(let y=0;y<size;y++){
    let last=null,above=null,diagonal=0
    for(let j=1;j<=size;j++){
      const x=j-1
      const id=renderer.piece((x+.5)/size,(y+.5)/size)
      const prev=lengths[j], north=columns[j]
      const corner=id && id===last && id===above && id===north
      const side=corner?1+Math.min(diagonal,prev,lengths[j-1]):id?1:0
      lengths[j]=side
      columns[j]=id
      above=north
      diagonal=prev
      last=id
      if(id && side>squares[id].side)squares[id]={side,x:x-side+1,y:y-side+1}
    }
  }
  return keys.map(id=>({id,...squares[id]}))
}

function observe({squares,orders,pairs=false}) {
  const width=preview.width
  function read(input){
    if(input){
      renderer.paint(Object.fromEntries(squares.map(({id},i)=>[id,'#'+input[i]])))
      show()
    }
    const image=preview.getContext('2d').getImageData(0,0,width,width)
    return squares.map(({side,x,y})=>{
      const r=Math.min(Math.floor((side-1)/4),10)
      const rgb=[0,0,0,0], patch=[]
      for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){
        const at=((y+Math.floor(side/2)+v)*width+x+Math.floor(side/2)+u)*4
        for(let k=0;k<4;k++){
          const v=image.data[at+k]
          if(pairs)patch.push(v)
          rgb[k]+=v
        }
      }
      return {sum:rgb,mean:rgb.map(n=>Math.round(n/((2*r+1)**2))),patch}
    })
  }
  try {
    if(!pairs)return orders.map(input=>read(input).map(p=>p.mean))
    return orders.map(([a,b])=>{
      const ref=read(a), near=read(b)
      return ref.map((first,i)=>({
        sample:first.mean, near:near[i].mean,
        sameSum:first.sum.every((n,k)=>n===near[i].sum[k]),
        samePatch:first.patch.every((n,k)=>n===near[i].patch[k])
      }))
    })
  }
  finally {renderer.paint(overrides); show()}
}

const ids=Object.keys(landmarks)
const solid=swatches.map(ink=>ids.map(()=>ink))
const mixed=swatches.map((_,r)=>ids.map((_,i)=>swatches[(i+r)%swatches.length]))
const offByOne=swatches.map(hex=>hex.slice(0,4)+(parseInt(hex.slice(4),16)^1).toString(16).padStart(2,'0'))

// Only identify an exact, unique patch in this closed set, in this same view.
export function lookup(pixel,table) {
  assert.equal(pixel.length,4)
  assert.equal(pixel[3],255)
  const matches=table.flatMap((v,i)=>pixel.every((n,k)=>n===v[k])?[i]:[])
  return matches.length===1?matches[0]:null
}
function classify(one,table) {
  return one.map((pixel,i)=>lookup(pixel,table.map(line=>line[i])))
}

export async function locate(page,width) {
  const hit=await page.evaluate(points=>Object.values(points).map(([x,y])=>
    renderer.piece((x+.5)/700,(y+.5)/700)),landmarks)
  assert.deepEqual(hit,ids)
  assert.equal(await page.locator('canvas').evaluate(c=>c.width),width)
  const squares=await page.evaluate(mapPanes)
  assert.deepEqual(squares.map(q=>q.id),ids)
  assert.ok(squares.every(q=>q.side>0))
  return squares
}

function comparisons(squares,table,cycles,pairs) {
  const rows=[]
  for(const [i,area] of squares.entries()){
    // readGlass normally handles twelve panes at once. Here we compare
    // twelve colours at a single point using the same two local references.
    const repeat=rgb=>swatches.map(()=>rgb)
    const observed=swatches.map((_,dye)=>cycles[(dye-i%12+12)%12][i])
    const shades=table.map(set=>set[i])
    const stats=readGlass(observed,repeat(shades[11]),repeat(shades[5]))
    for(const [j,score] of stats.entries()) {
      const match=lookup(observed[j],shades)
      const pair=pairs[j][i]
      const other=lookup(pair.near,shades)
      rows.push({...area,j,...score,match,other,...pair,pixel:observed[j]})
    }
  }
  return rows
}

export async function probe(page,flat,width,out,name) {
  // Both surfaces use the normal display pipeline, including the
  // intermediate downscale at 280 CSS px. The 960 px master is unchanged.
  const route=flat?'/?view=flat':'/'
  const base=page.url()
  await page.goto(new URL(route,base).href)
  await settle(page)
  if(out)await page.screenshot({path:join(out,name+'.png')})
  const squares=await locate(page,width)
  const paint=orders=>page.evaluate(observe,{squares,orders})
  // The altered colours stay outside the reference table. Compare each with
  // its neighbour before rounding the average and before averaging at all.
  const orders=solid.map((line,j)=>[line,ids.map(()=>offByOne[j])])
  const pairs=await page.evaluate(observe,{squares,orders,pairs:true})
  const table=pairs.map(line=>line.map(p=>p.sample))
  const cycles=await paint(mixed)
  const rows=comparisons(squares,table,cycles,pairs)

  // Open an actual multicolour plate with two assignments swapped. Looking
  // only at the uniformly coloured references cannot reveal the exchange.
  const query=new URL(route,base)
  const original=mixed[0]
  const order=original.with(10,original[20]).with(20,original[10])
  for(const [i,id] of ids.entries())query.searchParams.set(id,order[i])
  await page.goto(query.href)
  await settle(page)
  if(out)await page.screenshot({path:join(out,name+'-exchange.png')})
  const [exchanged]=await paint([null])
  const result=classify(exchanged,table)
  assert.deepEqual(result,order.map(color=>swatches.indexOf(color)))
  const changed=ids.filter((id,i)=>swatches[result[i]]!==original[i])
  assert.deepEqual(changed,['breast','ribbon'])
  return rows
}

export function report(rows) {
  const unknown=rows.filter(r=>r.j!==5 && r.j!==11)
  return {
    n:unknown.length,
    rawWrong:unknown.filter(r=>r.raw!==r.j).length,
    undecided:unknown.filter(r=>r.dye===null).length,
    wrong:unknown.filter(r=>r.dye!==null&&r.dye!==r.j).length,
    all:rows.length,
    matches:rows.filter(r=>r.match===r.j).length,
    collisions:rows.filter(r=>r.other!==null).length,
    equalSum:rows.filter(r=>r.sameSum).length,
    equalPatch:rows.filter(r=>r.samePatch).length
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const out=await mkdtemp(join(await outputFolder('work'),'fins-'))
  console.log(out)
  const data=[]
  for(const engine of ['chromium','firefox','webkit'])await withBrowser(engine,b=>
    visit(b,plate,{width:700,height:700},async(page,issues)=>{
      for(const width of [700,280]){
        await page.setViewportSize({width,height:width})
        for(const flat of [false,true]){
          const mode=flat?'flat':'glass'
          const name=[engine,width,mode].join('-')
          const rows=await probe(page,flat,width,out,name)
          console.log(name,JSON.stringify(report(rows)))
          data.push({engine,width,mode,rows})
          await writeFile(join(out,'results.json'),JSON.stringify(data))
        }
      }
      assert.deepEqual(issues,[])
    }))
  for(const mode of ['glass','flat']){
    const rows=data.filter(d=>d.mode===mode).flatMap(d=>d.rows)
    const stats=report(rows)
    console.log(mode,stats)
    assert.equal(stats.matches,stats.all)
  }
}
