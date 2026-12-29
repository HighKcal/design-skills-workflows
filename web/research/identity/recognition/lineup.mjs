import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// Random check numbers unrelated to the shops, recorded in presentation order.
const pins='6376 4133 1831 9916 2071 7959 7067 8508 6065 4460 5561 8369 4250 1190 2124 8348 5726 8194 5413 4255 9797 6646 3539 1263 4724 8560 4004 1526 9938 5356 6425 1504'.split(' ')

export const conditions=['realP','realQ','realR','flatP','flatQ','crossP','crossQ','shared']
export const layouts=[
  {order:'PQ',marks:'KM'},
  {order:'PQ',marks:'MK'},
  {order:'QP',marks:'MK'},
  {order:'QP',marks:'KM'}
]

export function lineup(text) {
  const order=text.trim().split(/\s+/)
  const expected=conditions.flatMap(c=>layouts.map((_,i)=>c+(i+1)))
  assert.deepEqual([...order].sort(),expected.sort(),'Incomplete or duplicated condition')
  assert.equal(new Set(pins).size,order.length)
  return order.map((key,i)=>{
    const group=key.slice(0,-1),line=Number(key.slice(-1))
    const {order,marks}=layouts[line-1]
    const flat=group.startsWith('flat')||group==='shared'
    const starts=[...order].map(name=>name+'-home'+(flat?'-plain':''))
    const origin=group==='shared'?null:group.at(-1)
    const last=origin?origin+'-book'+(flat?'-plain':group.startsWith('cross')?'-other':''):'P-read'
    return {pin:pins[i],id:String(i+1).padStart(2,'0'),key,group,line,origin,order,marks:marks+'X',panels:[...starts,last]}
  })
}

export async function draw() {
  return lineup(await readFile(new URL('order.txt',import.meta.url),'utf8'))
}

export function choice(row,answer) {
  if (answer==='N'||answer==='U')return {answer,selected:answer,position:null}
  if (!['K','M'].includes(answer))throw Error('Expected K, M, N, or U')
  const position=row.marks.indexOf(answer)+1
  return {answer,selected:row.order[position-1],position}
}

export function corner(row,notes) {
  const colors=row.panels.map(id=>notes[id].color)
  const hits=[0,1].filter(i=>colors[i]===colors[2])
  return hits.length===2?'U':hits.length===0?'N':row.marks[hits[0]]
}
