// Two real mouse clicks at the same viewport coordinates, separated by a render.
// Compare scroll-on-focus against keeping the pointer over the old removal slot.
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {withBrowser,visit,settle,outputFolder} from '../browser.mjs'
import {matchConditions} from '../coverage.mjs'

const site='research/identity/shelf'
const shops=['binding','jong','midnight']
const sizes=[[320,480,2],[390,540,2],[390,844,1],[641,390,1],[768,610,2],[1024,680,1.75],[1280,720,1]]
const targets=['pool-paper','leaves-ebook','coast-audio']
const copies=['pool-paper','pool-ebook','leaves-paper','leaves-ebook','coast-paper','coast-audio']
export const plan=shops.flatMap(shop=>sizes.flatMap(([width,height,scale])=>
  targets.flatMap(target=>['start','center','end'].map(align=>({shop,width,height,scale,target,align})))))

async function at(page,point) {
  return page.evaluate(({x,y})=>{
    const hit=document.elementFromPoint(x,y)?.closest('button,a')
    const focus=document.activeElement,rect=focus.getBoundingClientRect()
    return {scroll:scrollY,hit:hit?.tagName??null,action:hit?.className,href:hit?.href,
      copy:hit?.closest('[data-copy]')?.dataset.copy,focus:focus.className,
      focusCopy:focus.closest('[data-copy]')?.dataset.copy,
      intersects:rect.top<innerHeight && rect.bottom>0,
      selected:[...document.querySelectorAll('#copies .item:not(.withdrawn)')].map(el=>el.dataset.copy)}
  },point)
}

// An element box within the viewport tells us where to look. It does not
// establish legibility. Keep title, format, feedback and action separate.
async function receipt(page,target) {
  return page.locator('[data-copy="'+target+'"]').evaluate(el=>{
    function inside(node) {
      const r=node.getBoundingClientRect()
      return r.width>0 && r.height>0 && r.left>=0 && r.top>=0 &&
        r.right<=innerWidth && r.bottom<=innerHeight
    }
    const ticket=el.querySelector('.ticket')
    return {
      undo:inside(el.querySelector('button.undo')),
      outcome:inside(el.querySelector('.note span:last-child')),
      title:inside(ticket?ticket.querySelector('p'):el.querySelector('h2')),
      format:inside(ticket?ticket.querySelector('span'):el.querySelector('.spec'))
    }
  })
}

async function continueWithTab(page,target,stored) {
  const row=page.locator('[data-copy="'+target+'"]')
  await page.keyboard.press('Tab')
  await settle(page)
  assert.equal(await row.locator('button.undo:focus-visible').count(),1)
  const context=await receipt(page,target)
  await page.keyboard.press('Enter')
  await settle(page)
  assert.deepEqual(await stored(),copies)
  assert.equal(await row.locator('.name:focus-visible').count(),1)
  const restored=await row.evaluate(el=>['.spec','.name'].every(sel=>{
    const r=el.querySelector(sel).getBoundingClientRect()
    return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
  }))
  return {context,restored}
}

async function tryPoint(page,condition,policy) {
  const {shop,width,height,scale,target,align}=condition
  await page.setViewportSize({width,height})
  const keys=copies.map(item=>'smallshops.1.'+shop+'.aug.'+item.replace('-','.'))
  await page.evaluate(keys=>{for(const k of keys)localStorage.setItem(k,'1')},keys)
  await page.goto(new URL('?shop='+shop+'&view=shelf',page.url()).href)
  await page.evaluate(x=>document.documentElement.style.fontSize=(x*100)+'%',scale)
  await settle(page)
  const button=page.locator('[data-copy="'+target+'"] button.remove')
  await button.evaluate((el,block)=>el.scrollIntoView({block}),align)
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
  const box=await button.boundingBox()
  const point={x:box.x+box.width/2,y:box.y+box.height/2}
  const before=await at(page,point)
  assert.equal(before.copy,target)
  assert.equal(before.hit,'BUTTON')
  assert.ok(before.action.includes('remove'))
  assert.deepEqual(before.selected,copies)
  const stored=async()=>page.evaluate(([keys,copies])=>
    copies.filter((_,i)=>localStorage.getItem(keys[i])==='1'),[keys,copies])
  const expected=copies.filter(x=>x!==target)
  await page.mouse.click(point.x,point.y)
  await settle(page)
  const after=await at(page,point)
  after.receipt=await receipt(page,target)
  assert.deepEqual(after.selected,expected)
  assert.deepEqual(await stored(),expected)
  if (policy==='tab') {
    const keys=after.focus==='item withdrawn'?await continueWithTab(page,target,stored):null
    return {...condition,point,before,after,keys}
  }
  const startURL=page.url()
  // WebKit can destroy the old JS context after a URL change. Observe the
  // actual activation and wait for the new document, even for a same-URL link.
  await page.evaluate(()=>{
    sessionStorage.removeItem('second')
    window.beforeSecond=true
    addEventListener('click',event=>{
      const control=event.target.closest('button,a')
      sessionStorage.setItem('second',JSON.stringify({
        href:control?.href,hit:control?.tagName??null,copy:control?.closest('[data-copy]')?.dataset.copy
      }))
    },{once:true,capture:true})
  })
  await page.mouse.click(point.x,point.y)
  const handle=await page.waitForFunction(()=>{
    const click=JSON.parse(sessionStorage.getItem('second'))
    if(!click || (click.href && window.beforeSecond) || document.readyState!=='complete')return false
    return click
  })
  const actual=await handle.jsonValue()
  await handle.dispose()
  if (actual.href) {
    assert.equal(page.url(),actual.href)
    actual.href=new URL(actual.href).search
  }
  await settle(page)
  const final=await stored()
  const removed=expected.filter(c=>!final.includes(c))
  const restored=final.includes(target)
  const navigated=actual.hit==='A'
  if (after.href) after.href=new URL(after.href).search
  if (!navigated) assert.equal(page.url(),startURL)
  return {...condition,point,before,after,actual,final,removed,restored,navigated}
}

export function summary(rows,policy) {
  matchConditions(Object.keys(plan[0]),plan,rows)
  if (policy==='tab') {
    const paths=rows.map(r=>r.keys).filter(Boolean)
    assert.ok(paths.length>0)
    return {cases:rows.length,tab:paths.length,
      beforeEnter:paths.filter(p=>Object.values(p.context).every(Boolean)).length,
      restoredContext:paths.filter(p=>p.restored).length}
  }
  return {cases:rows.length,
    undoVisible:rows.filter(r=>r.after.receipt.undo).length,
    together:rows.filter(r=>Object.values(r.after.receipt).every(Boolean)).length,
    scroll:rows.filter(r=>Math.abs(r.after.scroll-r.before.scroll)>1).length,
    hit:rows.filter(r=>r.after.hit).length,
    differentHit:rows.filter(r=>r.actual.hit!==r.after.hit || r.actual.copy!==r.after.copy).length,
    focusLost:rows.filter(r=>r.after.focusCopy!==r.target || !r.after.intersects).length,
    removed:rows.filter(r=>r.removed.length>0).length,
    restored:rows.filter(r=>r.restored).length,
    navigated:rows.filter(r=>r.navigated).length}
}

export async function run(engine,policy,dir=site) {
  assert.ok(['scroll','stay','tab'].includes(policy))
  const dest=await mkdtemp(join(await outputFolder('work/continuity'),'points-'))
  console.log(relative(process.cwd(),dest))
  const rows=[]
  await withBrowser(engine,async browser=>{
    await visit(browser,dir,{width:390,height:844},async(page,errors)=>{
      if (policy==='scroll') {
        const source=await readFile(join(dir,'shop.js'),'utf8')
        const call='renderShelf(copy,event.detail>0)'
        assert.equal(source.split(call).length,2)
        const body=source.replace(call,'renderShelf(copy,false)')
        await page.route(new URL('/shop.js',page.url()).href,
          route=>route.fulfill({body,contentType:'text/javascript'}))
      }
      for (const item of plan) {
        try {rows.push(await tryPoint(page,item,policy))}
        catch(error) {console.error(item);throw error}
      }
      assert.deepEqual(errors,[])
    })
    const result={engine,version:browser.version(),policy,counts:summary(rows,policy),rows}
    await writeFile(join(dest,'points.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
    console.log(JSON.stringify(result.counts))
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  await run(process.argv[2],process.argv[3],process.argv[4])
