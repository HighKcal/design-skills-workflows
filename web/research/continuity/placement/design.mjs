import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {questions} from '../../observe.mjs'
import tasks from '../../../runs/0006/frozen/bench/questions.json' with {type:'json'}

export const versions=['1A','1B','2A','2B']
export const singles=['w0','w1','w2','d1','d2','m','e1','e2']
const binary=['0','1']
const names=['왼쪽','오른쪽']
const first='지금 선택한 수업 시각과 French curl을 꺼낼 서랍 코드·장수를 적으세요. Skylight에 표시된 강사와 거기에 놓을 French curl 장수도 알려 주세요. 각 답의 근거로 위치와 바로 옆에 보인 표기를 들어 주세요. 판단할 수 없으면 어디까지 보이는지 쓰세요. 계산하거나 화면 밖을 짐작하지 마세요.'
const follow='서랍에서 작업대까지 같은 무늬를 따라갈 때 이 구성이 어떤 영향을 줬나요? 실제 보이는 위치와 표현 한 가지를 들어 주세요. 보이지 않는 부분은 추정하지 마세요.'
const use=tasks.y.use
export const main=[...'12'].flatMap(n=>binary.flatMap(s=>binary.flatMap(w=>binary.map(c=>'p'+n+s+w+c))))
export const repeats=['r1000','r1111','r2000','r2111']
export const controls=['c1A00','c1B01','c2A10','c2B11']
export const population=versions.flatMap(v=>singles.map(s=>v+s)).concat(main,repeats,controls)

export function describe(key){
  assert.ok(population.includes(key))
  if(versions.includes(key.slice(0,2))){
    const site=key.slice(0,2),shot=key.slice(2)
    return {key,mode:'one',site,shot,questions:[first,follow]}
  }
  // S,W,C code which implementation comes first. For identical controls
  // W and C describe physical directions, since there is no second version.
  const [mode,n,s,w,c]=key,control=mode==='c'
  const sequence=control?s+s:(s==='0'?'AB':'BA')
  const write=control?Number(w):Number(s!==w)
  const choices=control?Number(c):Number(s!==c)
  const prompt=use+' 먼저 '+names[write]+', 다음 '+names[1-write]+'에서 이 목적과 관련된 표현을 하나씩 찾아 그 순서대로 위치와 보이는 모양·글자를 한 문장씩 적으세요. 비슷하면 비슷한 대로 적고 아직 선택은 쓰지 마세요.'
  const vote=questions(use)[1]
  const order=choices?vote.replace('왼쪽 / 오른쪽','오른쪽 / 왼쪽'):vote
  return {key,mode,n,sequence,write,choices,questions:[prompt,order]}
}

export function layout(input){
  const keys=input.trim().split(/\s+/)
  assert.deepEqual([...keys].sort(),[...population].sort())
  for(const key of repeats)assert.ok(keys.indexOf(key)-keys.indexOf('p'+key.slice(1))>=15)
  for(let i=1;i<keys.length;i++){
    const [a,b]=[keys[i-1],keys[i]].map(describe)
    if(a.mode==='one'&&b.mode==='one')assert.notEqual(a.site,b.site)
    if(a.mode!=='one'&&b.mode!=='one')assert.notEqual(a.n,b.n)
  }
  return keys.map((k,i)=>({id:String(i+1).padStart(2,'0'),...describe(k)}))
}
export const agenda=async()=>layout(await readFile(new URL('order.txt',import.meta.url),'utf8'))
