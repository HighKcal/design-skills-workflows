// Independent checks. Project heights from distances and count occupied minutes individually.
import assert from 'node:assert/strict'
export const starts=[630,660,690,720]
export const sessions=[
  ['Cut-paper Portraits',615,645],['Stitch a Spine',655,685],
  ['Ink from Acorns',680,705],['Accordion Books',710,740]
]
export const durations=[25,30,40]
export const time=min=>Math.floor(min/60)+':'+String(min%60).padStart(2,'0')
export function fair(duration,mask){
  assert.ok(durations.includes(duration) && Number.isInteger(mask) && mask>=0 && mask<16)
  const included=sessions.filter((_,i)=>mask&(1<<i))
  const rows=starts.map(start=>{
    const count=included.map(([name,first,end])=>{
      let minutes=0
      for(let t=start;t<start+duration;t++)if(t>=first && t<end)minutes++
      return [name,minutes]
    })
    return {start:time(start),end:time(start+duration),parts:Object.fromEntries(count),
      total:count.reduce((a,[,n])=>a+n,0)}
  })
  const minimum=Math.min(...rows.map(row=>row.total))
  return {duration,names:included.map(v=>v[0]),rows,
    best:mask?rows.filter(row=>row.total===minimum).map(row=>row.start):[]}
}

export const distances=[100,80,60,50]
const cast=[['토끼',16,0],['고양이',12,20],['병아리',6,40]]
export function theatre(distance){
  assert.ok(distances.includes(distance))
  const height=(h,d,l)=>h*l/(l-d)
  const rows=cast.map(([name,h,d])=>{
    const current=height(h,d,distance)
    return {name,height:current,delta:current-height(h,d,100)}
  })
  const maximum=Math.max(...rows.map(r=>r.height))
  return {distance,rows,leads:rows.filter(r=>r.height===maximum).map(r=>r.name)}
}
