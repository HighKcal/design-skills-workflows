import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

// The first five releases shared the same four openings. The list is independent of
// browser.mjs so a change in the capture code cannot change both sides of the test.
const first=[['01-1440',1440,900],['02-390',390,844],['03-768',768,900],['04-320',320,640]]
const journal=['05-index','06-preview','07-large']
const stock=['05-selected','06-pull','07-pair']
const theatre=['05-lamp','06-last','07-return']
const fair=['05-middle','06-long','07-subset']
const story=['05-river','06-lake','07-note']
const objects=['05-detail','06-sheet']
const match=[
  ['05-390-flow',390,844],['06-390-handoff',390,844],['07-390-end',390,844],
  ['08-1440-flow',1440,900],['09-1440-handoff',1440,900],['10-1440-end',1440,900]
]
const plans=[
  ['01-390-start',390,844],['02-1440-start',1440,900],
  ['03-390-use',390,844],['04-1440-use',1440,900]
]
const edits=[
  ['01-390-first',390,844],['02-1440-first',1440,900],
  ['03-390-pick',390,844],['04-1440-pick',1440,900],
  ['05-390-commit',390,844],['06-1440-commit',1440,900],
  ['07-390-done',390,844],['08-1440-done',1440,900]
]
function withOpenings(tasks){
  return Object.fromEntries(Object.entries(tasks).map(([name,extra])=>
    [name,[...first,...extra.map(code=>typeof code==='string'?[code,390,844]:code)]]))
}
const catalog={
  '0001':withOpenings({cinema:['05-detail','06-empty','07-saved'],print:['05-stock','06-compare','07-invalid']}),
  '0002':withOpenings({journal1:journal,journal2:journal,stock1:stock,stock2:stock}),
  '0003':withOpenings({fair1:fair,fair2:fair,theatre1:theatre,theatre2:theatre}),
  '0004':withOpenings({objects1:objects,objects2:objects,story1:story,story2:story}),
  '0005':withOpenings({x1:match,x2:match,y1:match,y2:match}),
  '0006':{x1:plans,x2:plans,y1:plans,y2:plans},
  '0007':{x1:edits,x2:edits,y1:edits,y2:edits},
}

export function manifest(id){
  if(!Object.hasOwn(catalog,id))return undefined
  return Object.entries(catalog[id]).flatMap(([name,scenes])=>
    scenes.map(([file,w,h])=>[name+'/'+file+'.png',w,h]))
}

// Deliberately limited to the lab's own Chromium captures, after browser decoding.
// Metadata is never stripped or silently rewritten during a comparison.
export function plainPng(bytes){
  assert.deepEqual(bytes.subarray(0,8),Buffer.from('89504e470d0a1a0a','hex'),'Expected PNG capture')
  const chunks=[]
  for(let pos=8;pos<bytes.length;){
    assert.ok(pos+12<=bytes.length,'Incomplete chunk')
    const length=bytes.readUInt32BE(pos)
    const type=bytes.toString('latin1',pos+4,pos+8)
    assert.ok(['IHDR','IDAT','IEND'].includes(type),'Unexpected PNG chunk '+type)
    if(type==='IEND')assert.equal(length,0)
    chunks.push(type)
    pos+=12+length
    assert.ok(pos<=bytes.length,'Truncated capture')
  }
  assert.ok(chunks.length>=3 && chunks[0]==='IHDR' && chunks.at(-1)==='IEND' &&
    chunks.slice(1,-1).every(v=>v==='IDAT'),'Unexpected capture layout')
}

export async function checkRegistered(run,scenes){
  const id=run.match(/^(?:runs\/|work\/replays\/)(\d{4,})(?:-|$)/)?.[1]
  const expected=manifest(id)
  if(!expected)return false
  assert.deepEqual(scenes,expected,'Names, counts and dimensions must match the registered list')
  for(const side of ['before','after'])for(const [name] of expected)
    plainPng(await readFile(join(run,side,'views',name)))
  return true
}
