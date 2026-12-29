import assert from 'node:assert/strict'
import test from 'node:test'
import {withBrowser,visit,settle} from '../research/browser.mjs'
import {visitFile} from '../research/local-file.mjs'
import {prepare,checkPicture} from '../research/continuity/check.mjs'
import {nameSamples} from '../research/focus/names.mjs'

const site='research/continuity/weekend'
const keys=['rally','spin','strike']
const labels=['랠리','스핀','스트라이크']
const initial=['민서','하준']
const wide=['차곡차곡모은가을','한발두발세발네발']

async function assertView(page,designs,active,proof=false,names=initial) {
  await settle(page)
  const got=await page.evaluate(()=>{
    const find=(s,p=document)=>p.querySelector(s)
    const all=s=>Array.from(document.querySelectorAll(s))
    const info=s=>all(s).map(e=>[find('b',e).textContent,find('p,small',e).textContent,
      find('img',e).getAttribute('src'),find('img',e).naturalWidth>0])
    return {
      view:!find('#proof').hidden,studio:!find('#studio').hidden,
      picks:info('.who'),paper:info('.slip li'),active:all('.who').map(b=>b.getAttribute('aria-pressed')),
      current:find('#whose').textContent,radio:find('input:checked')?.value,
      hero:find('#art').getAttribute('src'),back:find('#to').textContent,
      swap:!find('#exchange').disabled,
      overflow:document.documentElement.scrollWidth>innerWidth
    }
  })
  const pairs=designs.map((n,i)=>[names[i],labels[n],keys[n]+'.svg',true])
  assert.deepEqual(got,{
    view:proof,studio:!proof,picks:pairs,paper:pairs,
    active:[0,1].map(i=>String(i===active)),current:names[active],
    radio:keys[designs[active]],hero:pairs[active][2],back:names[active],
    swap:designs[0]!==designs[1],overflow:false
  })
}

async function combinations(page,issues) {
  const pick=async(i,n)=>{
    await page.locator('.who').nth(i).click()
    await page.getByRole('radio',{name:labels[n],exact:true}).check()
  }
  await assertView(page,[0,1],0)
  for (const a of [0,1,2]) for(const b of [2,1,0]) {
    await pick(0,a)
    await pick(1,b)
    await assertView(page,[a,b],1)
    await page.locator('#turn').click()
    assert.equal(await page.locator('#to').innerText(),initial[1])
    assert.ok(await page.locator('#back').isVisible())
    if(a!==b)await page.locator('#exchange').click()
    await assertView(page,[b,a],1)
    await page.locator('#view').click()
    await assertView(page,[b,a],1,true)
    assert.equal(await page.locator('.balance strong').innerText(),'6,000원')
    assert.deepEqual(await page.locator('.slip li span').allTextContents(),['1장','1장'])
    await page.emulateMedia({media:'print'})
    for (const row of await page.locator('.slip li').all()) assert.ok(await row.isVisible())
    assert.ok(await page.locator('.actions').isHidden())
    await page.emulateMedia({media:'screen'})
    await page.locator('#return').click()
    await page.locator('#studio').waitFor()
    await assertView(page,[b,a],1)
  }
  assert.deepEqual(issues,[])
}

async function nameCheck(page) {
  await page.locator('#rename').click()
  const first=page.locator('input[name="first"]')
  const second=page.locator('input[name="second"]')
  for (const [one,two] of [['     ','김'],['마루',' 마루 '],['김','가나다라마바사아자']]) {
    await first.fill(one)
    await second.fill(two)
    await second.press('Enter')
    assert.ok(await page.locator('#warning').isVisible())
    assert.equal(await page.locator('.who b').first().textContent(),initial[0])
  }
  await first.fill(wide[0])
  await second.fill(wide[1])
  await second.press('Enter')
  assert.ok(await page.locator('#names').isHidden())
}

async function roundtrip(page,issues) {
  await page.locator('#about').click()
  await page.keyboard.press('Escape')
  await nameCheck(page)
  await page.locator('#exchange').click()
  await assertView(page,[1,0],0,false,wide)
  await page.locator('#view').click()
  await assertView(page,[1,0],0,true,wide)
  await page.goBack()
  await assertView(page,[1,0],0,false,wide)
  await page.locator('input[value=spin]').focus()
  await page.keyboard.press('ArrowRight')
  await assertView(page,[2,0],0,false,wide)
  const ring=await page.evaluate(()=>{
    const control=document.activeElement
    const style=getComputedStyle(control.nextElementSibling)
    return [control.value,style.outlineStyle,style.outlineWidth]
  })
  assert.deepEqual(ring,['strike','solid','3px'])
  assert.equal(await page.locator('legend small').isVisible(),true)
  await page.goForward()
  await assertView(page,[2,0],0,true,wide)
  await page.goBack()
  await assertView(page,[2,0],0,false,wide)
  const entry=await page.evaluate(()=>JSON.stringify([location.href,history.state]))
  assert.ok(wide.every(name=>!entry.includes(name)))
  await page.reload()
  await assertView(page,[0,1],0)
  assert.deepEqual(issues,[])
}

for(const engine of ['chromium','firefox','webkit']) {
  test(`${engine} shows the actual pair through every exchange, including identical prints`,async()=>{
    await withBrowser(engine,b=>visit(b,site,{width:390,height:844},combinations))
  })
  test(`${engine} keeps the latest edit through both directions with no name in the URL or state`,async()=>{
    await withBrowser(engine,async b=>{
      for (const mode of [visit,visitFile]) await mode(b,site,{width:320,height:640},roundtrip)
    })
  })
}

test('the bounding box of a tilted card can flag both an empty corner and a real obstruction',async()=>{
  await withBrowser('chromium',b=>visit(b,site,{width:541,height:640},async(page,issues)=>{
    await prepare(page)
    const [first,swap,last]=await nameSamples(page,['.who:first-child','#exchange','.who:last-child'])
    assert.ok(first.name.startsWith(wide[0]+', 랠리'))
    assert.ok(last.name.startsWith(wide[1]+', 스트라이크'))
    assert.ok(swap.name.startsWith('그림 교환'))
    assert.deepEqual(await checkPicture(page),[])
    const note=await page.addStyleTag({content:`
      #caption {display:block;background:var(--paper);border-radius:12px;
        font-size:13px;max-width:40%;padding:4px 11px}
    `})
    const [hit]=await checkPicture(page)
    assert.equal(hit.with,'#caption')
    assert.ok(hit.art>0)
    await note.evaluate(n=>n.remove())
    await page.setViewportSize({width:1440,height:900})
    assert.deepEqual(await checkPicture(page),[])
    // Place the button level with the paper's low left corner, on the right.
    await page.evaluate(()=>{
      const button=document.querySelector('.turn')
      const bottom=document.querySelector('.card').getBoundingClientRect().bottom
      const delta=bottom-button.getBoundingClientRect().top-5
      button.style.transform='translateY('+delta+'px)'
    })
    assert.deepEqual(await checkPicture(page),[{with:'.turn',paper:0,art:0}])
    assert.deepEqual(issues,[])
  }))
})
