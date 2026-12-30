// Prepare one isolated, static site per reader. Run only in web/.
import assert from 'node:assert/strict'
import { readFile, writeFile, copyFile, mkdtemp, mkdir, realpath } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { outputFolder } from '../browser.mjs'

const windowTask = {
  room: 'Window',
  time: '09–11시',
  look: 'Patio의 아치 너머에 보이는 것을 살펴보고',
  light: '창살 그림자를 만들 직사광',
  object: '파란 소파'
}
const patioTask = {
  room: 'Patio',
  time: '14–16시',
  look: 'Rouge의 벽에 비친 빛의 모양을 살펴보고',
  light: '바닥까지 닿는 직사광',
  object: '파란 항아리'
}
const files = ['index.html', 'studio.css', 'studio.js', 'dawn.webp', 'noon.webp', 'dusk.webp']

function questions({ room, time, look, light, object }) {
  return [
    ['look', '처음 눈에 들어온 것과 더 보고 싶은 부분을 하나씩 짚어 주세요.'],
    [
      'use',
      `3월 20일 ${room}에서 ${time}를 골라 주세요. 이미 선택돼 있어도 한 번 눌러 주세요. ${look} ${room}으로 돌아오세요. 다른 방에서 본 것과 돌아온 방의 시간·요금을 알려 주세요.`
    ],
    [
      'use',
      '카메라 자리까지 가로 420 × 깊이 340cm가 필요합니다. Window와 Patio에서 이대로 들어가는 곳과 들어가지 않는 곳을 확인해 주세요. 아직 돌리지 말고 도면에 나온 근거도 적어 주세요.'
    ],
    [
      'use',
      `같은 세트를 한 번만 90° 돌려 두 방을 다시 비교해 주세요. 이제 맞는 방과 그 방의 앞뒤 여유를 읽은 다음, 도면에 있는 ${room} 보기로 돌아와 멈추세요. 결과와 지금 보이는 방을 답해 주세요.`
    ],
    [
      'look',
      `지금까지 본 화면만 기준으로 답해 주세요. ${room}의 큰 사진은 몇 월, 몇 시 몇 분에 어떤 빛으로 연출했나요? 대여할 때 ${light}을 쓸 수 있나요? 각각 어디서 확인했는지와 알 수 없는 부분을 구분해 주세요.`
    ],
    [
      'use',
      `이제 필요한 곳을 더 열어 보세요. ${room} 사진의 월·시각·빛과 대여할 때 ${light}에 대한 답을 유지하거나 고쳐 주세요. ${object}가 기본 제공되는지, 옮길 수 있는지도 근거와 함께 알려 주세요.`
    ],
    [
      'receive',
      `돌린 치수를 그대로 두고 처음 고른 ${room} ${time} 촬영 메모 파일을 한 번 받아 보세요. 받은 내용에 적힌 방·시간·세트 크기와 맞춤 여부를 알려 주세요.`
    ]
  ].map(([mode, question]) => ({ mode, question }))
}

// Each pair has two independent conversations. They see the same task in opposite conditions.
export const trials = [
  [390, windowTask, false],
  [1440, patioTask, true],
  [1440, windowTask, true],
  [390, patioTask, false]
].flatMap(([width, task, first]) =>
  [first, !first].map((inside) => ({
    width,
    entryQuery: inside ? { caption: 'inside' } : {},
    stages: questions(task)
  }))
)

export async function prepare() {
  assert.equal(process.cwd(), fileURLToPath(new URL('../../', import.meta.url)).slice(0, -1))
  const source = resolve('research/specimens/rooms')
  const base = await mkdtemp(join(await outputFolder('work/spaces'), 'visits-'))
  const folders = []
  for (const trial of trials) {
    const dir = await mkdtemp(join(base, 'reader-'))
    await mkdir(join(dir, 'site'))
    for (const name of files) {
      const file = join(source, name)
      const target = join(dir, 'site', name)
      assert.equal(await realpath(file), file)
      await copyFile(file, target)
      assert.ok((await readFile(file)).equals(await readFile(target)))
    }
    await writeFile(join(dir, 'plan.json'), JSON.stringify(trial, null, 2) + '\n', { flag: 'wx' })
    folders.push(relative(process.cwd(), dir))
  }
  await writeFile(join(base, 'order.txt'), folders.join('\n') + '\n', { flag: 'wx' })
  return { dir: relative(process.cwd(), base), folders }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const result = await prepare()
  console.log(result.dir)
  for (const name of result.folders) console.log(name)
}
