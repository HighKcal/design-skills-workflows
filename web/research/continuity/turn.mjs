// Compare what remains in view after a real key or tap. The original shop,
// the tabletop and the two-print viewer keep different things on the screen.
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {withBrowser,visit,settle,outputFolder} from '../browser.mjs'
import {editions,openShop} from './check.mjs'

const names=['반짝반짝빛나는별','반짝반짝빛나는달']
const sizes=['320x320','320x390','320x480','375x667','390x844','540x800','559x390',
  '560x320','568x320','740x700','844x390','844x761','900x320','1440x900']
const dimensions=s=>{
  const [width,height]=s.split('x').map(Number)
  return {width,height}
}

export function inspect() {
  const el=(s,root=document)=>root.querySelector(s)
  const all=s=>[...document.querySelectorAll(s)]
  const dialog=el('dialog[open]')
  const dual=el('#compare')
  const back=dual?dual.open:!el('#back').hidden
  const who=all('.who')
  const current=who.findIndex(node=>node.getAttribute('aria-pressed')==='true')
  const groups=dual?.open?all('.pair'):who
  const focus=document.activeElement
  const mark=focus.matches('input[name=art]')?focus.nextElementSibling:focus
  const style=getComputedStyle(mark)
  const matrix=getComputedStyle(mark.closest('.card')||mark).transform
  const {a,b}=new DOMMatrix(matrix==='none'?undefined:matrix)
  const pad=(parseFloat(style.outlineWidth)+parseFloat(style.outlineOffset))*(Math.abs(a)+Math.abs(b))
  const ring=style.outlineWidth==='3px'&&style.outlineStyle==='solid'
  const inside=(node,p=0)=>{
    if(!node||dialog&&!dialog.contains(node))return false
    const r=node.getBoundingClientRect(), c=dialog?.getBoundingClientRect()
    return r.width>0&&r.height>0&&getComputedStyle(node).visibility==='visible'&&
      r.left-p>=Math.max(0,c?.left??0)&&r.right+p<=Math.min(innerWidth,c?.right??innerWidth)&&
      r.top-p>=Math.max(0,c?.top??0)&&r.bottom+p<=Math.min(innerHeight,c?.bottom??innerHeight)
  }
  const box=node=>{
    const r=node.getBoundingClientRect()
    return [r.left,r.top,r.right,r.bottom].map(x=>Math.round(x*10)/10)
  }
  const r=mark.getBoundingClientRect()
  const center=focus.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  const command=dual?(dialog?el('#compare button'):el('#verify')):el('#turn')
  const pair=node=>['img','b','small'].every(s=>inside(el(s,node)))
  const rows=dual?.open?all('.pair').map(node=>[
    el('.front small',node).textContent,el('.front b',node).textContent,
    el('.front img',node).getAttribute('src'),el('.sheet b',node).textContent
  ]):who.map(node=>[el('b',node).textContent,el('small',node).textContent,el('img',node).getAttribute('src')])
  return {
    focus:focus.id||focus.name||focus.className||focus.nodeName,ring,center,outline:ring&&inside(mark,pad),
    scroll:scrollY,back,rows,current,person:el('#to').textContent,
    choice:el('input:checked').value,hero:el('#art').getAttribute('src'),caption:el('#caption').textContent,
    display:el('.display').offsetWidth,price:inside(el('#view')),
    activePair:pair(groups[current]),bothPairs:groups.every(pair),
    name:back&&inside(el('#to')),bothNames:!!dual?.open&&all('.sheet b').every(node=>inside(node)),
    art:!back&&inside(el('#art')),sample:!back&&inside(el('input:checked~b')),command:inside(command),
    overflow:document.documentElement.scrollWidth>innerWidth||!!dialog&&dialog.scrollWidth>dialog.clientWidth,
    commandBox:box(command),paperBox:box(el('#art')),addressBox:box(el('#to')),focusBox:box(mark)
  }
}

export async function exercise(page,problems,{size,engine,edition,mode},capture) {
  const row={size,engine,edition,mode,actions:[],states:{}}
  const dual=edition==='together'
  const first=edition==='studio'?'#plate':'#turn'
  const trigger=dual?'#verify':'#turn'
  const keys=mode==='keys'
  const key=async k=>{row.actions.push(k);await page.keyboard.press(k)}
  async function tap(selector,point=null) {
    const position=async()=>page.evaluate(({selector,point})=>{
      const target=document.querySelector(selector)
      const r=target.getBoundingClientRect()
      const x=point?.x??Math.round(r.left+r.width/2)
      const y=point?.y??Math.round(r.top+r.height/2)
      return {x,y,valid:target.contains(document.elementFromPoint(x,y))}
    },{selector,point})
    await settle(page)
    let result=await position()
    if(!result.valid&&!point){
      row.actions.push('scroll to '+selector)
      await page.locator(selector).evaluate(el=>el.scrollIntoView({block:'nearest',behavior:'instant'}))
      await settle(page)
      result=await position()
    }
    const {x,y,valid}=result
    assert.ok(valid,JSON.stringify({selector,result,size,engine,edition}))
    row.actions.push([selector,x,y])
    await page.touchscreen.tap(x,y)
    return {x,y}
  }
  const state=async (stage,back,initial=false)=>{
    await settle(page)
    const s=await page.evaluate(inspect)
    row.states[stage]=s
    if(capture)await capture(page,stage)
    const people=initial?['민서','하준']:names
    const current=initial?0:1
    const cards=[['랠리','rally'],initial?['스핀','spin']:['스트라이크','strike']]
    const [label,id]=cards[current]
    const person=people[current]
    const expected=people.map((name,i)=>{
      const result=[name,cards[i][0],cards[i][1]+'.svg']
      if(dual&&back)result.push(name)
      return result
    })
    const context=JSON.stringify({engine,edition,size,mode,stage})
    assert.deepEqual([s.back,s.current,s.person,s.choice,s.hero,s.caption,s.overflow],
      [back,current,person,id,id+'.svg',person+' · '+label,false],context)
    assert.deepEqual(s.rows,expected,context)
    if(keys){
      const wanted=back&&dual?'turn':initial?first.slice(1):stage==='chosen'?'art':trigger.slice(1)
      assert.equal(s.focus,wanted,context)
    }
  }

  if(keys){
    for(const k of ['Tab','Tab','Enter'])await key(k)
  }else await tap(first)
  row.entry=row.actions.length
  await state('entry',true,true)
  if(dual){
    if(keys)await key('Escape')
    else await tap('#compare button')
  }
  if(keys){
    await key('Tab')
    await key('Enter')
  }else await tap('#rename')
  for(const [i,name] of names.entries()){
    if(keys&&i)await key('Tab')
    if(!keys)await tap(i?'input[name=second]':'input[name=first]')
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText(name)
  }
  if(keys){
    const toSecond=dual?['Tab','Tab','Enter','Tab']:['Tab','Tab','Tab','Enter']
    for(const k of ['Enter',...toSecond,'Tab','ArrowRight'])await key(k)
  }else{
    await tap('#person-form button[type=submit]')
    await tap('.who:nth-of-type('+(dual?'2':'3')+')')
    await tap('input[value=strike]')
  }
  await state('chosen',false)
  const start=row.actions.length
  if(keys){
    if(edition==='index')for(let i=0;i<5;i++)await key('Shift+Tab')
    else await key('Tab')
    await state('ready',false)
  }
  let point
  for(const stage of ['back','front','repeat']){
    if(keys)await key(stage==='front'?'Space':'Enter')
    else if(dual&&stage==='front')await tap('#compare button')
    else point=await tap(trigger,point)
    await state(stage,stage!=='front')
    if(stage==='back')row.steps=row.actions.length-start
  }
  if(dual){
    if(keys)await key('Escape')
    else await tap('#compare button')
  }
  if(keys){
    const tabs=edition==='index'?6:1
    for(let i=0;i<tabs;i++)await key('Tab')
    await key('Enter')
  }else await tap('#view')
  await page.locator('#proof').waitFor()
  assert.deepEqual(await page.locator('.slip li').evaluateAll(rows=>rows.map(row=>[
    row.querySelector('b').textContent,row.querySelector('p').textContent,row.querySelector('img').getAttribute('src')
  ])),[[names[0],'랠리','rally.svg'],[names[1],'스트라이크','strike.svg']])
  assert.deepEqual(problems,[])
  return row
}
// The compact record is separate from raw coordinates. A touch visit has no
// keyboard assessment. A lone print has no simultaneous second address.
const fields=['engine','edition','size','mode','entryName','chosenArt','backName','backBoth',
  'backPair','backControl','frontArt','repeatName','keyPath','steps','assists']
export function evidence(rows){
  const keys=new Set()
  return [fields.join('\t'),...rows.map(row=>{
    const {engine,edition,size,mode,states,steps,actions}=row
    const id=[engine,edition,size,mode]
    assert.ok(!keys.has(id.join('/')))
    keys.add(id.join('/'))
    const isKey=mode==='keys'
    const {entry,chosen,back,front,repeat}=states
    const frames=[entry,chosen,...(isKey?[states.ready]:[]),back,front,repeat]
    assert.deepEqual(frames.map(frame=>frame.back),isKey?[true,false,false,true,false,true]:
      [true,false,true,false,true])
    const visibleKeys=isKey?frames.every(s=>s.center&&s.outline):null
    const values=[entry.name,chosen.art,back.name,edition==='together'?back.bothNames:null,
      back.activePair,back.command,front.art,repeat.name,visibleKeys]
    for(const v of values)assert.ok(v===null||typeof v==='boolean')
    const assists=actions.filter(s=>typeof s==='string'&&s.startsWith('scroll to ')).length
    return [...id,...values.map(v=>v===null?'-':Number(v)),steps,assists].join('\t')
  })].join('\n')+'\n'
}

// Optional screenshots are local evidence. They can be large.
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const out=await mkdtemp(join(await outputFolder('work'),'postcards-'))
  console.log(relative(process.cwd(),out))
  const shots=process.argv.includes('--shots')
  const all=[]
  for(const engine of ['chromium','webkit','firefox'])await withBrowser(engine,async browser=>{
    const rows=[]
    for(const edition of editions)for(const size of sizes)for(const mode of ['keys','touch']){
      const record={engine,size,mode,edition}
      const name=[engine,edition,size,mode].join('-')
      const save=(p,s)=>p.screenshot({path:join(out,name+'-'+s+'.png')})
      try{
        rows.push(await openShop(browser,edition,dimensions(size),(page,problems)=>
          exercise(page,problems,record,shots?save:null),visit,{hasTouch:mode==='touch'}))
      }catch(e){ throw Error('Failed visit '+name,{cause:e}) }
    }
    all.push(...rows)
    console.log(engine,rows.length)
    await writeFile(join(out,engine+'.json'),JSON.stringify(rows,null,2)+'\n')
  })
  await writeFile(join(out,'turn.tsv'),evidence(all))
}
