// Local, synthetic radio controls. The predicates at the end are about this fixture only.
import {withBrowser, settle} from '../browser.mjs'
import assert from 'node:assert/strict'

const css = {
  native: '',
  hidden: '',
  visible: 'input:focus-visible + span',
  focus: 'input:focus + span',
  within: 'label:focus-within span',
  arrows: 'input:focus-visible + span, main[data-arrows] input:focus + span'
}
const opts = ['A','B','C'].map(id =>
  '<label><input type=radio name=sample id='+id+(id==='A'?' checked':'')+'><span>'+id+'</span></label>'
).join('')
function fixture(mode) {
  return '<!doctype html><style>body{margin:0;background:white}button{display:block;height:32px}'+
    'main,label,span{display:flex;justify-content:center;align-items:center}main{height:64px}'+
    'label{width:120px;position:relative}span{height:36px;width:72px}'+
    (mode==='native' ? '' : 'input{position:absolute;clip-path:inset(50%);width:1px;height:1px}'+
     'input:checked+span{background:#9ade80}')+
    (css[mode] ? css[mode]+'{outline:3px solid #1955dd;outline-offset:3px}' : '')+
    '</style><button id=start>start</button><main>'+opts+'</main><button id=end>end</button>'
}
function arrowFallback() {
  const group = document.querySelector('main')
  group.addEventListener('keydown', e => {
    if (e.key.startsWith('Arrow')) group.dataset.arrows = ''
  })
  group.addEventListener('pointerdown', () => delete group.dataset.arrows)
  group.addEventListener('focusout', e => {
    if (!group.contains(e.relatedTarget)) delete group.dataset.arrows
  })
}
async function measure(page, mode) {
  await page.setContent(fixture(mode))
  if (mode==='arrows') await page.evaluate(arrowFallback)
  const steps = [
    '#start','Tab','ArrowRight','Tab','Shift+Tab','#C + span','ArrowLeft','Shift+Tab','Tab',
    'ArrowDown','Tab','Shift+Tab','ArrowUp','#B + span','ArrowRight','#B + span',
    'ArrowLeft','ArrowLeft','ArrowRight'
  ]
  const frames = []
  for (const step of steps) {
    if (step.startsWith('#')) {
      await page.locator(step).click()
      await page.mouse.move(359,127)
    } else await page.keyboard.press(step)
    await settle(page)
    const info = await page.evaluate(() => {
      const el = document.activeElement
      return {focus:el.id, checked:document.querySelector(':checked').id,
        visible:el.matches('input:focus-visible')}
    })
    const png = await page.screenshot({clip:{x:0,y:38,width:360,height:52}})
    frames.push({...info,step,png:png.toString('base64')})
  }
  return page.evaluate(async frames => {
    const canvas = Object.assign(document.createElement('canvas'),{width:360,height:52})
    const ctx = canvas.getContext('2d')
    for (const f of frames) {
      const img = new Image()
      img.src = 'data:image/png;base64,'+f.png
      await img.decode()
      ctx.drawImage(img,0,0)
      f.crops = Object.fromEntries(['A','B','C'].map((id,i) =>
        [id,ctx.getImageData(i*120,0,120,52).data]))
    }
    const unfocused = Object.fromEntries(frames.filter(f => ['start','end'].includes(f.focus))
      .map(f => [f.checked,f.crops]))
    function diff(a,b) {
      let changed=0
      for (let i=0;i<a.length;i+=4) {
        if (Math.max(...[0,1,2].map(k => Math.abs(a[i+k]-b[i+k])))>12) changed++
      }
      return changed
    }
    return frames.map(({step,focus,checked,visible,crops}) => {
      const base = unfocused[checked][checked]
      const unchecked = (checked==='A' ? unfocused.B : unfocused.A)[checked]
      return [step,focus,checked,+visible,diff(crops[checked],base),diff(base,unchecked)]
    })
  }, frames)
}
for (const engine of ['chromium','firefox','webkit']) await withBrowser(engine,async browser => {
  const page = await browser.newPage({viewport:{width:360,height:128}, reducedMotion:'reduce'})
  console.log(engine,browser.version(),'→ step, focus, checked, :focus-visible, focus pixels, checked pixels')
  for (const mode of Object.keys(css)) {
    const rows = await measure(page,mode)
    assert.equal(rows.length,19)
    assert.deepEqual(rows.slice(1,6).map(r=>r.slice(1,3)),[['A','A'],['B','B'],['end','B'],['B','B'],['C','C']])
    console.log(mode, JSON.stringify(rows))
    for (const [step,focus,checked,,pixels,selection] of rows) {
      const inside = ['A','B','C'].includes(focus)
      if (!selection || (inside && checked !== focus)) throw Error(mode+' selection '+step)
      if (['focus','within','arrows'].includes(mode)) {
        const expected = inside && !(mode==='arrows' && step.startsWith('#'))
        if (pixels !== (expected ? 756 : 0)) throw Error(mode+' outline '+step)
      }
    }
  }
})
