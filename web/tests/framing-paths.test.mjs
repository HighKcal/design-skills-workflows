import assert from 'node:assert/strict'
import {test} from 'node:test'
import {pathToFileURL} from 'node:url'
import {withBrowser,settle,visit} from '../research/browser.mjs'
import {memoryClipboard,visitCopy} from '../research/clipboard.mjs'
import {contrast,opaqueRGB} from '../research/contrast.mjs'
import {audit,layout} from '../research/signals.mjs'

const root='research/framing'
const mobile={width:390,height:844}
const url=pathToFileURL(root+'/index.html').href
const picked=async(page,name)=>page.locator('input[name="'+name+'"]:checked').inputValue()
const css=page=>page.locator('#snippet').inputValue()
async function shown(page,n){
  await settle(page)
  assert.equal(await page.locator('#position').inputValue(),String(n))
  assert.equal(await page.locator('#percent').innerText(),n+'%')
  const style=await page.locator('#photo').evaluate(el=>getComputedStyle(el).objectPosition)
  assert.ok((await css(page)).includes('object-position: '+style+';'))
}

async function keyboard(page,key){
  await page.keyboard.press(key)
  await settle(page)
  const focus=await page.evaluate(()=>{
    const element=document.activeElement,r=element.getBoundingClientRect()
    return {
      id:element.id||element.name||element.tagName,
      outline:getComputedStyle(element.matches('input[type=radio]')?element.parentNode:element).outlineStyle,
      hits:[.15,.5,.85].map(k=>element.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height*k)))
    }
  })
  assert.ok(focus.hits.every(Boolean),key+' '+JSON.stringify(focus))
  if(['photograph','subject','ratio'].includes(focus.id))assert.equal(focus.outline,'solid')
  return focus.id
}

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' keyboard names, photo, selection and placement remain together',async()=>{
    await withBrowser(engine,async browser=>{
      for(const viewport of [{width:320,height:568},mobile,{width:840,height:900}]){
        const page=await browser.newPage({viewport,reducedMotion:'reduce',locale:'ko-KR'})
        page.setDefaultTimeout(4500)
        const faults=[]
        page.on('pageerror',error=>faults.push(error.message))
        await memoryClipboard(page)
        await page.goto(url)
        const sequence=['about','prev','forward','guide','crop','mark','photograph','subject','ratio','center','position']
        for(const id of sequence){
          assert.equal(await keyboard(page,'Tab'),id)
          if(id==='photograph'){
            assert.equal(await keyboard(page,'ArrowRight'),id)
            assert.equal(await picked(page,id),'1')
            assert.match(await page.locator('#photo').getAttribute('src'),/karner.jpg$/)
            await keyboard(page,'ArrowLeft')
          }
          if(id==='subject'){
            await keyboard(page,'ArrowRight')
            assert.equal(await picked(page,id),'1')
            assert.equal(await page.locator('#advice').getAttribute('data-kind'),'kept')
            await keyboard(page,'ArrowLeft')
          }
          if(id==='ratio'){
            await keyboard(page,'ArrowLeft')
            assert.equal(await picked(page,id),'0')
            assert.equal(await page.locator('#advice').getAttribute('data-kind'),'resize')
            await keyboard(page,'ArrowRight')
          }
        }
        await keyboard(page,'ArrowLeft')
        await shown(page,49)
        const amount=await page.locator('#photo').evaluate(photo=>{
          const r=photo.getBoundingClientRect()
          return Math.min(r.bottom,innerHeight)-Math.max(0,r.top)-r.height
        })
        assert.ok(Math.abs(amount)<1,engine+' '+viewport.width+' partial picture '+amount)
        assert.equal(await keyboard(page,'Tab'),'fit')
        await page.keyboard.press('Enter')
        await shown(page,15)
        for(const id of sequence.toReversed())assert.equal(await keyboard(page,'Shift+Tab'),id)
        await page.keyboard.press('Enter')
        await page.getByRole('dialog').waitFor()
        assert.equal(await page.locator('#sources li').count(),6)
        await page.keyboard.press('Escape')
        assert.equal(await page.evaluate(()=>document.activeElement.id),'about')
        assert.deepEqual(faults,[])
        await page.close()
      }
    })
  })

  test(engine+' touch revisits photo and ratio, copies CSS to a memory buffer, then returns',async()=>{
    await withBrowser(engine,async browser=>{
      await visitCopy(browser,root,mobile,async(page,errors,lines)=>{
        const tap=async(selector,n=0)=>page.locator(selector).nth(n).tap()
        await tap('#fit')
        await shown(page,15)
        await tap('#ratios label',1)
        await shown(page,15)
        await tap('#ratios label',3)
        await shown(page,50)
        await tap('#ratios label',1)
        await shown(page,15)
        await tap('#subjects label',1)
        await tap('#strip label',2)
        await shown(page,50)
        await tap('#strip label')
        await shown(page,15)
        assert.equal(await picked(page,'subject'),'1')
        await tap('#crop')
        await tap('#inspect')
        assert.equal(await page.locator('#guide').getAttribute('aria-pressed'),'true')
        assert.equal(await page.locator('#region').isVisible(),true)
        await tap('#recipe summary')
        await tap('#copy-button')
        const expected=await css(page)
        assert.deepEqual(await lines(),[expected])
        assert.match(expected,/position: 15% 50%/)
        await tap('#center')
        await shown(page,50)
        assert.equal(await page.locator('#feedback').innerText(),'')
        await tap('#strip label',4)
        await tap('#ratios label',3)
        await tap('#fit')
        await page.goto('about:blank')
        await page.goBack()
        await settle(page)
        const active=await picked(page,'photograph')
        assert.ok(['0','4'].includes(active))
        const expectedFile=active==='4'?'sweat.jpg':'anna.jpg'
        assert.equal(await page.locator('#photo').getAttribute('src'),'photos/'+expectedFile)
        const x=Number(await page.locator('#position').inputValue())
        await shown(page,x)
        const ratio=await picked(page,'ratio')
        assert.equal(ratio,active==='4'?'3':'1')
        const source=await css(page)
        assert.ok(source.includes(active==='4'?'16 / 9':'4 / 5'))
        assert.deepEqual(errors,[])
      },{hasTouch:true})
    })
  })

  test(engine+' denied copy selects the whole recipe for manual use',async()=>{
    await withBrowser(engine,async browser=>{
      await visitCopy(browser,root,{width:320,height:640},async(page,errors,lines)=>{
        await page.locator('#recipe summary').click()
        await page.locator('#copy-button').click()
        await page.getByText('선택한 코드를 직접 복사하세요.').waitFor()
        const selected=await page.locator('#snippet').evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd))
        assert.equal(selected,await css(page))
        assert.deepEqual(await lines(),[])
        assert.deepEqual(errors,[])
      },{},'denied')
    })
  })
}

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' no advice or copied framing for a pending, missing or mismatched file',async()=>{
    await withBrowser(engine,async browser=>{
      let finish,failed=0
      const block=new Promise(done=>{finish=done})
      const prepare=async page=>{
        await page.route('**/pending/swamp.jpg',async route=>{
          await block
          failed++
          return route.abort()
        })
        await page.route('**/moth.jpg',route=>route.fulfill({path:root+'/photos/anna.jpg'}))
      }
      await visit(browser,root,mobile,async(page,errors)=>{
        const select=i=>page.locator('#strip input').nth(i).check()
        const ready=async value=>{
          for(const id of ['canvas','advice','recipe']){
            assert.equal(await page.locator('#'+id).isVisible(),value,id)
          }
        }
        await ready(true)
        // Force a fresh request with the same bytes expected as the preloaded thumbnail.
        try{
          await page.evaluate(()=>{photographs[2].id='pending/swamp'})
          await select(2)
          assert.equal(await page.locator('#stage').getAttribute('aria-busy'),'true')
          await ready(false)
        }finally{finish()}
        await page.locator('#unavailable').waitFor()
        assert.ok(failed>=1)
        await ready(false)
        await select(3)
        await settle(page)
        await page.locator('#unavailable').waitFor()
        await ready(false)
        await select(4)
        await settle(page)
        await ready(true)
        assert.equal(await page.locator('#unavailable').isVisible(),false)
        assert.equal(await page.locator('#photo').getAttribute('src'),'photos/sweat.jpg')
        assert.deepEqual(errors,[])
      },{},prepare)
    })
  })

  test(engine+' late copy response cannot describe another composition',async()=>{
    await withBrowser(engine,async browser=>{
      await visit(browser,root,mobile,async(page,errors)=>{
        await page.locator('#recipe summary').click()
        for(const action of ['ok','deny']){
          await page.locator('#copy-button').click()
          await page.locator('#ratios label').nth(action==='ok'?2:0).click()
          assert.notEqual(await css(page),await page.evaluate(()=>window.pending.value))
          await page.evaluate(action=>window.pending[action](),action)
          await settle(page)
          assert.equal(await page.locator('#feedback').innerText(),'')
          assert.equal(await page.locator('#snippet').evaluate(el=>el===document.activeElement),false)
        }
        assert.deepEqual(errors,[])
      },{},page=>page.addInitScript(()=>{
        Object.defineProperty(navigator,'clipboard',{value:{
          writeText:value=>new Promise((ok,deny)=>{window.pending={ok,deny,value}})
        }})
      }))
    })
  })

  test(engine+' desktop dragging along either axis moves the frame and the recipe together',async()=>{
    await withBrowser(engine,async browser=>{
      await visit(browser,root,{width:1366,height:900},async(page,errors)=>{
        for(const [ratio,axis] of [[1,'x'],[4,'y']]){
          await page.locator('#ratios label').nth(ratio).click()
          const frame=await page.locator('#window').boundingBox()
          const area=await page.locator('#canvas').boundingBox()
          const x=frame.x+frame.width*.5, y=frame.y+frame.height*.5
          const dx=(area.width-frame.width)*.32, dy=(area.height-frame.height)*.32
          await page.mouse.move(x,y)
          await page.mouse.down()
          await page.mouse.move(x+dx,y+dy,{steps:5})
          await page.mouse.up()
          await shown(page,82)
          const newFrame=await page.locator('#window').boundingBox()
          assert.ok(Math.abs(newFrame[axis]-frame[axis]-(axis==='x'?dx:dy))<.1)
        }
        assert.deepEqual(errors,[])
      })
    })
  })
}

// Playwright's tap API does not model a directional swipe. Use the Chromium touch protocol.
async function swipe(page,from,to){
  const cdp=await page.context().newCDPSession(page)
  try{
    const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[from])
    for(let i=1;i<=16;i++){
      await send('touchMove',[{x:from.x+(to.x-from.x)*i/16,y:from.y+(to.y-from.y)*i/16}])
    }
    await send('touchEnd',[])
    await settle(page)
  }finally{await cdp.detach()}
}
test('chromium swiping up on the guide or the shade scrolls without changing either axis',async()=>{
  await withBrowser('chromium',async browser=>{
    for(const viewport of [{width:667,height:375},mobile,{width:320,height:568}]){
      for(const [ratio,xStart] of [[4,.6],[1,.6],[1,.06]]){
        await visit(browser,root,viewport,async(page,errors)=>{
          await page.locator('#ratios label').nth(ratio).tap()
          await page.locator('#position').fill('65')
          await page.locator('#photo').evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top))
          await settle(page)
          const box=await page.locator('#photo').boundingBox()
          const x=box.x+box.width*xStart
          const y=box.y+Math.min(viewport.height*.77,box.height*.76)
          const distance=Math.min(viewport.height*.57,box.height*.64)
          const top=await page.evaluate(()=>scrollY)
          await swipe(page,{x,y},{x,y:y-distance})
          assert.ok(await page.evaluate(()=>scrollY)>top+distance/2)
          await shown(page,65)
          assert.deepEqual(errors,[])
        },{hasTouch:true})
      }
    }
  })
})

test('chromium an intentional horizontal finger drag still moves a tall frame',async()=>{
  await withBrowser('chromium',async browser=>{
    await visit(browser,root,mobile,async(page,errors)=>{
      const frame=await page.locator('#window').boundingBox()
      const area=await page.locator('#canvas').boundingBox()
      const x=frame.x+frame.width/2,y=frame.y+frame.height/2
      const top=await page.evaluate(()=>scrollY)
      await swipe(page,{x,y},{x:x-(area.width-frame.width)*.31,y})
      await shown(page,19)
      assert.equal(await page.evaluate(()=>scrollY),top)
      assert.deepEqual(errors,[])
    },{hasTouch:true})
  })
})

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' controls, longer captions and source links reflow at narrow and enlarged sizes',async()=>{
    await withBrowser(engine,async browser=>{
      await visit(browser,root,mobile,async(page,errors)=>{
        await page.locator('#strip input').nth(2).check()
        await page.locator('#subjects input').last().check()
        await page.locator('#ratios input').nth(4).check()
        await page.locator('#recipe summary').click()
        for(const [width,height] of [[320,568],[390,844],[667,375],[840,768],[841,768],[1081,900],[1440,900]]){
          await page.setViewportSize({width,height})
          for(const scale of [100,125,150,200]){
            await page.evaluate(k=>document.documentElement.style.fontSize=k+'%',scale)
            await settle(page)
            const id=[width,scale].join(' / ')
            assert.deepEqual(await layout(page),{overflow:0,cut:[]},id)
            const overlap=await page.evaluate(()=>{
              const result=[]
              for(const group of ['#subjects','#ratios','#strip','#modes','.actions','.navigation>div']){
                const areas=[...document.querySelector(group).children].filter(el=>!el.hidden)
                  .map(el=>el.getBoundingClientRect())
                if(areas.some((a,i)=>areas.slice(i+1).some(b=>
                  Math.min(a.right,b.right)>Math.max(a.left,b.left)+.25&&
                  Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+.25)))result.push(group)
              }
              return result
            })
            assert.deepEqual(overlap,[],id)
          }
          for(const [id,dialog] of [['about','credits'],['method','how']]){
            await page.locator('#'+id).click()
            await settle(page)
            const widthExtra=await page.locator('#'+dialog+'[open]').evaluate(d=>d.scrollWidth-d.clientWidth)
            assert.ok(widthExtra<=1,dialog+' at '+width+' overflowed by '+widthExtra)
            await keyboard(page,'Tab')
            await page.keyboard.press('Enter')
            assert.equal(await page.getByRole('dialog').count(),0)
            assert.equal(await page.evaluate(()=>document.activeElement.id),id)
          }
        }
        assert.deepEqual(errors,[])
      })
    })
  })
}

// Check only the opaque text and background pairs in this site's flat controls, after
// scrolling them clear of the pinned photograph. Keep the original axe result in the log.
async function visibleContrast(page,selector){
  const target=page.locator(selector)
  await target.evaluate(el=>el.scrollIntoView({block:'center'}))
  await settle(page)
  const sample=await target.evaluate(el=>{
    const r=el.getBoundingClientRect()
    const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    const visible=(el.closest('label')||el).contains(hit)
    let background
    for(let node=el;node;node=node.parentElement){
      const s=getComputedStyle(node)
      if(s.opacity!=='1'||s.backgroundImage!=='none'||s.filter!=='none')return {visible,unexpected:node.id}
      if(!background&&s.backgroundColor!=='rgba(0, 0, 0, 0)')background=s.backgroundColor
    }
    return {visible,foreground:getComputedStyle(el).color,background}
  })
  assert.ok(sample.visible&&sample.background,selector+' '+JSON.stringify(sample))
  return contrast(opaqueRGB(sample.foreground),opaqueRGB(sample.background))
}

test('chromium automatic checks at rest, with advice and with credits',async t=>{
  await withBrowser('chromium',async browser=>{
    for(const viewport of [{width:320,height:640},mobile,{width:1440,height:900}]){
      await visit(browser,root,viewport,async(page,errors)=>{
        for(const state of ['guide','resize','fit','dialog','method']){
          if(state==='resize'){
            await page.locator('#subjects input').last().check()
            await page.locator('#recipe summary').click()
          }
          if(state==='fit')await page.locator('#fit').click()
          if(state==='dialog')await page.locator('#about').click()
          if(state==='method'){
            await page.keyboard.press('Escape')
            await page.locator('#method').click()
          }
          await settle(page)
          const result=await audit(page)
          assert.deepEqual(result.violations,[],viewport.width+' '+state+': '+JSON.stringify(result.violations))
          for(const rule of result.incomplete){
            assert.equal(rule.id,'color-contrast',JSON.stringify(rule))
            const top=await page.evaluate(()=>scrollY)
            const values=[]
            for(const selectors of rule.targets){
              assert.equal(selectors.length,1)
              values.push(await visibleContrast(page,selectors[0]))
            }
            await page.evaluate(y=>scrollTo(0,y),top)
            const lowest=Math.min(...values)
            t.diagnostic(viewport.width+' '+state+' axe inconclusive for '+values.length+
              ' text targets. Minimum visible solid contrast '+lowest.toFixed(2))
            assert.ok(lowest>=4.5)
          }
        }
        assert.deepEqual(errors,[])
      })
    }
  })
})
