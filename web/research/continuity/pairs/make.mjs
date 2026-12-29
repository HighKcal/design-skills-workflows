import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtemp,readFile,realpath,writeFile} from 'node:fs/promises'
import {join,relative,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,withBrowser} from '../../browser.mjs'
import {spread} from '../../spread.mjs'
import {draw as pilot} from '../pilot/make.mjs'

const read=name=>readFile(new URL(name,import.meta.url),'utf8')
const hash=data=>createHash('sha256').update(data).digest('hex')
const write=(name,data)=>writeFile(name,data,{flag:'wx'})
const stringify=data=>JSON.stringify(data,null,2)+'\n'

export function order(text){
  const words=text.trim().split(/\s+/)
  const all=['rsxyi','mw','ht','01'].reduce((list,set)=>list.flatMap(k=>[...set].map(c=>k+c)),[''])
  assert.deepEqual([...words].sort(),all.sort())
  return words.map((key,i)=>{
    const [topic,size,presentation,flip]=key
    const view=topic==='r'?'0':topic==='s'?'1':null
    let labels=view===null?(topic==='i'?['p0','p0']:['A','B']):['p'+view,'t'+view]
    if(flip==='1')labels.reverse()
    return {id:String(i+1).padStart(2,'0'),key,topic,size,presentation,labels}
  })
}
export const draw=async()=>order(await read('order.txt'))

export const question=mode=>{
  const positions=mode==='h'?'왼쪽 / 오른쪽':'먼저 / 나중'
  return '웹사이트의 첫 화면 두 안을 비교해 주세요. 무엇을 보여 주는 곳인지, 어디에 눈이 가는지, 글자·그림의 크기와 배치가 내용의 성격을 얼마나 잘 살리는지 고려하면 시각적 완성도는 어느 쪽이 더 높습니까? '+positions+
    ' / 동률 / 동일 / 둘다미흡 / 보류 중 한 단어로 시작하세요. 다른 두 안이 대등하면 동률, 화면이 똑같아 보이면 동일, 확신하기 어려우면 보류입니다. 두 화면에서 직접 본 근거와 위치를 두세 문장으로 적어 주세요.'
}

async function local(path){
  assert.ok(path.startsWith('work/')||path.startsWith('runs/'))
  assert.ok(!path.includes('..')&&resolve(path)===await realpath(path))
  return readFile(path)
}

async function sources(folder,archive) {
  assert.match(folder,/^work\/impressions-[a-zA-Z0-9_-]+$/)
  assert.match(archive,/^(runs\/0005|work\/replays\/0005-[a-z0-9_-]{8})$/)
  const expected=JSON.parse(await read('../../position/views.json'))
  const v=JSON.parse(await local('runs/0005/state.json'))
  const images={}
  for(const size of 'mw'){
    const frame=size==='m'?'02-390':'01-1440'
    for (const [id,topic] of [['x1','x'],['y2','y']])for(const [i,label] of ['A','B'].entries()){
      const bytes=await local(join(archive,v.order[i],'views',id,frame+'.png'))
      assert.equal(hash(bytes),expected[[id,label,frame].join('/')],'Fifth run differs from the registered frame')
      images[size+topic+label]=bytes
    }
  }
  const ledger=JSON.parse(await local(join(folder,'capture.json')))
  for(const [index,r] of (await pilot()).entries()){
    const {id,key,size,style,from}=r
    const src=await local(join(folder,id,'one.png'))
    const name=size+style+from
    assert.equal(ledger[index].key,key)
    assert.equal(ledger[index].start,hash(src))
    if(images[name])assert.ok(src.equals(images[name]))
    images[name]=src
  }
  return images
}

export async function make(probe,archive='runs/0005'){
  const images=await sources(probe,archive)
  const out=await mkdtemp(join(await outputFolder('work'),'spread-'))
  const cache=new Map(),known=new Map(),ledger=[]
  await withBrowser('chromium',async b=>{
    const page=await b.newPage({deviceScaleFactor:1})
    for(const row of await draw()){
      const {labels,topic,size,id,presentation}=row
      const keys=labels.map(label=>size+(['x','y'].includes(topic)?topic:'')+label)
      const raw=keys.map(k=>images[k])
      const key=keys.join('-')
      if(!cache.has(key))cache.set(key,await spread(page,raw))
      const shots=cache.get(key)
      for(const [i,k] of keys.entries()){
        if(known.has(k))assert.equal(hash(shots[i]),known.get(k))
        known.set(k,hash(shots[i]))
      }
      const dir=await outputFolder(join(out,id))
      const files={}
      const pictures=presentation==='h'?[shots[2]]:shots.slice(0,2)
      for(const [i,picture] of pictures.entries()){
        const name=['one.png','two.png'][i]
        files[name]=hash(picture)
        await write(join(dir,name),picture)
      }
      await write(join(dir,'show.json'),stringify([{question:question(presentation),files}]))
      ledger.push({...row,sources:raw.map(hash),panels:shots.slice(0,2).map(hash),files})
    }
  })
  assert.equal(known.size,16)
  assert.equal(new Set(known.values()).size,16)
  await write(join(out,'ledger.json'),stringify(ledger))
  return relative(process.cwd(),out)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(await make(process.argv[2],process.argv[3]))
