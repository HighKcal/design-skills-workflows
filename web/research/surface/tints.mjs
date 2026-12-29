// For this static drawing only. The editor and file use different pixel grids.
// Keep separate dark/light readings at each position in each renderer.
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,settle,visit,withBrowser} from '../browser.mjs'
import {visitFile} from '../local-file.mjs'
import {watchDownloads} from '../downloads.mjs'
import {studio,swatches,names,inks,inspect,assertStudio,receive} from './glazing.mjs'

const rgb=swatches.map(hex=>hex.match(/../g).map(c=>parseInt(c,16)))
const distance=(a,b)=>Math.hypot(...b.map((v,k)=>a[k]-v))
const solid=x=>names.map(()=>x)
const rotation=t=>names.map((_,i)=>(i+t)%names.length)
const wrong=(a,b)=>a.flatMap((v,i)=>v===b[i]?[]:[i+1])

function checkSample(pixels) {
  assert.equal(pixels.length,names.length)
  for(const row of pixels) {
    assert.equal(row.length,4)
    assert.equal(row[3],255)
    assert.ok(row.every(c=>Number.isInteger(c)&&c>=0&&c<=255))
  }
}
export function readGlass(art,low,high) {
  for(const group of [art,low,high])checkSample(group)
  return art.map((pixel,i)=>{
    const transfer=shade=>shade.map((v,k)=>{
      const span=high[i][k]-low[i][k]
      assert.ok(span>=50,'Indistinct calibration pair at piece '+(i+1))
      return low[i][k]+span*(v-rgb[11][k])/(rgb[5][k]-rgb[11][k])
    })
    const raw=rgb.map(r=>distance(pixel,r))
    const fit=rgb.map((r,j)=>({j,error:distance(pixel,transfer(r))})).sort((a,b)=>a.error-b.error)
    const [{j,error},runner]=fit
    const clear=error<=6 && runner.error-error>=12
    return {raw:raw.indexOf(Math.min(...raw)),dye:clear?j:null,error,gap:runner.error-error}
  })
}

// Repaint just the specified words at their export size on a separate canvas.
// This comparison does not judge the readability or correctness of a font.
export async function words(page,bytes,colors) {
  return page.evaluate(async ({png,names,inks,colors})=>{
    const image=new Image()
    image.src='data:image/png;base64,'+png
    await image.decode()
    if(image.naturalWidth!==1080||image.naturalHeight!==1540)throw Error('Page size changed')
    const blank=()=>{
      const canvas=Object.assign(document.createElement('canvas'),{width:1080,height:1540})
      return canvas.getContext('2d',{willReadFrequently:true})
    }
    const got=blank(), expected=blank()
    got.drawImage(image,0,0)
    expected.fillStyle='#fffaf0'
    expected.fillRect(0,0,1080,1540)
    expected.fillStyle='#192f29'
    expected.textBaseline='middle'
    function mask(ctx,x,y,w) {
      const pixels=ctx.getImageData(x,y-29,w,58).data
      let result=''
      for(let i=0;i<pixels.length;i+=4)result+=pixels[i]<135?'x':' '
      if(!result.includes('x'))return ''
      return result
    }
    const result={part:[],dye:[]}
    function check(key,i,word,x,y,bold,width) {
      expected.font=(bold?'700':'500')+' 36px sans-serif'
      expected.fillText(word,x,y)
      const target=mask(expected,x-5,y,width)
      if(!target)throw Error('Empty text reference')
      if(mask(got,x-5,y,width)!==target)result[key].push(i+1)
    }
    for(const [i,label] of names.entries()){
      const y=1074+i%6*68
      check('part',i,label,i<6?122:633,y,true,193)
      check('dye',i,inks[colors[i]],i<6?373:884,y,false,135)
    }
    return result
  },{png:bytes.toString('base64'),names,inks,colors})
}

// Change only the proof renderer in one isolated, trusted page. The live
// controls, list, description and byte-for-byte download check stay intact.
export async function substitute(page,fault) {
  await page.evaluate(fault=>{
    const make=window.makeSheet
    window.makeSheet=colors=>{
      const {panels,palette}=pattern, {draw}=glass
      const swap=list=>list.with(10,list[11]).with(11,list[10])
      try {
        if(fault==='art')glass.draw=(ctx,dyes)=>draw(ctx,swap(dyes))
        if(fault==='dye'||fault==='chip'){
          const [a,b]=colors.slice(10)
          pattern.palette=palette.map((pair,i)=>{
            const other=palette[i===a?b:i===b?a:i]
            return fault==='chip'?[pair[0],other[1]]:[other[0],pair[1]]
          })
        }
        if(fault==='part')pattern.panels=panels.map((p,i)=>({...p,name:swap(panels)[i].name}))
        return make(fault==='all'?swap(colors):colors)
      } finally {
        pattern.panels=panels
        pattern.palette=palette
        glass.draw=draw
        window.makeSheet=make
      }
    }
  },fault)
}

export const faults=['art','chip','dye','part','all']
function flags(art,expected) {
  return wrong(art.map(v=>v.dye),expected)
}

export function verdict(row,low,high) {
  const {colors,state,file,text}=row
  const proof=readGlass(file.art,low.file.art,high.file.art)
  const editor=readGlass(state.art,low.state.art,high.state.art)
  const chips=file.chips.map(pixel=>rgb.findIndex(r=>distance(pixel,r)===0&&pixel[3]===255))
  return {
    invalid:{...text,chip:wrong(chips,colors),art:flags(proof,colors),editor:flags(editor,colors)},
    proof,editor
  }
}

export function expectFailureAt(fault='') {
  const expected={part:[],dye:[],chip:[],art:[],editor:[]}
  if(fault==='all')for(const k of ['dye','chip','art'])expected[k]=[11,12]
  else if(fault) {
    assert.ok(faults.includes(fault))
    expected[fault]=[11,12]
  }
  return expected
}

export async function assign(page,colors) {
  assert.equal(colors.length,12)
  for(const [i,c] of colors.entries()) {
    await page.locator('#all button').nth(i).click()
    await page.locator('.paints label').nth(c).click()
  }
  await settle(page)
  assertStudio(await inspect(page),colors,11,true)
}

async function snapshot(page,watch,colors,{out,label,fault}={}) {
  const state=await inspect(page)
  assertStudio(state,colors,11,true)
  if(fault)await substitute(page,fault)
  const {bytes,file}=await receive(page,watch,colors,{list:true})
  if(out)await writeFile(join(out,label+'.png'),bytes)
  const text=await words(page,bytes,colors)
  return {colors,state,file,text}
}

export async function chart(page,issues,{out,engine,width},rotations=12) {
  const watch=watchDownloads(page,{maxBytes:8*1024*1024})
  const rows=[]
  await page.locator('#bench').click()
  const collect=async(label,colors,fault)=>{
    if(!fault && label!=='again')await assign(page,colors)
    return snapshot(page,watch,colors,{out,label:engine+'-'+width+'-'+label,fault})
  }
  const low=await collect('dark',solid(11))
  const high=await collect('light',solid(5))
  for(const r of [low,high]) {
    assert.deepEqual(r.text,{part:[],dye:[]})
    assert.deepEqual(r.file.chips,r.colors.map(i=>[...rgb[i],255]))
  }
  const check=async(label,colors,fault)=>{
    const row=await collect(label,colors,fault)
    const {invalid,editor,proof}=verdict(row,low,high)
    assert.deepEqual(invalid,expectFailureAt(fault),engine+' '+width+' '+label)
    for(const [type,set] of Object.entries({editor,proof})){
      set.forEach(({raw,dye,error,gap},i)=>{
        rows.push([engine,width,label,type,i+1,colors[i],raw,dye,error.toFixed(3),gap.toFixed(3),
          Object.keys(invalid).filter(k=>(type==='editor')===(k==='editor')&&invalid[k].includes(i+1))
            .join('+')||'-'])
      })
    }
  }
  // Rotate in reverse order so the controls end with the two darkest blues.
  for(let j=rotations-1;j>=0;j--)await check('cycle'+j,rotation(j))
  for(const fault of faults)await check(fault,rotation(0),fault)
  await check('again',rotation(0))
  watch.close()
  assert.deepEqual(issues,[])
  return rows
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const out=await mkdtemp(join(await outputFolder('work'),'tints-'))
  console.log(out)
  const rows=[]
  for (const engine of ['chromium','firefox','webkit'])await withBrowser(engine,async b=>{
    for(const [width,height,open] of [[390,844,visitFile],[1440,900,visit]]) {
      rows.push(...await open(b,studio,{width,height},
        (page,issues)=>chart(page,issues,{engine,width,out}),{acceptDownloads:true}))
      console.log(engine,width,'ok')
    }
  })
  const header='engine width case from part expected raw adjusted error gap flags'.split(' ')
  await writeFile(join(out,'results.tsv'),[header,...rows].map(row=>row.join('\t')+'\n').join(''))
  for(const kind of ['editor','proof']){
    const all=rows.filter(row=>row[2].startsWith('cycle')&&row[3]===kind)
    console.log(kind,all.length,'raw errors',all.filter(row=>row[5]!==row[6]).length,
      'peak residual',Math.max(...all.map(row=>+row[8])),'minimum gap',Math.min(...all.map(row=>+row[9])))
  }
}
