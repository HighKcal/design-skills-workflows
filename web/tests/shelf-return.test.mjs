import test from 'node:test'
import assert from 'node:assert/strict'
import {withBrowser,visit,settle} from '../research/browser.mjs'
import {audit} from '../research/signals.mjs'

const site='research/identity/shelf'
const names={paper:'종이책',audio:'오디오북'}
const saved=page=>page.evaluate(()=>Object.entries(localStorage).sort())
async function boxes(locator) {
  return locator.evaluateAll(elements=>elements.map(el=>{
    const {top,bottom,left,right}=el.getBoundingClientRect()
    return {top,bottom,left,right,inView:left>=0&&right<=innerWidth&&top>=0&&bottom<=innerHeight}
  }))
}

async function open(page,shop,scale,format,other=false) {
  const key=`smallshops.1.${shop}.aug.coast.${format}`
  const spare=`smallshops.1.${shop}.sep.coast.paper`
  await page.evaluate(({key,spare,other})=>{
    localStorage.clear()
    localStorage.setItem(key,'1')
    if(other)localStorage.setItem(spare,'1')
  },{key,spare,other})
  await page.goto(new URL('?shop='+shop+'&view=shelf',page.url()).href)
  await page.evaluate(z=>document.documentElement.style.fontSize=z*100+'%',scale)
  await settle(page)
  const before=await saved(page)
  const undo=page.getByRole('button',{name:`8월 독서 모임 · 해안선의 우편함 ${names[format]} 되돌리기`})
  const take=page.getByRole('button',{name:`해안선의 우편함 8월 모임에서 ${names[format]} 빼기`})
  await take.evaluate(el=>el.scrollIntoView({block:'center'}))
  await settle(page)
  const [r]=await boxes(take)
  assert.ok(r.inView)
  const point=[(r.left+r.right)/2,(r.top+r.bottom)/2]
  const origin=await page.evaluate(()=>[scrollY,document.body.scrollHeight])
  await page.mouse.click(...point)
  await settle(page)
  assert.deepEqual(await saved(page),before.filter(([k])=>k!==key))
  assert.equal(await page.getByRole('list',{name:'8월 독서 모임 0권 및 되돌릴 수 있는 책'}).count(),1)
  assert.equal(await page.locator('#copies').getByRole('heading').count(),0)
  assert.equal(await take.count(),0)
  assert.equal(await undo.count(),1)
  return {undo,point,before,origin}
}

for (const engine of ['chromium','webkit','firefox']) {
  test(engine+' · final removal must not put undo under the pointer',async()=>{
    await withBrowser(engine,b=>visit(b,site,{width:370,height:640},async(p,issues)=>{
      // At 370 px the width of 1권 vs 0권 can change the number of filter rows.
      // At 740 px the last word in the audio button can wrap.
      for (const [width,shop,scale,format] of [[370,'binding',1.5,'paper'],[740,'jong',2,'audio']]) {
        await p.setViewportSize({width,height:640})
        const {point,origin}=await open(p,shop,scale,format)
        const after=await p.evaluate(()=>[scrollY,document.body.scrollHeight])
        assert.ok(origin.every((x,i)=>Math.abs(x-after[i])<=1),shop+' moved')
        const hit=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('a,button')?.tagName,point)
        assert.equal(hit,undefined)
        const url=p.url()
        await p.mouse.click(...point)
        await settle(p)
        assert.equal(p.url(),url)
        assert.deepEqual(await saved(p),[])
      }
      assert.deepEqual(issues,[])
    }))
  })

  test(engine+' · a short, enlarged view still offers the right edition to restore',async()=>{
    await withBrowser(engine,b=>visit(b,site,{width:390,height:540},async(p,issues)=>{
      for (const shop of ['binding','jong','midnight']) {
        const format=shop==='binding'?'paper':'audio'
        const {undo,before}=await open(p,shop,2,format,true)
        const receipt=p.locator('.ticket>p,.ticket>span,.ticket button,.note span:last-child')
        const fields=await boxes(receipt)
        assert.equal(fields.length,4)
        assert.ok(fields.every(r=>r.inView),shop)
        assert.deepEqual((await receipt.allTextContents()).map(s=>s.trim().replace(/\s+/g,' ')),[
          names[format],'해안선의 우편함',
          `8월 독서 모임 · 해안선의 우편함 ${names[format]} 되돌리기`,'8월 모임에서 뺐습니다.'
        ])
        const report=await audit(p)
        assert.deepEqual(report.violations,[])
        assert.deepEqual(report.incomplete.filter(r=>r.id==='color-contrast'),[])
        assert.equal(await undo.evaluate(el=>el===document.activeElement),true)
        await p.keyboard.press('Enter')
        await settle(p)
        assert.deepEqual(await saved(p),before)
        const link=p.getByRole('link',{name:'해안선의 우편함 '+names[format]})
        assert.equal(await link.evaluate(el=>el===document.activeElement&&el.matches(':focus-visible')),true)
        await p.reload()
        await settle(p)
        assert.deepEqual(await saved(p),before)
        assert.equal(await link.count(),1)
        assert.equal(await undo.count(),0)
      }
      assert.deepEqual(issues,[])
    }))
  })

  test(engine+' · the next Tab reveals the copy before Enter restores it',async()=>{
    await withBrowser(engine,b=>visit(b,site,{width:390,height:844},async(p,issues)=>{
      for (const [shop,width,height,z] of [
        ['binding',390,844,1],['jong',320,480,2],['midnight',768,610,2]
      ]) {
        await p.setViewportSize({width,height})
        await p.evaluate(s=>{
          localStorage.clear()
          // With only three books the document may end before the button reaches the top.
          for (const key of ['pool.paper','pool.ebook','leaves.paper','leaves.ebook','coast.paper','coast.audio'])
            localStorage.setItem('smallshops.1.'+s+'.aug.'+key,'1')
        },shop)
        await p.goto(new URL('?shop='+shop+'&view=shelf',p.url()).href)
        await p.evaluate(f=>document.documentElement.style.fontSize=f*100+'%',z)
        await settle(p)
        const before=await saved(p)
        const row=p.locator('[data-copy=leaves-ebook]')
        const take=row.locator('button.remove')
        await take.evaluate(el=>el.scrollIntoView({block:'start'}))
        await settle(p)
        const [button]=await boxes(take)
        assert.ok(button.inView && button.top<20,shop+' did not reach the top')
        await p.mouse.click((button.left+button.right)/2,(button.top+button.bottom)/2)
        await settle(p)
        assert.ok(await row.evaluate(el=>el===document.activeElement))
        await p.keyboard.press('Tab')
        await settle(p)
        assert.ok(await row.locator('button.undo:focus-visible').count())
        const fields=await boxes(row.locator('.ticket>p,.ticket>span,.ticket button,.note span:last-child'))
        assert.equal(fields.length,4)
        assert.ok(fields.every(r=>r.inView),shop+' recovery context')
        await p.keyboard.press('Enter')
        await settle(p)
        assert.deepEqual(await saved(p),before)
        assert.ok(await row.locator('a.name:focus-visible').count())
        const restored=await boxes(row.locator('.name,.spec'))
        assert.equal(restored.length,2)
        assert.ok(restored.every(r=>r.inView),shop+' restored title and format')
      }
      assert.deepEqual(issues,[])
    }))
  })
}
