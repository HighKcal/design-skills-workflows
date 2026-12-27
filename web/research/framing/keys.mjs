import assert from 'node:assert/strict'
import {mkdtemp} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {withBrowser, visit, settle, outputFolder} from '../browser.mjs'

const here=fileURLToPath(new URL('./keys/',import.meta.url))
const mode=process.argv[2]??'test'
const engine=process.argv[3]??'chromium'
if(!['render','test'].includes(mode))throw Error('Use render or test')
if(!['chromium','firefox','webkit'].includes(engine))throw Error('Choose a supported engine')
let views
if(mode==='render'){
  const root=await outputFolder('work/framing')
  views=await mkdtemp(root+'/keys-'+engine+'-')
  console.log(views)
}
const modes = ['full','crop','clip','label','gap','bridge','strip','tint','tiny','detail','swap']
const paired = ['full','bridge','strip','tint','detail','swap']
const mobile = {width:390,height:640}, desktop = {width:848,height:736}

async function open(page, name) {
  await page.goto(new URL('/?mode='+name, page.url()).href)
  await settle(page)
}
async function choose(page, set) {
  await page.getByRole('button',{name:'세트 '+set}).click()
  await settle(page)
}

await withBrowser(engine, async browser => {
  const initial = new Map()
  for (const size of [mobile,{width:480,height:736},{width:481,height:736},desktop]) {
    await visit(browser, here, size, async (page, problems) => {
      const names = size === mobile ? modes : size === desktop ? paired : ['detail','swap']
      let full
      for (const name of names) {
        await open(page, name)
        if (mode === 'test') {
          if (name==='swap') initial.set(size.width,await page.screenshot())
          if (name==='full') full = await page.screenshot()
          if (name==='detail' && full) assert.equal(full.equals(await page.screenshot()),size.width>480)
          await check(page, name, size)
        }
        else {
          const save = set => page.screenshot({path:views+'/'+size.width+'-'+name+'-'+set+'.png'})
          await save(1)
          if (paired.includes(name)) {
            await choose(page, 2)
            await save(2)
          }
        }
      }
      if (size===desktop) {
        await open(page,'swap')
        for (const [index,width] of [480,481,480,848].entries()) {
          await page.setViewportSize({width,height:736})
          await settle(page)
          if (mode==='test') {
            assert(initial.get(width).equals(await page.screenshot()), 'direct vs resized '+width)
            const {set,loaded} = await probe(page)
            assert.equal(set,'세트 1')
            assert.equal(loaded,width<=480?'/two.svg':'/one.svg')
            console.log(width, 'resize', set, loaded, 'matches direct')
          }
          else await page.screenshot({path:views+'/'+width+'-resize-'+index+'.png'})
        }
      }
      assert.deepEqual(problems,[])
    })
  }
})

async function probe(page) {
  return page.evaluate(async () => {
    const img = document.querySelector('img')
    await img.decode()
    const loaded = new URL(img.currentSrc)
    const source = [img.naturalWidth,img.naturalHeight]
    // The two local SVGs both define the same optional #detail viewBox.
    const [ox,oy,w,h] = loaded.hash==='#detail' ? [40,16,720,450] : [0,0,...source]
    const box = img.getBoundingClientRect()
    const parent = img.closest('.window').getBoundingClientRect()
    const heading = document.querySelector('h1')
    const title = heading.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(heading)
    const titleText = range.getBoundingClientRect()
    // This fixture always uses centered cover, no padding, borders or transforms on img.
    const k = Math.max(box.width/w,box.height/h)
    const x = box.left + (box.width-w*k)/2-ox*k
    const y = box.top + (box.height-h*k)/2-oy*k
    const map = (l,t,r,b)=> ({left:x+l*k,top:y+t*k,right:x+r*k,bottom:y+b*k})
    const tags = [map(92,78,228,170),map(572,78,708,170),map(306,352,494,458)]
    const cord = map(136,182,664,352), focus = map(400,405,400,405)
    const viewport = {left:0,top:0,right:innerWidth,bottom:innerHeight}
    const inside = (a,b) => a.left>=b.left && a.top>=b.top && a.right<=b.right && a.bottom<=b.bottom
    const apart = (a,b) => a.left>=b.right || a.top>=b.bottom || a.right<=b.left || a.bottom<=b.top
    const ok = (a, clip=true, avoid=title) => inside(a,box) && inside(a,viewport)
      && (!clip || inside(a,parent)) && apart(a,avoid)
    return {
      set:document.querySelector('[aria-pressed=true]').innerText,
      src:new URL(img.src).pathname, loaded:loaded.pathname+loaded.hash,
      source, center:ok(focus),
      hit:[160,640].every(u => document.elementFromPoint(x+u*k,y+207*k)===img),
      naive:tags.every(a=>ok(a,false)), tags:tags.every(a=>ok(a)),
      withCord:[...tags,cord].every(a=>ok(a)), textOnly:tags.every(a=>ok(a,true,titleText)),
      tagHeight:+(tags[2].bottom-tags[2].top).toFixed(2)
    }
  })
}

async function check(page,name,size) {
  const swapped = name==='swap' && size.width<=480
  const view = name==='detail' && size.width<=480 ? '#detail' : ''
  const first = await probe(page)
  assert.deepEqual(first.source,[800,500])
  assert.equal(first.set,'세트 1')
  assert.equal(first.src,'/one.svg')
  assert.equal(first.loaded,swapped?'/two.svg':'/one.svg'+view)
  assert.equal(first.center,name!=='clip')
  if (paired.includes(name)) assert.equal(first.hit, name!=='bridge')
  assert.equal(first.naive,!['crop','gap','label'].includes(name))
  assert.equal(first.tags,!['crop','clip','gap','label'].includes(name))
  assert.equal(first.withCord,first.tags && name!=='bridge')
  assert.equal(first.textOnly,!['crop','clip'].includes(name))
  let same
  if (paired.includes(name)) {
    const scene = () => page.locator('.scene').screenshot()
    const start = await scene()
    await choose(page,2)
    const second = await probe(page)
    assert.equal(second.set,'세트 2')
    assert.equal(second.loaded,'/two.svg'+view)
    assert.equal(second.withCord,first.withCord)
    same = start.equals(await scene())
    assert.equal(same,['bridge','strip'].includes(name)||swapped)
    await choose(page,1)
    assert.deepEqual(await probe(page),first)
    assert(start.equals(await scene()))
  }
  console.log(size.width, name, JSON.stringify({...first,same}))
}
