import assert from 'node:assert/strict'
import {mkdtemp,readFile,realpath,writeFile} from 'node:fs/promises'
import {join,relative,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,withBrowser} from '../../browser.mjs'
import {digest,prepare} from '../../observe.mjs'
import {draw as pilot} from '../pilot/make.mjs'

const read=name=>readFile(new URL(name,import.meta.url),'utf8')
const cards='인쇄소에서 두 사람에게 줄 운동 엽서를 기분 좋게 고르고 싶다.'
const goals={
  r:cards,s:cards,
  x:'이웃의 바느질 모임에서 우산천으로 만드는 물고기 발을 처음 접한다. 여름 창가에 걸었을 모습이 궁금하다.',
  y:'무늬목 공방에서 상자 뚜껑을 디자인할 때 쓰는 도구를 처음 접한다. 결의 흐름이 어떻게 맞물릴지 궁금하다.',
  u:'다른 무늬를 골랐다. 창에 걸린 물고기의 방향과 높이를 살펴 끈을 준비하고 싶다.',
  v:'다른 무늬목과 이음 방향으로 바꿨다. 뚜껑에 나타난 옹이 위치와 간격을 비교하고 싶다.'
}

export async function draw(){
  const rows=(await read('order.txt')).trim().split(/\s+/)
  const expected=[...'rsxyuvd'].flatMap(k=>['m0','m1','w0','w1'].map(s=>k+s))
  assert.deepEqual([...rows].sort(),expected.sort())
  return rows.map((key,i)=>{
    const [topic,size,flip]=key
    const item=topic==='d'?(flip==='0'?'u':'v'):topic
    const card=item==='r'||item==='s'
    const site='xu'.includes(item)?'x2':'y1'
    const frame='xy'.includes(item)?(size==='m'?'02-390':'01-1440'):
      (size==='m'?'06-390-handoff':'09-1440-handoff')
    const keys=card?['p','t'].map(k=>size+k+(item==='r'?'0':'1')):
      ['A','B'].map(side=>[site,side,frame].join('/'))
    if(topic==='d')keys[1]=keys[0]
    else if(flip==='1')keys.reverse()
    return {key,id:String(i+1).padStart(2,'0'),goal:goals[item],keys}
  })
}

async function local(name){
  assert.ok(name.startsWith('work/')||name.startsWith('runs/'))
  assert.ok(!name.includes('..')&&resolve(name)===await realpath(name))
  return readFile(name)
}

async function make(probe,archive='runs/0005'){
  assert.match(probe,/^work\/impressions-[\w-]+$/)
  assert.match(archive,/^(runs\/0005|work\/replays\/0005-[a-z0-9_-]{8})$/)
  const refs=JSON.parse(await read('../../position/views.json'))
  const {order}=JSON.parse(await local('runs/0005/state.json'))
  const log=JSON.parse(await local(join(probe,'capture.json')))
  const sources=new Map()
  for(const [i,{id,key,size,style,from}] of (await pilot()).entries()){
    const name=size+style+from
    const data=await local(join(probe,id,'one.png'))
    assert.equal(key,log[i].key)
    assert.equal(digest(data),log[i].start)
    if(sources.has(name))assert.ok(sources.get(name).equals(data))
    sources.set(name,data)
  }
  const dir=await mkdtemp(join(await outputFolder('work'),'intent-'))
  const ledger=[],seen=new Map()
  await withBrowser('chromium',async b=>{
    const p=await b.newPage({deviceScaleFactor:1})
    for(const row of await draw()){
      const raw=[]
      for(const key of row.keys){
        if(!sources.has(key)){
          const [id,side,frame]=key.split('/')
          const bytes=await local(join(archive,order['AB'.indexOf(side)],'views',id,frame+'.png'))
          assert.equal(digest(bytes),refs[key])
          sources.set(key,bytes)
        }
        raw.push(sources.get(key))
      }
      const packet=await prepare(p,join(dir,row.id),raw,row.goal)
      for(const [i,k] of row.keys.entries()){
        if(seen.has(k))assert.equal(seen.get(k),packet.panels[i])
        seen.set(k,packet.panels[i])
      }
      ledger.push({...row,...packet})
    }
  })
  assert.equal(new Set(seen.values()).size,24)
  await writeFile(join(dir,'ledger.json'),JSON.stringify(ledger,null,2)+'\n',{flag:'wx'})
  console.log(relative(process.cwd(),dir))
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await make(process.argv[2],process.argv[3])
