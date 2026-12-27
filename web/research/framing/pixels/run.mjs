// Run from web/. A capture is ready only after its complete manifest has been written.
import assert from 'node:assert/strict'
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { crc32 } from 'node:zlib'
import { sheets, marker, html } from './scenes.mjs'
import { inspect } from './measure.mjs'
import { regression } from './geometry.mjs'

const root=process.cwd()
const [action,id,...extra]=process.argv.slice(2)
assert(basename(root)==='web' && realpathSync(root)===root, 'Start in web/')
assert(!extra.length && ((action==='capture' && id===undefined) ||
  (action==='check' && /^run-[A-Za-z0-9]{6}$/.test(id))), 'Use capture or check run-XXXXXX')

function directory(parent, name, create=false) {
  const path=join(parent,name)
  if (create) {
    try { mkdirSync(path) } catch (error) { if (error.code!=='EEXIST') throw error }
  }
  assert(lstatSync(path).isDirectory() && realpathSync(path)===path, 'Expected a dedicated directory')
  return path
}
function file(path, limit=16*1024*1024) {
  const stat=lstatSync(path)
  assert(stat.isFile() && stat.size>0 && stat.size<=limit && realpathSync(path)===path, 'Invalid input file')
  return readFileSync(path)
}
function loadModule(name) {
  const path=join(root,'research',name)
  assert(realpathSync(path)===path && lstatSync(path).isFile())
  return import(pathToFileURL(path))
}
const write=(path,data) => writeFileSync(path,data,{flag:'wx'})
const base='work/framing-pixels'.split('/').reduce((p,n)=>directory(p,n,action==='capture'),root)
const engines=['chromium','firefox','webkit']
const matrix=engines.flatMap(engine => sheets.flatMap(sheet => [1,2].map(dpr =>
  ({engine,sheet,dpr,key:`${sheet.name}-${engine}-${dpr}`}))))

assert.deepEqual(sheets.map(s=>s.tests.length),[20,20,12])
assert.equal(new Set(sheets.flatMap(s=>s.tests.map(t=>t.id))).size,52)
assert.equal(new Set(matrix.map(m=>m.key)).size,18)
for (const {tests} of sheets) for (const t of tests) assert(/^[a-z0-9-]+$/.test(t.id))

function validate({key,dpr,sheet}, record) {
  assert.equal(record.key,key)
  assert.equal(record.dpr,dpr)
  assert(typeof record.version==='string' && record.version.length>0)
  assert.deepEqual(record.layout.map(t=>t.id),sheet.tests.map(t=>t.id))
  for (const [i,t] of sheet.tests.entries()) {
    const item=record.layout[i]
    const [x,y,w,h]=item.rect, [l,top,r,bottom]=t.cell
    assert.deepEqual(item.source,t.source)
    assert(item.complete===true && item.fit==='cover')
    assert.equal(item.rendering,t.css.includes('image-rendering:pixelated')?'pixelated':'auto')
    // Computed style serializes fractional percentages with engine-specific precision.
    const pair=item.position.split(' ')
    assert.equal(pair.length,2)
    pair.forEach((v,a)=>{
      assert(/^[0-9]+(?:[.][0-9]+)?%$/.test(v))
      assert(Math.abs(parseFloat(v)-t.pos[a])<.0001,'Wrong placement '+t.id)
    })
    assert(item.rect.length===4 && item.rect.every(Number.isFinite) && w>0 && h>0)
    assert(x>=l && y>=top && x+w<=r && y+h<=bottom)
    assert.deepEqual(item.padding,t.id==='edge1'?[12,12]:[0,0])
  }
}

// Use only fixture names defined in this module. No path from the manifest is opened.
function sources(dir, create) {
  return sheets.map(sheet => {
    const site=directory(dir,sheet.name,create)
    const names=['index.html',...sheet.tests.map(t=>t.id+'.png')]
    return names.map((name,i) => {
      const path=join(site,name)
      if (create) write(path,i===0?html(sheet):marker(sheet.tests[i-1]))
      return crc32(file(path))
    })
  })
}

async function capture() {
  const dir=mkdtempSync(join(base,'run-'))
  for (const key of ['TMPDIR','HOME','XDG_CACHE_HOME','XDG_CONFIG_HOME','XDG_DATA_HOME'])
    process.env[key]=directory(dir,key,true)
  const { visit,withBrowser }=await loadModule('browser.mjs')
  const fixtures=sources(dir,true), frames=[]
  for (const name of engines) await withBrowser(name,async browser => {
    assert.equal(browser.browserType().name(),name)
    for (const m of matrix.filter(m=>m.engine===name)) {
      const {key,sheet,dpr}=m
      await visit(browser,join(dir,sheet.name),sheet.viewport,async (page,problems) => {
        const record=await page.evaluate(() => ({
          dpr:window.devicePixelRatio,
          layout:[...document.images].map(img => {
            const {x,y,width,height}=img.getBoundingClientRect(), style=getComputedStyle(img)
            return {id:img.id,source:[img.naturalWidth,img.naturalHeight],rect:[x,y,width,height],
              complete:img.complete,rendering:style.imageRendering,position:style.objectPosition,
              fit:style.objectFit,padding:[parseFloat(style.paddingLeft),parseFloat(style.paddingRight)]}
          })
        }))
        const png=await page.screenshot({scale:'device'})
        assert.deepEqual(problems,[])
        const frame={key,version:browser.version(),crc:crc32(png),...record}
        validate(m,frame)
        write(join(dir,key+'.png'),png)
        frames.push(frame)
      },{deviceScaleFactor:dpr})
    }
  })
  assert.equal(frames.length,18)
  write(join(dir,'capture.json'),JSON.stringify({schema:2,sheets,fixtures,frames},null,2))
  console.log('Inspect 18 screenshots in',relative(root,dir))
  console.log('./with-env node',relative(root,process.argv[1]),'check',basename(dir))
}

async function check() {
  const dir=directory(base,id)
  const input=JSON.parse(file(join(dir,'capture.json'),1024*1024))
  assert(input.schema===2 && isDeepStrictEqual(input.sheets,sheets), 'Fixture mismatch')
  assert.deepEqual(input.frames.map(f=>f.key),matrix.map(m=>m.key))
  for (const engine of engines) {
    const versions=input.frames.filter(f=>f.key.includes('-'+engine+'-')).map(f=>f.version)
    assert.equal(new Set(versions).size,1,'Mixed engine versions')
  }
  const {coverPlan}=await loadModule('framing/cover.js')
  const results=matrix.flatMap((m,i) => {
    const frame=input.frames[i]
    validate(m,frame)
    const png=file(join(dir,m.key+'.png'))
    assert.equal(crc32(png),frame.crc,'Screenshot mismatch '+m.key)
    return inspect(coverPlan,m,frame,png)
  })
  assert.equal(results.length,312)
  assert.equal(new Set(results.map(r=>r.key+'/'+r.id)).size,312)
  assert.deepEqual(input.fixtures,sources(dir,false),'Source images or HTML changed')
  const checks=regression(coverPlan)
  const diagnostics=sheets.map(({name}) => {
    const rows=results.filter(r=>r.sheet===name)
    const edges=rows.map(r=>r.error).filter(Number.isFinite)
    return {sheet:name,cells:rows.length,equalMasks:rows.filter(r=>r.diff===0).length,
      measured:edges.length,maxEdge:edges.length?Math.max(...edges):null,maxGap:Math.max(...rows.map(r=>r.furthest))}
  })
  const panorama=matrix.filter(m=>m.sheet.name==='sweep').map(({key,engine,dpr}) => {
    const widths=results.filter(r=>r.key===key && r.id.startsWith('pano'))
      .map(({observed:v})=>v?(v[2]-v[0])/dpr:null)
    return {engine,dpr,widths}
  })
  const out=mkdtempSync(join(dir,'result-'))
  write(join(out,'report.json'),JSON.stringify({checks,diagnostics,panorama,results},null,2))
  console.log('Geometry checks',checks)
  console.table(diagnostics)
  for (const row of panorama) console.log('Panorama CSS px',row.engine,row.dpr,row.widths)
  console.log('Pixel diagnostics',relative(root,join(out,'report.json')))
}
try {
  if (action==='capture') await capture()
  else await check()
} catch (error) {
  console.error(error.message)
  process.exitCode=1
}
