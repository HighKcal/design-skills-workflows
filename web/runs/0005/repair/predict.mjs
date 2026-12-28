// Rebuild all four unlabeled WebKit decks. Do not show the route map to a reader.
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile,realpath} from 'node:fs/promises'
import {join,relative,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder} from '../../../research/browser.mjs'
import {digest} from '../checks/receipts.mjs'
import {verify} from './verify-focus.mjs'

const ids=['ax1','by2','bx2','ay1','ax2','by1','bx1','ay2']
const orders=[
  [3,9,0,4,2,7,6,8,14,15,5,12,10,1,11,13],
  [8,5,2,13,14,15,3,12,9,11,0,4,1,7,10,6],
  [15,6,13,4,5,10,3,2,8,7,14,11,9,12,0,1],
  [14,9,4,1,13,6,12,2,5,11,0,3,8,10,15,7]
]

export function decks() {
  return orders.map((order,d)=>order.map((t,j)=>{
    const i=Math.floor(t/2)
    const arm=t%2
    const width=[390,1440][(Math.floor(i/2)+arm+Math.floor(d/2))%2]
    // The first two decks couple direction to project within arm. Cross them,
    // then mix both targets within each project for the other two readers.
    const column=(i+arm+d+(d>=2?Math.floor(i/4):0))%2
    const name=[ids[i],arm?'original':'follow',width].join('-')
    return {id:String(j+1).padStart(2,'0'),name,column}
  }))
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const input=process.argv[2]
  const data=await verify(input)
  assert.equal(data.kind,'targets')
  assert.equal(data.engine,'webkit')
  const folder=await mkdtemp(join(await outputFolder('work/0005'),'predict-'))
  for (const [d,deck] of decks().entries()) {
    const out=await outputFolder(join(folder,String(d+1)))
    const map={}
    for (const {id,name,column} of deck) {
      const file=resolve(input,name,column+'-back.png')
      assert.equal(await realpath(file),file)
      const bytes=await readFile(file)
      await writeFile(join(out,id+'.png'),bytes,{flag:'wx'})
      map[id]=[name,column,digest(bytes)]
    }
    await writeFile(join(folder,(d+1)+'.json'),JSON.stringify(map,null,2)+'\n',{flag:'wx'})
  }
  console.log('Decks',relative(process.cwd(),folder))
}
