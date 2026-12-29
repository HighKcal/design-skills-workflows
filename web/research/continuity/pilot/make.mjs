// Calibrate evidence from stills. Do not add these changes to the live shop.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,visit,withBrowser,settle} from '../../browser.mjs'
import {plainPng} from '../../review-screens.mjs'

const read=name=>readFile(new URL(name,import.meta.url),'utf8')
const product='research/continuity/weekend'
const sum=b=>createHash('sha256').update(b).digest('hex')
const first='이 화면의 시각 디자인을 그대로 발행할지, 일부 수정할지, 구성을 다시 짤지 판단해 주세요. 판단하기 어려워도 됩니다. 발행 / 수정 / 재구성 / 보류 중 한 단어로 시작하고, 먼저 눈이 가는 곳부터 글자·그림·여백이 어떻게 어울리거나 어긋나는지 화면 위치와 함께 두세 문장으로 적어 주세요.'
const next='이번에는 마지막 선택표 자체를 봐 주세요. 각 사람의 이름과 그림 제목을 옮기고, 그 옆 작은 그림에서 직접 보이는 바탕색과 사물 모양을 한 줄에 함께 적어 주세요. 제목과 그림의 관계를 일치 / 불일치 / 모름 중 하나로 먼저 표시하세요. 보이지 않는 부분은 모름으로 둡니다.'
const conditions=['mw','pt','01','01','cl']
export function assign(text){
  const all=conditions.reduce((list,options)=>list.flatMap(k=>[...options].map(c=>k+c)),[''])
  const draw=text.trim().split(/\s+/)
  assert.deepEqual([...draw].sort(),all.sort(),'Expect the 32 unique assignments')
  return draw.map((key,i)=>{
    const [size,style,from,to,mode]=key
    const id=String(i+1).padStart(2,'0')
    const thumbs=mode==='l'?from:to
    return {id,key,size,style,from,to,thumbs,mode}
  })
}
export const draw=async()=>assign(await read('order.txt'))

const ordered=(from,list)=>from==='0'?list:[...list].reverse()
const art=k=>ordered(k,['rally.svg','spin.svg'])
const title=k=>ordered(k,['랠리','스핀'])
const names=['민서','하준']

async function capture(page,zone,words,pictures){
  const check=async()=>{
    await settle(page)
    const seen=await page.evaluate(selector=>{
      const rows=[...document.querySelectorAll(selector)]
      return rows.map(row=>{
        const img=row.querySelector('img')
        const bounds=row.getBoundingClientRect()
        return [row.querySelector('b').innerText,row.querySelector('p, small').innerText,
          img.getAttribute('src'),img.naturalWidth>0,bounds.height>0&&bounds.top>=0&&bounds.bottom<=innerHeight]
      })
    },zone)
    assert.deepEqual(seen,names.map((n,i)=>[n,title(words)[i],art(pictures)[i],true,true]))
  }
  await check()
  const bytes=await page.screenshot({animations:'disabled',caret:'hide'})
  plainPng(bytes)
  await check()
  return bytes
}

async function expose(page,row,css){
  const {style,from,to,thumbs}=row
  const swap=()=>page.locator('#exchange').evaluate(el=>el.click())
  if(from==='1')await swap()
  await page.mouse.move(0,0)
  const layout=()=>page.evaluate(()=>{
    const selectors='.display,.people,.who,#exchange,.designs label,.main,#turn,.buy'
    const boxes=[...document.querySelectorAll(selectors)].filter(e=>e.offsetWidth).map(e=>{
      const {x,y,width,height}=e.getBoundingClientRect()
      return [x,y,width,height]
    })
    return [document.querySelector('#studio').innerText,boxes]
  })
  const initial=await layout()
  const h=await page.locator('#studio h1').evaluate(el=>getComputedStyle(el).height)
  if(style==='t'){
    await page.locator('h1').first().evaluate((el,h)=>el.style.setProperty('--original-height',h),h)
    await page.addStyleTag({content:css})
  }
  const start=await capture(page,'.who',from,from)
  assert.deepEqual(await layout(),initial,'The text and positions of the controls must be unchanged')
  assert.equal(await page.locator('#art').getAttribute('src'),art(from)[0])
  if(from!==to)await swap()
  await page.locator('#view').evaluate(el=>el.click())
  await page.mouse.move(0,0)
  const normal=await capture(page,'.slip li',to,to)
  const bounds=await page.locator('.slip li img').evaluateAll(nodes=>nodes.map(el=>{
    const {left,top,right,bottom}=el.getBoundingClientRect()
    return [Math.floor(left),Math.floor(top),Math.ceil(right),Math.ceil(bottom)]
  }))
  if(to===thumbs)return {start,end:normal,normal,bounds}
  await page.locator('.slip li img').evaluateAll((nodes,files)=>{
    nodes.forEach((el,i)=>{el.src=files[i]})
  },art(thumbs))
  const end=await capture(page,'.slip li',to,thumbs)
  return {start,end,normal,bounds}
}

async function effects(page,{end,normal,bounds}) {
  const counts=await page.evaluate(async ({images,bounds})=>{
    const [before,after]=await Promise.all(images.map(async src=>{
      const img=new Image()
      img.src='data:image/png;base64,'+src
      await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=innerWidth
      canvas.height=innerHeight
      const ctx=canvas.getContext('2d')
      ctx.drawImage(img,0,0)
      return ctx.getImageData(0,0,innerWidth,innerHeight).data
    }))
    const count=[0,0,0]
    for(let i=0;i<before.length;i+=4){
      if(before[i]===after[i]&&before[i+1]===after[i+1]&&before[i+2]===after[i+2])continue
      const x=(i/4)%innerWidth,y=Math.floor(i/4/innerWidth)
      const j=bounds.findIndex(([l,t,r,b])=>x>=l&&x<r&&y>=t&&y<b)
      count[1+j]++
    }
    return count
  },{bounds,images:[normal,end].map(b=>b.toString('base64'))})
  assert.equal(counts[0],0)
  assert.ok(counts[1]>0&&counts[2]>0)
  return counts.slice(1)
}

export async function make(){
  const css=await read('type.css')
  const dir=await mkdtemp(join(await outputFolder('work'),'impressions-'))
  const entries=await draw()
  // One source per distinct stimulus. Equivalent conditions share those exact bytes.
  const starts=new Map(),ends=new Map(),diff=new Map()
  await withBrowser('chromium',async b=>{
    for(const size of 'mw')for(const from of '01')for(const style of 'pt'){
      const view=size==='m'?{width:390,height:844}:{width:1440,height:900}
      await visit(b,product,view,async(page,issues)=>{
        const to=from==='0'?'1':'0'
        const shots=await expose(page,{style,from,to,thumbs:from},css)
        starts.set(size+style+from,shots.start)
        if(style==='p'){
          ends.set(size+to+to,shots.normal)
          ends.set(size+to+from,shots.end)
          diff.set(size+to+from,await effects(page,shots))
        }
        assert.deepEqual(issues,[])
      })
    }
  })
  assert.equal(new Set([...starts.values(),...ends.values()].map(sum)).size,16)
  const ledger=[]
  for(const row of entries){
    const {id,size,style,from,to,thumbs}=row
    const dest=await outputFolder(join(dir,id))
    const start=starts.get(size+style+from)
    const end=ends.get(size+to+thumbs)
    const counts=thumbs===to?[0,0]:diff.get(size+to+thumbs)
    assert.ok(counts)
    const create=(n,data)=>writeFile(join(dest,n),data,{flag:'wx'})
    const panels=[{question:first,files:{'one.png':sum(start)}},{question:next,files:{'two.png':sum(end)}}]
    await create('one.png',start)
    await create('two.png',end)
    await create('show.json',JSON.stringify(panels,null,2)+'\n')
    ledger.push({...row,counts,start:sum(start),end:sum(end)})
  }
  await writeFile(join(dir,'capture.json'),JSON.stringify(ledger,null,2)+'\n',{flag:'wx'})
  return relative(process.cwd(),dir)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(await make())
