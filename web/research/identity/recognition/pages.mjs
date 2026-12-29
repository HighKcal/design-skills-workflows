// A real scroll into each shop, plus explicit browser-only diagnostic changes.
// No editing of PNGs. The normal sites keep their mastheads and shop names.
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,withBrowser,visit,settle} from '../../browser.mjs'

export const viewport={width:1280,height:448}
const stores={P:'binding',Q:'jong',R:'midnight'}
const paper={P:'#faf7ef',Q:'#fff5bd',R:'#101d29',plain:'#f9f7ee'}
const extract=`
  body{color:#24282b!important;background:#f9f7ee!important}
  header,.chapter>:not(.prose),.prose>:not(.extract){display:none}
  .chapter{width:100%}
  .prose{margin:0 auto}
  .chapter .extract{font-family:var(--myeongjo);font-weight:500}`

function readScene(mode) {
  const target=mode==='home'?'.spread':mode==='book'?'.product':'.extract'
  const scene=document.querySelector(target)
  const rect=e=>{
    const {x,y,width,height}=e.getBoundingClientRect()
    return [x,y,width,height]
  }
  const text=[],cut=[]
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
  for(let n=walker.nextNode();n;n=walker.nextNode()){
    if (!n.data.trim()||getComputedStyle(n.parentElement).visibility!=='visible')continue
    const range=new Range()
    range.selectNodeContents(n)
    const boxes=[...range.getClientRects()].filter(b=>b.height&&b.width&&b.bottom>0&&b.top<innerHeight)
    if(boxes.length)text.push(n.data.trim())
    if(boxes.some(b=>b.top<0||b.bottom>innerHeight||b.left<0||b.right>innerWidth))
      cut.push(n.data.trim())
  }
  const box=scene.getBoundingClientRect()
  const contains=sel=>{
    const el=document.querySelector(sel)
    if(!el)return false
    const b=el.getBoundingClientRect()
    return b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth
  }
  return {
    y:box.top,end:box.bottom,scroll:scrollY,overflow:document.documentElement.scrollWidth-innerWidth,
    title:mode==='read'||contains(mode==='home'?'#theme':'#title'),
    text,cut,geometry:[scene,...scene.querySelectorAll('*')].map(rect),
    covers:[...scene.querySelectorAll('.cover img')].filter(i=>i.offsetWidth).map(i=>i.getAttribute('src'))
  }
}

async function surface(page,bytes) {
  return page.evaluate(async b64=>{
    const image=new Image()
    image.src='data:image/png;base64,'+b64
    await image.decode()
    const canvas=document.createElement('canvas')
    const ctx=canvas.getContext('2d')
    ctx.drawImage(image,0,0)
    return '#'+[...ctx.getImageData(0,0,1,1).data].slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join('')
  },bytes.toString('base64'))
}

export async function collect(browser) {
  const images={},notes={}
  await visit(browser,'research/identity/shelf',viewport,async(page,issues)=>{
    async function capture(id,mode,key) {
      await settle(page)
      const scene=await page.evaluate(readScene,mode)
      const y=scene.y+(mode==='home'?40:0)
      assert.ok(y<=0&&y>-1.01&&scene.end>=viewport.height,id+' framing')
      if(mode!=='read')assert.deepEqual(scene.cut,[],id+' clipped copy')
      assert.equal(scene.overflow,0)
      assert.ok(scene.title,id+' missing title')
      assert.doesNotMatch(scene.text.join(' '),/여백책방|종종책방|자정서점|담을 서가/)
      const bytes=await page.screenshot({caret:'hide',animations:'disabled'})
      const color=await surface(page,bytes)
      assert.equal(color,paper[key],id+' corner')
      images[id]=bytes
      notes[id]={...scene,color}
    }
    for (const [key,shop] of Object.entries(stores)) {
      for (const mode of ['home','book','read']) {
        if(key==='R'&&mode!=='book')continue
        const target={home:'.spread',book:'.product',read:'.extract'}[mode]
        const view=mode==='home'?mode:mode+'&book=coast'
        await page.goto(new URL('?shop='+shop+'&view='+view,page.url()).href)
        if(mode==='read')await page.addStyleTag({content:extract})
        await settle(page)
        // Let both complete home actions fit, including the taller lead.
        await page.locator(target).evaluate((el,offset)=>
          scrollBy(0,Math.ceil(el.getBoundingClientRect().top)+offset),mode==='home'?40:0)
        const base=key+'-'+mode
        await capture(base,mode,mode==='read'?'plain':key)
        if(mode==='read'||key==='R')continue
        for(const variant of mode==='home'?['plain']:['plain','other']){
          const pigment=variant==='plain'?'plain':key==='P'?'Q':'P'
          const name=base+'-'+variant
          const style=await page.addStyleTag({content:target+'{background-color:'+paper[pigment]+'!important}'})
          try {
            await capture(name,mode,pigment)
            assert.deepEqual(notes[name].geometry,notes[base].geometry)
            assert.deepEqual(notes[name].text,notes[base].text)
          } finally {await style.evaluate(el=>el.remove())}
        }
      }
    }
    assert.deepEqual(issues,[])
  })
  assert.deepEqual(notes['P-home'].text,notes['Q-home'].text)
  for(const key of ['Q','R']){
    assert.deepEqual(notes['P-book'].text,notes[key+'-book'].text)
    assert.deepEqual(notes['P-book'].covers,notes[key+'-book'].covers)
  }
  assert.deepEqual(notes['P-home'].covers,notes['Q-home'].covers)
  assert.equal(notes['P-home'].covers.length,2)
  assert.equal(notes['P-book'].covers.length,1)
  assert.ok(notes['P-home'].covers.every(path=>!notes['P-book'].covers.includes(path)))
  assert.ok(images['P-read'].equals(images['Q-read']),'Two possible origins must render the same page')
  return {images,notes}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const dir=await mkdtemp(join(await outputFolder('work/recognition'),'source-'))
  console.log(relative(process.cwd(),dir))
  await withBrowser('chromium',async browser=>{
    const {images,notes}=await collect(browser)
    for (const [id,bytes] of Object.entries(images)) await writeFile(join(dir,id+'.png'),bytes)
    await writeFile(join(dir,'layout.json'),JSON.stringify(notes))
    console.log(browser.version(),Object.keys(images).length)
  })
}
