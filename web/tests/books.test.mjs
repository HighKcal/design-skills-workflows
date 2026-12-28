import test from 'node:test'
import assert from 'node:assert/strict'
import {withBrowser,visit,settle} from '../research/browser.mjs'

const site='research/identity/shelf'
const brands={binding:'여백책방',jong:'종종책방',midnight:'자정서점'}
const months={sep:'9월 독서 모임',aug:'8월 독서 모임'}
const formats={paper:'종이책',audio:'오디오북',ebook:'전자책'}
const names={coast:'해안선의 우편함',pool:'종점의 수영장',leaves:'밤이 된 온실'}
const facts={
  'coast.paper':['coast','224쪽','18,600원'],
  'coast.audio':['dusk','4시간 17분','18,600원'],
  'pool.paper':['pool','248쪽','16,800원'],
  'pool.ebook':['pool','EPUB','11,200원'],
  'leaves.paper':['leaves','304쪽','18,000원'],
  'leaves.ebook':['leaves','EPUB','12,600원']
}
const who=(shop,month,id,format)=>[shop,month,id,format].join('.')
const profile=async page=>page.evaluate(()=>Object.entries(localStorage)
  .filter(([k])=>k.startsWith('smallshops.1.')).map(([k,v])=>[k.slice('smallshops.1.'.length),v]).sort())
const expectSaved=async(page,expected)=>assert.deepEqual(await profile(page),expected.map(x=>[x,'1']).sort())
const url=(page,path)=>new URL('?'+path,page.url()).href
const go=async(page,path)=>{await page.goto(url(page,path));await settle(page)}
const book=(page,shop,id,format,month='aug')=>
  go(page,`shop=${shop}&view=book&book=${id}&edition=${format}&club=${month}`)
const choose=async(page,name)=>page.getByRole('radio',{name:new RegExp(name)}).check()
const words=async locator=>(await locator.innerText()).trim().replace(/\s+/g,' ')
async function selection(page,shop,month,id,format,{fallback=false}={}) {
  await settle(page)
  await page.getByRole('heading',{level:1,name:names[id]}).waitFor()
  const address=page.locator('#address')
  assert.equal(await address.isVisible(),fallback)
  const link=fallback?await address.locator('a').getAttribute('href'):page.url()
  const q=new URL(link,page.url()).searchParams
  for(const [key,value] of Object.entries({shop,view:'book',book:id,edition:format}))
    assert.equal(q.get(key),value,key)
  assert.equal(q.get('club')||'aug',month)
  const [art,size,price]=facts[id+'.'+format]
  assert.equal(await words(page.getByRole('heading',{level:1})),names[id])
  assert.deepEqual(await page.locator('input:checked').evaluateAll(nodes=>nodes.map(n=>n.value)),[format,month])
  const picked=page.locator('label:has(input:checked)')
  assert.equal(await picked.count(),2)
  assert.equal(await words(picked.first()),[formats[format],size,price].join(' '))
  assert.equal(await words(picked.last()),months[month])
  assert.ok((await words(page.locator('.destination legend'))).includes(brands[shop]))
  const image=page.locator('.portrait img:visible')
  assert.equal(await image.count(),1)
  assert.equal(await image.getAttribute('src'),'art/'+art+'.svg')
  assert.ok(await image.evaluate(el=>el.complete && el.naturalWidth>0))
}
async function action(page,shop,month,id,format,entries) {
  await selection(page,shop,month,id,format)
  await expectSaved(page,entries)
  const button=page.getByRole('button',{name:formats[format]+' 담기',exact:true})
  await button.click()
  entries.push(who(shop,month,id,format))
  await expectSaved(page,entries)
  const msg=await words(page.getByRole('status'))
  for (const part of [brands[shop],months[month],names[id],formats[format],'담았습니다']) assert.ok(msg.includes(part),msg)
  assert.equal(await page.locator('#save').getAttribute('aria-disabled'),'true')
  // Repeated activation must not create a second copy.
  await page.locator('#save').focus()
  await page.keyboard.press('Enter')
  await expectSaved(page,entries)
}
async function list(page,month,editions) {
  const tab=page.locator('.filters [aria-current]').filter({hasText:months[month]})
  await tab.waitFor()
  assert.equal(await words(tab),months[month]+' '+editions.length+'권')
  const items=page.locator('.item:not(.withdrawn)')
  assert.equal(await items.count(),editions.length)
  for(const [index,edition] of editions.entries()) {
    const [id,format]=edition.split('.')
    const [art,size,price]=facts[edition]
    const item=items.nth(index)
    assert.deepEqual(await item.locator('.spec').evaluate(el=>
      [el.firstChild.textContent.trim(),el.querySelector('span').innerText]),[formats[format],size])
    assert.equal(await words(item.locator('.amount')),price)
    assert.equal(await item.locator('img').getAttribute('src'),'art/'+art+'.svg')
    assert.ok((await words(item.locator('h2'))).includes(names[id]))
    const accessible=names[id]+' '+months[month].split(' ')[0]+' 모임에서 '+formats[format]+' 빼기'
    assert.equal(await item.getByRole('button',{name:accessible,exact:true}).count(),1)
  }
}

async function recovery(page,shop,entries) {
  await go(page,`shop=${shop}&view=home`)
  await page.locator('.mast').getByText('전체 도서').click()
  await page.waitForURL(url=>url.searchParams.get('view')==='all')
  await page.locator('.catalog li').first().waitFor()
  assert.equal(await page.locator('.catalog li').count(),6)
  await page.getByRole('link',{name:'오디오북',exact:true}).click()
  await page.waitForURL(url=>url.searchParams.get('type')==='audio')
  await page.locator('.catalog li').first().waitFor()
  assert.equal(await page.locator('.catalog li').count(),1)
  await page.getByRole('link',{name:'해안선의 우편함 오디오북'}).click()
  await selection(page,shop,'aug','coast','audio')
  await page.locator('.details .sample').click()
  assert.match(await words(page.locator('.extract')),/이름은 미루입니다/)
  const large=page.getByRole('button',{name:'크게'})
  const baseline=await page.locator('.extract').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))
  await large.click()
  assert.equal(await large.getAttribute('aria-pressed'),'true')
  assert.ok(await page.locator('.extract').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>baseline)
  await page.getByRole('link',{name:'책으로 돌아가기'}).click()
  await choose(page,'9월 독서 모임')
  await action(page,shop,'sep','coast','audio',entries)
  await choose(page,'종이책')
  await action(page,shop,'sep','coast','paper',entries)
  await choose(page,'8월 독서 모임')
  await action(page,shop,'aug','coast','paper',entries)
  await page.reload()
  await selection(page,shop,'aug','coast','paper')
  await page.locator('.visit').click()
  await list(page,'aug',['coast.paper'])
  await page.locator('.filters').getByText(/9월/).click()
  await list(page,'sep',['coast.paper','coast.audio'])
  const remove=page.getByRole('button',{name:/9월 모임에서 종이책 빼기/})
  await remove.click()
  const at=entries.indexOf(who(shop,'sep','coast','paper'))
  assert.notEqual(at,-1)
  const only=entries.filter((_,i)=>i!==at)
  await expectSaved(page,only)
  await list(page,'sep',['coast.audio'])
  assert.ok(await page.locator('[data-copy=coast-paper] .undo:focus').count())
  await page.keyboard.press('Enter')
  await expectSaved(page,entries)
  await list(page,'sep',['coast.paper','coast.audio'])
  assert.ok(await page.locator('[data-copy=coast-paper] a:focus').count())
  await remove.click()
  entries.splice(at,1)
  await page.reload()
  await expectSaved(page,entries)
  await list(page,'sep',['coast.audio'])
  await page.locator('.filters').getByText(/8월/).click()
  await list(page,'aug',['coast.paper'])
  await page.reload()
  await list(page,'aug',['coast.paper'])
  assert.equal(await words(page.locator('.count')),'2권')
}

for(const engine of ['chromium','webkit','firefox']) test(engine+' · same title, price and two clubs',async()=>{
  await withBrowser(engine,browser=>visit(browser,site,{width:390,height:844},async(page,issues)=>{
    const entries=[]
    for (const shop of Object.keys(brands)) await recovery(page,shop,entries)
    assert.equal(entries.length,6)
    await expectSaved(page,entries)
    assert.deepEqual(issues,[])
  }))
})

async function pointerTrace(page,shop) {
  const records=[]
  await book(page,shop,'pool','paper')
  await action(page,shop,'aug','pool','paper',records)
  const same=page.locator('.portrait img:visible')
  assert.equal(await same.getAttribute('src'),'art/pool.svg')
  await choose(page,'전자책')
  assert.equal(await same.getAttribute('src'),'art/pool.svg')
  await action(page,shop,'aug','pool','ebook',records)
  await book(page,shop,'leaves','paper')
  await action(page,shop,'aug','leaves','paper',records)
  await page.locator('.visit').click()
  await list(page,'aug',['pool.paper','pool.ebook','leaves.paper'])
  const paperback=page.getByRole('button',{name:/종점의 수영장.*종이책 빼기/})
  await paperback.click()
  await list(page,'aug',['pool.ebook','leaves.paper'])
  const digital=page.getByRole('button',{name:/종점의 수영장.*전자책 빼기/})
  await digital.scrollIntoViewIfNeeded()
  await settle(page)
  const point=await digital.boundingBox()
  const x=point.x+point.width/2,y=point.y+point.height/2
  assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-copy]')?.dataset.copy,[x,y]),'pool-ebook')
  await page.mouse.dblclick(x,y,{delay:140})
  await settle(page)
  await expectSaved(page,[records[2]])
  await list(page,'aug',['leaves.paper'])
  assert.equal(await page.locator('.undo').count(),2)
  const unsafe=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button,a')?.innerText,[x,y])
  assert.equal(unsafe,undefined)
  await page.mouse.click(x,y)
  await expectSaved(page,[records[2]])
  await page.getByRole('button',{name:/전자책 되돌리기/}).click()
  await list(page,'aug',['pool.ebook','leaves.paper'])
  await expectSaved(page,records.slice(1))
  await page.getByRole('button',{name:/종이책 되돌리기/}).click()
  await list(page,'aug',['pool.paper','pool.ebook','leaves.paper'])
  await expectSaved(page,records)
}

async function twoTabs(page,shop) {
  const records=[]
  await book(page,shop,'leaves','paper')
  await action(page,shop,'aug','leaves','paper',records)
  const other=await page.context().newPage()
  other.setDefaultTimeout(4000)
  const exceptions=[]
  other.on('pageerror',e=>exceptions.push(e.message))
  try {
    await other.goto(page.url())
    await page.bringToFront()
    await page.locator('.visit').click()
    const remove=page.getByRole('button',{name:/밤이 된 온실.*종이책 빼기/})
    await remove.click()
    await other.locator('#save[aria-disabled=false]').waitFor()
    await other.bringToFront()
    await book(other,shop,'leaves','ebook','sep')
    await action(other,shop,'sep','leaves','ebook',[])
    await page.bringToFront()
    await page.getByRole('link',{name:'9월 독서 모임 1권'}).waitFor()
    assert.equal(await page.getByRole('button',{name:/되돌리기/}).count(),1)
    await other.bringToFront()
    await book(other,shop,'leaves','paper')
    await other.locator('#save').click()
    await page.bringToFront()
    await remove.waitFor()
    assert.equal(await page.getByRole('button',{name:/되돌리기/}).count(),0)
    assert.ok(!(await words(page.getByRole('status'))).includes('뺐습니다'))
    await page.reload()
    await page.getByRole('link',{name:'밤이 된 온실 종이책'}).focus()
    await page.keyboard.press('Tab')
    const focus=()=>page.evaluate(()=>{
      const el=document.activeElement
      const r=el.getBoundingClientRect()
      return {item:el.closest('[data-copy]')?.dataset.copy,remove:el.matches('button.remove:focus-visible'),
        visible:r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth,
        top:r.top}
    })
    const before=await focus()
    assert.equal(before.item,'leaves-paper')
    assert.ok(before.remove && before.visible,JSON.stringify(before))
    await other.bringToFront()
    await book(other,shop,'pool','paper')
    await other.locator('#save').click()
    await page.bringToFront()
    await page.getByRole('link',{name:'종점의 수영장 종이책'}).waitFor()
    await settle(page)
    const after=await focus()
    assert.equal(after.item,before.item)
    assert.ok(after.remove && after.visible,JSON.stringify(after))
    await page.keyboard.press('Enter')
    await expectSaved(page,[shop+'.aug.pool.paper',shop+'.sep.leaves.ebook'])
    await list(page,'aug',['pool.paper'])
    assert.deepEqual(exceptions,[])
  } finally {await other.close()}
}

for (const engine of ['chromium','webkit','firefox']) {
  for (const [name,width,height,trace] of [
    ['two activations at one point',1280,1040,pointerTrace],
    ['restore and add from another tab',390,640,twoTabs]
  ]) test(engine+' · '+name,async t=>{
    await withBrowser(engine,async browser=>{
      for (const shop of Object.keys(brands)) await t.test(shop,async()=>{
        await visit(browser,site,{width,height},async(page,issues)=>{
          await trace(page,shop)
          assert.deepEqual(issues,[])
        })
      })
    })
  })
}

async function refusedAddress(page,mode) {
  const shop='jong'
  const key=who(shop,'sep','coast','audio')
  await page.addInitScript(mode=>{
    const replace=history.replaceState.bind(history)
    history.replaceState=(...args)=>{
      if(window.allowAddress) return replace(...args)
      if(mode!=='silent') throw new DOMException('Address change denied','SecurityError')
    }
    if (mode==='no memory') window.navigation.updateCurrentEntry=()=>{throw new DOMException('Unavailable','InvalidStateError')}
  },mode)
  await book(page,shop,'coast','paper')
  const first=page.url()
  await choose(page,'오디오북')
  await choose(page,'9월 독서 모임')
  async function verify() {
    assert.equal(page.url(),first)
    await selection(page,shop,'sep','coast','audio',{fallback:true})
    const link=page.locator('#address a')
    assert.match(await words(link),/9월 독서 모임 · 오디오북 주소로 열기/)
    for (const a of await page.locator('.sample,.visit').all()) {
      const q=new URL(await a.getAttribute('href'),first).searchParams
      assert.equal(q.get('club'),'sep')
      if (q.get('view')==='read') assert.equal(q.get('edition'),'audio')
    }
    await expectSaved(page,[])
  }
  await verify()
  if (mode==='no memory') {
    // A visit which cannot be updated must still offer a usable explicit link.
    await page.locator('#address a').click()
    await action(page,shop,'sep','coast','audio',[])
    await expectSaved(page,[key])
    return
  }
  await page.reload()
  await verify()
  await page.locator('.details .sample').click()
  await page.locator('.extract').waitFor()
  await page.goBack()
  await verify()
  // A separate visit to the stale URL should have the selection in that URL.
  const fresh=await page.context().newPage()
  fresh.setDefaultTimeout(4000)
  try {
    await fresh.goto(first)
    await selection(fresh,shop,'aug','coast','paper')
  } finally {await fresh.close()}
  await page.bringToFront()
  await verify()
  await choose(page,'8월 독서 모임')
  await choose(page,'종이책')
  await selection(page,shop,'aug','coast','paper')
  await page.reload()
  await selection(page,shop,'aug','coast','paper')
  await choose(page,'9월 독서 모임')
  await choose(page,'오디오북')
  await verify()
  await page.evaluate(()=>window.allowAddress=true)
  await page.locator('#save').click()
  await selection(page,shop,'sep','coast','audio')
  await expectSaved(page,[key])
  await page.reload()
  await selection(page,shop,'sep','coast','audio')
  await expectSaved(page,[key])
}

async function restrictedStorage(page) {
  const shop='binding'
  await page.addInitScript(()=>{
    for (const method of ['getItem','setItem','removeItem']) {
      const original=Storage.prototype[method]
      Storage.prototype[method]=function(...args) {
        if (window.denied===method && this===localStorage) throw new DOMException('Denied','SecurityError')
        return original.apply(this,args)
      }
    }
  })
  const block=method=>page.evaluate(value=>window.denied=value,method)
  await book(page,shop,'coast','audio','sep')
  const message=()=>words(page.locator('#result'))
  await block('setItem')
  await page.locator('#save').click()
  assert.match(await message(),/담지 못했/)
  await expectSaved(page,[])
  await block(null)
  const entries=[]
  await action(page,shop,'sep','coast','audio',entries)
  await page.locator('.visit').click()
  await list(page,'sep',['coast.audio'])
  const remove=page.locator('button.remove')
  const undo=page.locator('button.undo')
  await block('removeItem')
  await remove.click()
  assert.match(await message(),/빼지 못했/)
  assert.ok(await page.locator('#result').isVisible())
  await expectSaved(page,entries)
  await list(page,'sep',['coast.audio'])
  await block(null)
  await remove.click()
  await expectSaved(page,[])
  await block('setItem')
  await undo.click()
  assert.match(await message(),/되돌리지 못했/)
  await expectSaved(page,[])
  await block(null)
  await undo.click()
  await expectSaved(page,entries)
  await list(page,'sep',['coast.audio'])
  await block('getItem')
  await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:null})))
  assert.ok(await page.locator('#copies').isHidden())
  assert.match(await words(page.locator('.empty')),/열 수 없습니다/)
  assert.ok(await page.locator('.mast .count').isHidden())
  await block(null)
  await page.reload()
  await list(page,'sep',['coast.audio'])
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{
    get(){throw new DOMException('Storage disabled','SecurityError')}
  }))
  await book(page,shop,'coast','audio','sep')
  await selection(page,shop,'sep','coast','audio')
  assert.equal(await page.locator('#save').getAttribute('aria-disabled'),'true')
  assert.match(await message(),/열 수 없습니다/)
  await page.locator('#save').focus()
  await page.keyboard.press('Enter')
  assert.match(await message(),/열 수 없습니다/)
  await page.locator('.visit').click()
  await page.locator('.empty').waitFor()
  assert.match(await words(page.locator('.empty')),/열 수 없습니다/)
}

for (const engine of ['chromium','webkit','firefox']) {
  test(engine+' · unavailable address and storage',async t=>{
    await withBrowser(engine,async browser=>{
      for (const mode of ['throws','silent','no memory','storage']) await t.test(mode,async()=>{
        await visit(browser,site,{width:390,height:844},async(page,issues)=>{
          if (mode==='storage') await restrictedStorage(page)
          else await refusedAddress(page,mode)
          assert.deepEqual(issues,[])
        })
      })
    })
  })
}
