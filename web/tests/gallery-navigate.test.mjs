import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withBrowser, settle } from '../research/browser.mjs'

const home=new URL('../gallery/index.html',import.meta.url)

async function catalogue(page){
  return page.evaluate(()=>{
    const rows=[...document.querySelectorAll('#cases .number')]
    const split=rows.filter(item=>{
      const range=document.createRange()
      range.selectNodeContents(item)
      return new Set([...range.getClientRects()].map(r=>Math.round(r.y))).size>1
    }).map(item=>item.textContent)
    const visible=element=>{
      const rect=element.getBoundingClientRect()
      return rect.top>=0&&rect.bottom<=innerHeight&&rect.left>=0&&rect.right<=innerWidth&&rect.width>0
    }
    const target=document.querySelector('#cases [aria-pressed=true]')
    const r=target.getBoundingClientRect()
    const box=document.querySelector('#cases').getBoundingClientRect()
    const inside=visible(target)&&r.top>=box.top-1&&r.bottom<=box.bottom+1
    const controls=['#name','#open','#round'].filter(id=>!visible(document.querySelector(id)))
    return {split,inside,controls,overflow:document.documentElement.scrollWidth>innerWidth}
  })
}

const endRows=[['y','x'],['fenloop','festival'],['booths','bags']]
const expected={split:[],inside:true,controls:[],overflow:false}
for(const engine of ['chromium','firefox','webkit']){
  test(engine+' catalogue fits fourteen names on a tall desktop and keeps a readable index',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce',locale:'ko-KR'})
      await page.goto(home.href+'?case=festival&round=2')
      const clipped=[]
      const tallWidths=[1440,1280,1241,1240,1100,1024,981,980,768,761]
      for(const [width,height] of [...tallWidths.map(width=>[width,900]),[761,740]]){
        await page.setViewportSize({width,height})
        await settle(page)
        assert.equal(await page.locator('#case-position').innerText(),'11 / 14')
        const rows=await page.locator('#cases').evaluate(list=>{
          const bounds=list.getBoundingClientRect()
          return [...list.children].map(e=>{
            const r=e.getBoundingClientRect()
            return {key:e.dataset.id,full:r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1&&r.bottom<=innerHeight,
              height:r.height,overflow:e.scrollWidth>e.clientWidth}
          })
        })
        assert.equal(rows.length,14)
        assert.ok(rows.every(r=>r.height>=48&&!r.overflow))
        if(height===900){
          for(const row of rows)if(!row.full)clipped.push({width,key:row.key})
        }
        assert.deepEqual(await catalogue(page),expected)
      }
      assert.deepEqual(clipped,[],engine+' cropped rows at height 900')
      for(const [key,position] of [['fenloop',12],['bags',13],['booths',14]]){
        await page.locator('[data-id="'+key+'"]').click()
        assert.equal(await page.locator('#case-position').innerText(),position+' / 14')
      }
      await page.close()
    })
  })
  test(engine+' the visible keyboard row follows resizing until the reader scrolls away',async()=>{
    await withBrowser(engine,async browser=>{
      const size={width:761,height:740}
      const page=await browser.newPage({viewport:{width:1440,height:900},locale:'ko-KR',reducedMotion:'reduce'})
      const list=page.locator('#cases')
      const focused=()=>list.evaluate(el=>{
        const active=document.activeElement
        const r=active.getBoundingClientRect(),b=el.getBoundingClientRect()
        return {id:active.dataset.id,y:el.scrollTop,outer:scrollY,
          whole:r.top>=Math.max(0,b.top)-1&&r.bottom<=Math.min(innerHeight,b.bottom)+1}
      })
      for(const [current,previous,name] of [['fenloop','festival','Fenloop'],['booths','bags','Heel Tap']]){
        await page.setViewportSize({width:1440,height:900})
        await page.goto(home.href+'?case='+previous)
        await page.locator('[data-id="'+previous+'"]').focus()
        await page.keyboard.press('Tab')
        const before=await focused()
        assert.equal(before.id,current)
        assert.ok(before.whole)
        await page.setViewportSize(size)
        await settle(page)
        const after=await focused()
        assert.equal(after.id,current)
        assert.ok(after.whole)
        assert.equal(after.outer,before.outer)
        await page.keyboard.press('Enter')
        await settle(page)
        assert.equal(await page.locator('#name').innerText(),name)
        assert.equal(await page.locator('[data-id="'+current+'"]').getAttribute('aria-pressed'),'true')
      }
      for(const action of ['wheel','End']){
        const key=action==='wheel'?'booths':'cinema'
        await page.setViewportSize({width:1280,height:800})
        await page.goto(home.href+'?case='+key+'&via='+action)
        await settle(page)
        await page.locator('[data-id="'+key+'"]').focus()
        assert.ok((await focused()).whole)
        if(action==='End')await page.keyboard.press('End')
        else {
          await page.mouse.move(96,410)
          await page.mouse.wheel(0,-750)
        }
        await page.waitForTimeout(500)
        const read=await focused()
        assert.equal(read.id,key)
        assert.ok(!read.whole)
        await page.setViewportSize(size)
        await settle(page)
        const kept=await focused()
        assert.ok(Math.abs(kept.y-read.y)<=2,JSON.stringify({action,read,kept}))
        assert.equal(kept.outer,read.outer)
        assert.ok(!kept.whole)
        await page.keyboard.press(action==='End'?'Tab':'Shift+Tab')
        await page.waitForTimeout(500)
        const next=await focused()
        assert.equal(next.id,action==='End'?'print':'bags')
        assert.ok(next.whole)
      }
      await page.close()
    })
  })
  test(engine+' a pointer can select a partly visible row without moving it on press',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:761,height:740},locale:'ko-KR',reducedMotion:'reduce'})
      await page.goto(home.href+'?case=cinema')
      await settle(page)
      const row=page.locator('[data-id="print"]')
      await page.locator('[data-id="cinema"]').focus()
      await page.locator('#cases').evaluate(list=>{list.scrollTop=71})
      await settle(page)
      const locate=()=>row.evaluate(el=>{
        const r=el.getBoundingClientRect(), edge=el.parentElement.getBoundingClientRect().top
        return {x:Math.floor(r.left+40),y:Math.floor(r.bottom-6),cut:r.top<edge&&edge<r.bottom-6}
      })
      const point=await locate()
      assert.ok(point.cut)
      await page.mouse.move(point.x,point.y)
      await page.mouse.down()
      await settle(page)
      assert.deepEqual(await locate(),point)
      await page.mouse.up()
      await settle(page)
      assert.equal(await page.locator('#name').innerText(),'두겹인쇄소')
      await page.close()
    })
  })
  test(engine+' wide catalogue keeps numbers, selected row and next controls readable', async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:768,height:900},reducedMotion:'reduce',locale:'ko-KR'})
      page.setDefaultTimeout(5000)
      const item=key=>page.locator('#cases [data-id="'+key+'"]')
      for(const [current,previous] of endRows)for(const [width,height] of [[761,740],[768,900],[980,768],[981,760],[1100,800],[1280,800],[1440,900]]){
        const where=engine+' '+current+' '+width
        await page.setViewportSize({width,height})
        await page.goto(home.href+'?case='+current+'&round=2&from='+width)
        await settle(page)
        assert.deepEqual(await catalogue(page),expected,where+' direct')
        await item('cinema').click()
        await item(current).click()
        await settle(page)
        assert.deepEqual(await catalogue(page),expected,where+' click')
        // Finish the page scroll before starting the keyboard path. Two frames
        // alone do not imply that a native End scroll has finished.
        await item(current).focus()
        await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
        await settle(page)
        await page.keyboard.press('Shift+Tab')
        assert.ok(await item(previous).evaluate(el=>document.activeElement===el))
        await page.keyboard.press('Enter')
        await settle(page)
        assert.deepEqual(await catalogue(page),expected,where+' enter')
        assert.ok(await item(previous).evaluate(el=>document.activeElement===el))
        await page.keyboard.press('Tab')
        assert.ok(await item(current).evaluate(el=>document.activeElement===el))
        await page.keyboard.press('Enter')
        await settle(page)
        assert.deepEqual(await catalogue(page),expected,where+' next')
      }
      await page.close()
    })
  })
  test(engine+' quick keyboard changes finish at the new case and permit further scrolling',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:761,height:740},reducedMotion:'reduce',locale:'ko-KR'})
      const item=key=>page.locator('#cases [data-id="'+key+'"]')
      // Test activation while a previous native page scroll is still in progress.
      for(const [current,previous] of endRows)for(const immediate of [true,false]){
        await page.goto(home.href+'?case='+current+'&round=2&immediate='+immediate)
        await settle(page)
        await page.evaluate(()=>window.scrollTo(0,0))
        await item(current).focus()
        await page.keyboard.press('End')
        if(!immediate)await settle(page)
        await page.keyboard.press('Shift+Tab')
        await page.keyboard.press('Enter')
        assert.ok(await item(previous).evaluate(el=>document.activeElement===el&&el.getAttribute('aria-pressed')==='true'))
        await page.keyboard.press('Tab')
        await page.keyboard.press('Enter')
        // Observe through the short native End animation in all three engines.
        await page.waitForTimeout(500)
        await settle(page)
        assert.ok(await item(current).evaluate(el=>document.activeElement===el&&el.getAttribute('aria-pressed')==='true'))
        assert.deepEqual(await catalogue(page),expected)
        // An inner scroll can consume End. With no room in the list, the
        // same key must reach the outer page without reactivating the row.
        const list=page.locator('#cases')
        const room=()=>list.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)
        const remaining=await room()
        await page.keyboard.press('End')
        if(remaining>1){
          await page.waitForFunction(()=>{
            const el=document.querySelector('#cases')
            return el.scrollHeight-el.clientHeight-el.scrollTop<=1||document.querySelector('#intro').getBoundingClientRect().top<0
          },null,{timeout:3000})
          await page.waitForTimeout(500)
          if(await page.evaluate(()=>document.querySelector('#intro').getBoundingClientRect().top>=0)){
            assert.ok(await room()<=1)
            await page.keyboard.press('End')
          }
        }
        await page.waitForFunction(()=>document.querySelector('#intro').getBoundingClientRect().top<0,null,{timeout:3000})
        await page.waitForTimeout(500)
        assert.ok(await page.evaluate(()=>scrollY>140))
      }
      await page.close()
    })
  })
  test(engine+' the results link works in the small header without hiding the method',async()=>{
    await withBrowser(engine,async browser=>{
      const page=await browser.newPage({viewport:{width:320,height:640},reducedMotion:'reduce',locale:'ko-KR'})
      page.setDefaultTimeout(5000)
      for(const [key,name] of [['y','Hushwell Cases'],['booths','Heel Tap']])for(const width of [320,360,390,430,431]){
        await page.setViewportSize({width,height:640})
        await page.goto(home.href+'?case='+key+'&round=2&from='+width)
        const link=page.getByRole('link',{name:'검증 기록'})
        assert.ok(await link.isVisible(),engine+' '+width)
        assert.equal(await page.locator('header').evaluate(el=>el.offsetHeight<=76&&el.scrollWidth<=el.clientWidth),true)
        const method=page.getByRole('button',{name:'연구 방법'})
        assert.equal(await method.isVisible(),true)
        await link.click()
        await settle(page)
        assert.equal(new URL(page.url()).hash,'#findings')
        const rect=await page.locator('#decision-title').boundingBox()
        assert.ok(rect.y>=0&&rect.y+rect.height<=640)
        assert.equal(await page.locator('#trial-context').innerText(),name+' · 두 번째 비교')
        await page.getByRole('button',{name:'다른 실험 선택'}).click()
        assert.equal(await page.evaluate(()=>document.activeElement.dataset.id),key)
        const row=await page.locator('#cases [aria-pressed=true]').boundingBox()
        assert.ok(row.y>=0&&row.y+row.height<=640,engine+' '+key+' '+width+' return row')
        assert.equal(await page.locator('#case-menu').getAttribute('aria-expanded'),'true')
        await page.keyboard.press('Escape')
        assert.equal(await page.evaluate(()=>document.activeElement.id),'case-menu')
        await page.goBack()
        await settle(page)
        assert.equal(await page.locator('#cases [aria-pressed=true]').getAttribute('data-id'),key)
        assert.equal(await page.locator('#round').inputValue(),'2')
      }
      await page.close()
    })
  })
}
