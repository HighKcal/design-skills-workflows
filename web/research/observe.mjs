// Print the same picture at each stage. Commit observations before the opinion.
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {writeFile} from 'node:fs/promises'
import {outputFolder} from './browser.mjs'
import {spread} from './spread.mjs'

export const digest=data=>createHash('sha256').update(data).digest('hex')
export function questions(goal){
  if(!goal?.trim()||goal.includes('\n'))throw Error('Expected one context')
  return [
    goal+' 왼쪽과 오른쪽에서 이 목적과 관련된 구체적인 표현을 하나씩만 찾으세요. 양쪽 순서로 각각 한 문장에 화면 위치와 보이는 모양·글자를 적으세요. 비슷하면 비슷한 대로 적고 아직 선택은 쓰지 마세요.',
    goal+' 앞서 본 요소가 이 장면에서 주는 인상을 대조하세요. 목적에 어울리는 그림과 글자, 여백의 구성을 함께 보면 어느 쪽의 시각적 완성도가 더 높습니까? 왼쪽 / 오른쪽 / 동률 / 동일 / 둘다미흡 / 보류 중 한 단어로 시작하고 이유를 한두 문장으로 적으세요. 두 안이 대등하면 동률, 똑같아 보이면 동일입니다. 실제 동작이나 보이지 않는 부분은 추정하지 마세요.'
  ]
}

export async function prepare(page,folder,sources,goal){
  const path=await outputFolder(folder)
  const [a,b,picture]=await spread(page,sources)
  const files={'pair.png':digest(picture)}
  const panels=questions(goal).map(question=>({question,files}))
  await writeFile(join(path,'pair.png'),picture,{flag:'wx'})
  await writeFile(join(path,'show.json'),JSON.stringify(panels,null,2)+'\n',{flag:'wx'})
  return {sources:sources.map(digest),panels:[a,b].map(digest),sheet:digest(picture)}
}
