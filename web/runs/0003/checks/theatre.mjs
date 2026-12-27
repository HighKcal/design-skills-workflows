import {distanceControl} from './distance.mjs'
import assert from 'node:assert/strict'
import {journeys} from './driver.mjs'
import {expectedStage,stageValues,measures} from './reading.mjs'

async function first(page){
  return page.evaluate(()=>{
    const all=css=>Array.from(document.querySelectorAll(css))
    const num=value=>{
      const values=value.match(/-?\d+/g)
      if(values?.length!==1)throw Error('Inspect number '+value)
      return Number(values[0])
    }
    const vertical=!!document.querySelector('.lane')
    const records=all(vertical?'.record':'.measurements')
    const frames=all(vertical?'.animal use':'#actors use[id$="-figure"]')
    const crowns=all(vertical?'.name svg':'#actors use[id$="-crown"]')
    const bars=all(vertical?'.meter':'.bar')
    const rows=[],boxes=[]
    for(const [i,record] of records.entries()){
      const name=vertical?record.querySelector('.name').innerText.trim():
        record.querySelector('.height').innerText.split(/\d/)[0].trim()
      const height=num(vertical?all('.lane .height b')[i].innerText:record.querySelector('.height strong').innerText)
      const opening=num(record.querySelector(vertical?'.opening':'.growth>span').innerText)
      const delta=num(record.querySelector(vertical?'.diff':'.growth strong').innerText)
      rows.push({name,height,opening,delta})
      const r=frames[i].getBoundingClientRect()
      const badge=getComputedStyle(crowns[i])
      const [base,added]=vertical?
        ['.first','.extra'].map(css=>bars[i].querySelector(css).getBoundingClientRect().height):
        [...bars[i].children].map(el=>el.getBoundingClientRect().width)
      boxes.push({figure:r.height,foot:r.bottom,base,added,crown:badge.visibility==='visible'&&badge.display!=='none'})
    }
    const speech=document.querySelector('#verdict').innerText
    const distance=num(document.querySelector('input:checked').closest('label').innerText)
    return {distance,rows,speech,boxes}
  })
}

async function ticks(page){
  return page.evaluate(()=>{
    const all=css=>Array.from(document.querySelectorAll(css))
    const num=el=>Number(el.innerText.match(/-?\d+/)[0])
    const boxes=[]
    const rows=all('#readings .reading').map((record,i)=>{
      const lane=all('#actors .lane')[i]
      const height=num(lane.querySelector('.value'))
      const opening=num(record.querySelector('.initial'))
      const delta=num(record.querySelector('.difference'))
      const name=record.querySelector('.name').innerText.trim()
      const r=lane.querySelector('.shadow .cutout').getBoundingClientRect()
      const base=lane.getBoundingClientRect().bottom-lane.querySelector('.reference').getBoundingClientRect().bottom
      const added=lane.querySelector('.gain').getBoundingClientRect().height
      const icon=getComputedStyle(lane.querySelector('.value'),'::before').content
      boxes.push({figure:r.height,foot:r.bottom,base,added,crown:!['normal','none'].includes(icon)})
      return {name,height,opening,delta}
    })
    const distance=num(document.querySelector('input:checked').closest('label'))
    const speech=document.querySelector('#cast .phrase').innerText
    return {distance,rows,speech,boxes}
  })
}

async function curtains(page){
  return page.evaluate(()=>{
    const all=css=>Array.from(document.querySelectorAll(css))
    const num=el=>Number(el.innerText.match(/-?\d+/)[0])
    const boxes=[]
    const rows=all('#measurements .measurement').map((record,i)=>{
      const player=all('#players>g')[i]
      const height=num(record.querySelector('strong span'))
      const opening=num(record.querySelector('.comparison'))
      const delta=num(record.querySelector('.comparison b'))
      const name=record.querySelector('strong').firstChild.textContent.trim()
      const r=player.querySelector('.silhouette').getBoundingClientRect()
      const bottom=player.getScreenCTM().f
      const base=bottom-player.querySelector('.marker').getScreenCTM().f
      const added=player.querySelector('.bracket').getBoundingClientRect().height
      const badge=getComputedStyle(player.querySelector('use[href="#crown"]'))
      boxes.push({figure:r.height,foot:r.bottom,base,added,crown:badge.visibility==='visible'&&badge.display!=='none'})
      return {name,height,opening,delta}
    })
    const distance=num(document.querySelector('#choices button[aria-pressed="true"]'))
    const speech=document.querySelector('#announcement').innerText
    return {distance,rows,speech,boxes}
  })
}

export const readers={'theatre1/before':first,'theatre1/after':first,'theatre2/before':curtains,'theatre2/after':ticks}
export async function exercise({page,act,inspect,condition,notes}){
  const read=readers[condition.id+'/'+condition.side]
  assert.ok(read)
  const observe=async()=>{
    const {distance,rows,speech}=await read(page)
    return stageValues(distance,rows,speech)
  }
  const names=['00-opening','05-lamp','06-last','07-return','08-home']
  notes.graphic={}
  for(const [i,distance] of [100,80,50,60,100].entries()){
    if(i){
      const {target,hit}=distanceControl(page,condition.id,condition.side,distance)
      await act(target,hit)
    }
    await inspect(names[i],expectedStage(distance),observe)
    const {speech,boxes}=await read(page)
    notes.graphic[names[i]]={speech,...measures(distance,boxes)}
  }
}
if(process.argv[1]?.endsWith('/theatre.mjs'))await journeys('theatre',exercise)
