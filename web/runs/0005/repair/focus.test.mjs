import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {bands,colors} from './ink.mjs'
import {withBrowser} from '../../../research/browser.mjs'
import {condition} from './intent.mjs'
import {complete,reading,checkRoute,validatePair,elsewhere,kept} from './verify-focus.mjs'
import {course} from './focus.mjs'
import {inventory,original,sites} from './workspace.mjs'
import {radio} from './radio.mjs'

test('all known Tab rules retain their original branch, including overrides', async()=>{
  const before=await inventory()
  assert.equal(Object.keys(before).length,24)
  for (const site of sites) {
    const css=await readFile(join(original(site),'style.css'),'utf8')
    const data={'style.css':css,'main.js':''}
    radio('follow')(data,site)
    assert.ok(data['style.css'].includes(':where([type="radio"]):focus'))
    assert.equal(data['style.css'].split(':focus-visible').length,css.split(':focus-visible').length)
    if (site==='ay2') assert.match(data['style.css'],/input:checked:where\(\[type="radio"\]\):focus/)
    if (site==='ay1') assert.match(data['style.css'],/label:has\(:where\(\[type="radio"\]\):focus\)/)
    const pilot={'style.css':css,'main.js':''}
    condition('skip')(pilot,site)
    assert.equal(pilot['style.css'],data['style.css'])
    assert.ok(data['main.js'].indexOf('PageUp')<data['main.js'].indexOf('event.ctrlKey'))
    assert.ok(pilot['main.js'].indexOf('PageUp')>pilot['main.js'].indexOf('event.ctrlKey'))
  }
  assert.deepEqual(await inventory(),before)
  assert.throws(()=>original('../x1'))
  assert.throws(()=>radio('line')({'style.css':''},'ax1'))
})

const row=(w,h)=>({viewport:[w,h],extra:0,words:[{visible:true}],body:true,text:true,
  ink:true,kind:'solid',width:'3px',bleed:7,face:[20,10,40,30],ring:true})

test('missing outline, clipped stroke and hidden word are separate observations',()=>{
  const r=row(100,100)
  reading(r,100,100)
  assert.throws(()=>reading({...r,kind:'none'},100,100))
  assert.throws(()=>reading({...r,face:[6,10,40,30]},100,100))
  assert.throws(()=>reading({...r,words:[{visible:false}]},100,100))
  reading({...r,kind:'none',ink:false,ring:false},100,100)
})

test('one duplicate, a skipped resize, or a change in the wrong group fails',()=>{
  assert.throws(()=>complete(['x','x'],['x','y']))
  const make=(tag,size)=>({tag,...row(...size),key:['F17',tag==='right'?'right':'left']})
  const states=[make('start',[1440,900]),...course.flatMap(s=>['resize','right','back'].map(t=>make(t,s)))]
  const run={states,column:1,site:'by2'}
  checkRoute(run)
  assert.throws(()=>checkRoute({...run,states:states.slice(1)}))
  assert.throws(()=>checkRoute({...run,column:0}))
  states.at(-1).key[0]='F18'
  assert.throws(()=>checkRoute(run))
})

test('same values must lead to different next actions in the two paths',()=>{
  function route(column) {
    const entry={key:['F17','left'],ring:true,scroll:[0,0]}
    const other={...entry,key:column?['F17','right']:['F18','left']}
    const shot={focusVisible:true,scroll:[0,0],digest:'abc'}
    return {column,path:{entry,other,back:entry,next:other},
      shots:{entry:shot,back:shot,next:shot},tabMatch:true}
  }
  const plan={site:'ay1',same:true,paths:[route(0),route(1)]}
  validatePair(plan)
  assert.throws(()=>validatePair({...plan,same:false}))
  plan.paths[1].path.next.key[1]='left'
  assert.throws(()=>validatePair(plan))
})

test('exclude unexecuted movement and distinguish re-centering from staying away',()=>{
  const away={scroll:[0,500],label:[40,-150,80,-50],viewport:[390,320]}
  const route={start:{scroll:[0,0]},away,resized:{scroll:[0,499]}}
  assert.ok(kept(route))
  assert.ok(!elsewhere({...route,start:away}))
  assert.ok(!elsewhere({...route,away:{...away,label:[30,-40,80,2]}}))
  assert.ok(!elsewhere({...route,away:{focusLost:true}}))
  assert.ok(!kept({...route,resized:{scroll:[0,0]}}))
})

test('only exact stroke pixels that return after the intervention count',async()=>{
  await withBrowser('chromium',async browser=>{
    const page=await browser.newPage({viewport:{width:96,height:96}})
    const sources=[]
    for (const edges of ['solid solid solid solid','none none none none','solid none solid solid']) {
      await page.setContent('<style>div{position:absolute;inset:17px;border:3px #123456;border-style:'+edges+'}</style><div></div>')
      sources.push((await page.screenshot()).toString('base64'))
    }
    const regions=bands([20,20,76,76],3,96,96)
    const sides=await page.evaluate(colors,{regions,sources,viewport:[96,96],color:'rgb(18, 52, 86)'})
    assert.equal(sides.right.matches,0)
    assert.equal(sides.right.unstable,84)
    for (const side of ['left','top','bottom']) assert.deepEqual(sides[side],{matches:84,unstable:0})
  })
})

test('four decks cover both targets at both widths without reusing a route',async()=>{
  const {decks}=await import('./predict.mjs')
  const groups=decks()
  const index=groups.flat().map(row=>row.name+'-'+row.column)
  assert.equal(index.length,64)
  assert.equal(new Set(index).size,64)
  for (const deck of groups) {
    assert.equal(new Set(deck.map(r=>r.name)).size,16)
    for (const site of sites) for (const arm of ['original','follow']) {
      assert.equal(deck.filter(r=>r.name.startsWith(site+'-'+arm+'-')).length,1)
    }
  }
  for (const deck of groups.slice(2)) for (const type of ['x','y']) for (const c of [0,1]) {
    for (const width of [390,1440]) for (const a of ['original','follow']) {
      assert.equal(deck.filter(r=>r.name.slice(1,2)===type && r.column===c &&
        r.name.endsWith('-'+a+'-'+width)).length,1)
    }
  }
})

test('published predictions correspond to the correct deck, path and denominator',async()=>{
  const {decks}=await import('./predict.mjs')
  const report=await readFile(new URL('./README.md',import.meta.url),'utf8')
  const answers=Array.from(report.matchAll(/\| (\d) \| `([01?]{16})` \| (\d+)\/8 \| (\d+)\/8 \|/g))
  assert.equal(answers.length,4)
  for (const [i,deck] of decks().entries()) {
    const [,id,row,unknown,hit]=answers[i]
    assert.equal(Number(id),i+1)
    assert.equal(deck.filter((r,j)=>r.name.includes('-original-') && row[j]==='?').length,Number(unknown))
    assert.equal(deck.filter((r,j)=>r.name.includes('-follow-') && row[j]===String(r.column)).length,Number(hit))
  }
})
