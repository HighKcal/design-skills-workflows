// The two names differ only at the end. Read the second one, before and
// after moving the card into the centre of a short window if necessary.
import assert from 'node:assert/strict'
import {firefox} from 'playwright'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,settle} from '../browser.mjs'
import {openShop} from '../continuity/check.mjs'
import {enterNames,pixels} from './stars.mjs'
import {compareLayers} from './layers.mjs'

export const people=['달빛운동장친구별','달빛운동장친구달']
export async function minimum(px,use){
  const prefs=px?Object.fromEntries(['ko','x-western','x-unicode','ja','zh-CN']
    .map(lang=>['font.minimum-size.'+lang,px])):{}
  const browser=await firefox.launch({firefoxUserPrefs:prefs})
  try{return await use(browser)}finally{await browser.close()}
}

export async function secondName(page,edition){
  await page.locator('#rename').click()
  assert.ok(await enterNames(page,people))
  await page.locator('.who').last().click()
  await page.locator('input[value=strike]').click()
  await page.locator(edition==='studio'?'#plate':'#turn').click()
  await page.mouse.move(0,0)
  await settle(page)
  assert.equal(await page.locator('#to').innerText(),people[1])
}

export async function inspectPaper(page,edition,save){
  await secondName(page,edition)
  const prefix=edition==='together'?'#back .sheet':'#back'
  if(save)await save('opened',await page.screenshot())
  function extent(scope) {
    const paper=document.querySelector(scope)
    const name=paper.querySelector('b')
    const modal=paper.closest('dialog')
    function box(node) {
      const {top,bottom,left,right}=node.getBoundingClientRect()
      const bounds=modal?.getBoundingClientRect()
      return {top,bottom,left,right,inside:top>=Math.max(0,bounds?.top??0)&&
        left>=Math.max(0,bounds?.left??0)&&right<=Math.min(innerWidth,bounds?.right??innerWidth)&&
        bottom<=Math.min(innerHeight,bounds?.bottom??innerHeight)}
    }
    return {paper:box(paper),name:box(name),scroll:scrollY,dialog:modal?.scrollTop,
      footer:Boolean(paper.querySelector('small').offsetHeight),
      extraWidth:document.documentElement.scrollWidth-innerWidth}
  }
  const start=await page.evaluate(extent,prefix)
  if(!start.paper.inside){
    await page.locator(prefix).evaluate(el=>el.scrollIntoView({block:'center'}))
    await settle(page)
  }
  const centred=await page.evaluate(extent,prefix)
  const roles={stamp:'.stamp',label:'.stamp + span',name:'b',rule:'hr'}
  if(centred.footer)roles.footer='small'
  const selectors=Object.fromEntries(Object.entries(roles).map(([k,s])=>[k,prefix+' '+s]))
  const compare=[['stamp','label'],['stamp','name'],['label','name'],['name','rule']]
  if(centred.footer)compare.push(['name','footer'],['rule','footer'])
  const readings=await compareLayers(page,selectors,compare,save)
  const result={start,centred,readings}

  if(centred.footer){
    // Insert a span for this one Hangul syllable only if it leaves every
    // pixel unchanged. Inserting a span may itself change shaping or wrapping.
    const before=await page.screenshot()
    const name=page.locator('#to')
    await name.evaluate(el=>{
      const part=document.createElement('span')
      const text=el.textContent
      el.textContent=text.slice(0,-1)
      part.textContent=text.slice(-1)
      el.appendChild(part)
    })
    try{
      await settle(page)
      result.split=await pixels(page,[before,await page.screenshot()])
      if(!result.split.changed)result.last=await compareLayers(page,
        {last:'#to > span',footer:selectors.footer},[['last','footer']])
    }finally{
      await name.evaluate(el=>{el.textContent=el.textContent})
      await settle(page)
    }
    result.restored=await pixels(page,[before,await page.screenshot()])
  }
  return result
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const dir=await mkdtemp(join(await outputFolder('work'),'lettering-'))
  console.log(dir)
  const rows=[]
  for(const size of [0,16,18,20,24])await minimum(size,async browser=>{
    for(const edition of ['studio','together']){
      for(const [width,height] of [[320,390],[375,750]]){
        const prefix=[edition,size,width,height].join('-')
        await openShop(browser,edition,{width,height},async(page,issues)=>{
          const row=await inspectPaper(page,edition,(tag,shot)=>writeFile(join(dir,prefix+'-'+tag+'.png'),shot))
          assert.deepEqual(issues,[])
          rows.push({engine:browser.version(),edition,size,width,height,...row})
          console.log(prefix,row.centred.paper.inside,row.readings.moved,
            row.readings.pairs.map(pair=>pair.common.join('/')).join(' '),row.last?.pairs[0].common)
        })
      }
    }
  })
  await writeFile(join(dir,'observations.json'),JSON.stringify(rows,null,2)+'\n')
}
