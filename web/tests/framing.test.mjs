import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {withBrowser,settle,visit} from '../research/browser.mjs'

const root='research/framing'
const ratios=[[9,16],[4,5],[1,1],[16,9],[3,1],null]
const catalog=JSON.parse((await readFile(root+'/photos.js','utf8')).split('const photographs=')[1])
const desktop={width:1440,height:900}

// Enumerate integer positions independently. The general purpose tool supports fractions.
function reference(item,subject,shape){
  const [w,h]=item.size
  const [a,b]=shape??item.size
  const [l,t,r,bottom]=item.views[subject][1]
  const dx=Math.max(0,b*w-a*h), dy=Math.max(0,a*h-b*w)
  const fits=[]
  for(let n=0;n<=100;n++){
    if(b*l*100>=dx*n && a*t*100>=dy*n &&
       b*(w-r)*100>=dx*(100-n) && a*(h-bottom)*100>=dy*(100-n))fits.push(n)
  }
  return {fits,x:dx>0,y:dy>0}
}

test('each photo is linked to its official credit, size and local bytes',async()=>{
  const manifest=(await readFile(root+'/photos/sha256.txt','utf8')).trim().split('\n')
  const credits=await readFile(root+'/photos/CREDITS.md','utf8')
  assert.equal(new Set(catalog.map(p=>p.id)).size,6)
  assert.equal(manifest.length,catalog.length)
  for(const item of catalog){
    assert.ok(/^[a-z]+$/.test(item.id))
    const name=root+'/photos/'+item.id+'.jpg'
    const digest=createHash('sha256').update(await readFile(name)).digest('hex')
    assert.ok(manifest.includes(digest+'  '+name))
    assert.ok(credits.includes('['+item.title+']('+item.source+') | '+item.credit+' | '))
    assert.equal(new URL(item.source).origin,'https://www.fws.gov')
    assert.ok(credits.includes('('+item.id+'.jpg) · '+item.size.join('×')))
  }
})

async function state(page){
  return page.evaluate(()=>{
    const get=id=>document.getElementById(id)
    const rect=id=>{
      const {x,y,width,height}=get(id).getBoundingClientRect()
      return [x,y,width,height]
    }
    const choice=name=>Number(document.querySelector('input[name="'+name+'"]:checked').value)
    const image=get('photo')
    return {
      selected:['photograph','subject','ratio'].map(choice),
      natural:[image.naturalWidth,image.naturalHeight],
      file:new URL(image.currentSrc).pathname.split('/').at(-1),
      title:get('title').textContent,credit:get('byline').textContent,
      main:rect('canvas'),frame:rect('window'),frameHidden:get('window').hidden,
      mark:rect('region'),kind:get('advice').dataset.kind,
      text:get('explanation').innerText,position:get('position').valueAsNumber,
      objectPosition:getComputedStyle(image).objectPosition,
      css:get('snippet').value,
      cropped:get('crop').getAttribute('aria-pressed')==='true',
      overflow:document.documentElement.scrollWidth-innerWidth,
      ready:!get('canvas').hidden&&!get('advice').hidden
    }
  })
}
function close(actual,expected,id){
  assert.ok(Math.abs(actual-expected)<.25,id+' expected '+expected+' got '+actual)
}
function verify(q,n,s,r){
  const item=catalog[n], {size:[w,h]}=item
  const [a,b]=ratios[r]??item.size
  const {fits,x,y}=reference(item,s,ratios[r])
  assert.deepEqual(q.selected,[n,s,r])
  assert.ok(q.ready)
  assert.deepEqual(q.natural,item.size)
  assert.equal(q.file,item.id+'.jpg')
  assert.equal(q.title,item.title)
  assert.equal(q.credit,item.credit)
  assert.equal(q.overflow,0)
  const pos=q.position
  const ink= (x?pos:50)+'% '+(y?pos:50)+'%'
  assert.equal(q.objectPosition,ink)
  assert.equal(q.css,'aspect-ratio: '+a+' / '+b+';\nobject-fit: cover;\nobject-position: '+ink+';')
  const status=fits.includes(pos)?'kept':fits.length?'move':'resize'
  assert.equal(q.kind,status,JSON.stringify(q))
  if(fits.length&&(x||y)){
    const range=fits.length===1?fits[0]:fits[0]+'~'+fits.at(-1)
    assert.ok(q.text.includes(range+'%'),q.text+' expected '+range)
  }
  const [left,top,width,height]=q.main
  assert.ok(width>0&&height>0)
  assert.equal(q.frameHidden,q.cropped||(!x&&!y))
  if(q.cropped)close(width,height*a/b,'crop ratio')
  else{
    close(width,height*w/h,'source ratio')
    if(!q.frameHidden){
      const cw=Math.min(width,height*a/b),ch=Math.min(height,width*b/a)
      const target=[left+(width-cw)*pos/100,top+(height-ch)*pos/100,cw,ch]
      q.frame.forEach((v,i)=>close(v,target[i],'frame '+i))
    }
  }
  const k=Math.max(width/w,height/h)
  const [l,t,right,bottom]=item.views[s][1]
  const region=[
    left+(width-k*w)*pos/100+k*l,top+(height-k*h)*pos/100+k*t,
    (right-l)*k,(bottom-t)*k
  ]
  q.mark.forEach((v,i)=>close(v,region[i],'mark '+i))
}

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' keeps the selected photograph, guide, crop and CSS in sync',async()=>{
    await withBrowser(engine,async browser=>{
      await visit(browser,root,desktop,async(page,errors)=>{
        const counts={kept:0,move:0,resize:0}
        await page.locator('#mark').click()
        for(const [n,item] of catalog.entries()){
          await page.locator('#strip label').nth(n).click()
          await settle(page)
          for(let s=0;s<item.views.length;s++){
            await page.locator('#subjects label').nth(s).click()
            for(const r of ratios.keys()){
              await page.locator('#ratios label').nth(r).click()
              if(ratios[r])await page.locator('#center').click()
              const guide=await state(page)
              assert.equal(guide.cropped,false)
              assert.equal(guide.position,50)
              verify(guide,n,s,r)
              counts[guide.kind]++
              if(guide.kind!=='kept')await page.locator('#fit').click()
              const fitted=await state(page)
              const actual=fitted.selected[2]
              assert.equal(fitted.kind,'kept',JSON.stringify(fitted))
              assert.equal(actual!==r,guide.kind==='resize')
              verify(fitted,n,s,actual)
              await page.locator('#crop').click()
              const cropped=await state(page)
              assert.equal(cropped.cropped,true)
              assert.equal(cropped.css,fitted.css)
              verify(cropped,n,s,actual)
              await page.locator('#guide').click()
            }
          }
        }
        assert.deepEqual(counts,{kept:43,move:14,resize:21})
        assert.deepEqual(errors,[])
      })
    })
  })
}
