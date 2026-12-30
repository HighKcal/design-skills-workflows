import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { relative, join } from 'node:path'
import { firstUse } from '../research/first-use.mjs'
import { commands, evidence, replayVisit } from '../research/verify-visit.mjs'
import { outputFolder } from '../research/browser.mjs'

const site = `<!doctype html><meta charset="utf-8"><style>
button {position:absolute;top:10px;left:10px;width:95px;height:45px}
#save {top:70px}
</style>
<button id="choose">A</button><button id="save">TXT</button>
<script>
const item = document.getElementById("choose")
item.onclick = () => {
  item.textContent = item.textContent === 'A' ? 'B' : 'A'
  document.body.style.background = item.textContent === 'B' ? 'pink' : 'white'
}
document.getElementById('save').onclick = () => {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(new Blob([item.textContent + ' 결과']))
  a.download = item.textContent + '.txt'
  a.click()
}
</script>`
const plan = {
  width: 390,
  stages: [
    { mode: 'look', question: '먼저 본 것' },
    { mode: 'use', question: '바꾸고 고른 것' },
    { mode: 'receive', question: '파일의 항목' },
    { mode: 'first', question: '처음과 지금' }
  ]
}

async function fixture(use) {
  const base = await mkdtemp(join(await outputFolder('work'), 'inspect-'))
  try {
    await mkdir(join(base, 'site'))
    await writeFile(join(base, 'site', 'index.html'), site)
    await use(relative(process.cwd(), base),
      data => writeFile(join(base, 'plan.json'), JSON.stringify(data)))
  } finally {
    await rm(base, { recursive: true })
  }
}
const read = async dir => (await readFile(join(dir, 'events.jsonl'), 'utf8'))
  .trim().split('\n').map(row => JSON.parse(row))

test('a fresh response precedes each question, observation is fixed, first pixels return', async () => {
  await fixture(async (folder, write) => {
    await write(plan)
    const printed = []
    async function* actions() {
      assert.ok(printed[0].includes(plan.stages[0].question))
      yield 'c 22 22'
      yield 'answer   '
      assert.ok(!printed.join('').includes(plan.stages[1].question))
      yield 'answer A'
      assert.ok(printed.join('').includes(plan.stages[1].question))
      yield 'c 22 22 | resize'
      yield 'next'
      // Move off the native download button before comparing pixels with the initial page.
      yield 'c 22 90 | m 350 630'
      yield 'c 22 22'
      assert.ok(!printed.join('').includes('A.txt'))
      yield 'answer B'
      yield 'c 22 90'
      assert.ok(printed.join('').includes('B 결과'))
      yield 'answer B가 왔다.'
      yield 'c 22 22'
      yield 'answer 첫 화면은 A'
    }
    const dir = await firstUse(folder, actions(), s => printed.push(s))
    assert.ok(!printed.join('').includes('A 결과'))
    const rows = await read(dir)
    assert.deepEqual(rows.filter(r => r.file).map(r => [r.stage, r.visible]), [[1, false], [2, true]])
    assert.deepEqual(rows.filter(r => r.answer).map(r => [r.stage, r.screen, r.answer]), [
      [0, '001.png', 'A'], [1, '003.png', 'B'], [2, '004.png', 'B가 왔다.'], [3, '001.png', '첫 화면은 A']
    ])
    assert.ok(rows.at(-1).complete)
    assert.equal(printed.filter(t => t.endsWith('/001.png')).length, 3)
    assert.equal(printed.filter(t => t.includes('허용된')).length, 5)
    const shot = name => readFile(join(dir, name))
    const initial = await shot('001.png')
    assert.ok(!(await shot('003.png')).equals(initial))
    assert.ok((await shot('002.png')).equals(initial))
    assert.equal(initial.readUInt32BE(16), 390)
  })
})

test('a new recipient sees only the prepared state, stopping records no invented answer', async () => {
  await fixture(async (folder, write) => {
    await write({ ...plan, width: 1440, start: ['c 20 22'] })
    const printed = []
    async function* stop() { yield 'quit' }
    const dir = await firstUse(folder, stop(), s => printed.push(s))
    assert.ok(!printed.join('').includes('20 22'))
    assert.ok(!printed.join('').includes(plan.stages[1].question))
    const rows = await read(dir)
    assert.equal(rows.length, 2)
    assert.deepEqual(rows[1], { stage: 0, stopped: true })
    const initial = await readFile(join(dir, rows[0].name))
    assert.equal(initial.readUInt32BE(16), 1440)
    await write({ ...plan, width: 1440 })
    const other = await firstUse(folder, stop(), () => {})
    assert.notEqual(dir, other)
    assert.ok(!(await readFile(join(other, '001.png'))).equals(initial))
  })
})

test('rejects other folders, unexpected stages, widths and setup actions', async () => {
  await assert.rejects(firstUse('research/at-use'))
  await fixture(async (folder, write) => {
    for (const invalid of [{width: 320}, {start: ['resize']}, {start: ['next']}, {stages: []},
      {stages: [{ mode: 'change', question: 'hi' }]}, {stages: [{ mode: 'use', question: '\n' }]}]) {
      await write({ ...plan, ...invalid })
      await assert.rejects(firstUse(folder), {name: 'AssertionError'})
    }
  })
})

test('no message from an alert can precede the first observation', async () => {
  await fixture(async (dir, write) => {
    await write({ ...plan, start: ['c 20 22'] })
    await writeFile(join(dir, 'site/index.html'), site.replace("item.onclick = () => {",
      "item.onclick = () => { alert('HIDDEN');"))
    const lines = []
    async function* trial() { yield 'quit' }
    const rows = await read(await firstUse(dir, trial(), s => lines.push(s)))
    assert.ok(!lines.join('').includes('HIDDEN'))
    assert.ok(!lines.join('').includes(plan.stages[0].question))
    assert.deepEqual(rows.find(r => r.dialog), { stage: -1, dialog: 'alert', visible: false })
    assert.ok(rows.at(-1).stopped)
  })
})

test('late content before the receive action stays hidden, same-size files differ in the record', async () => {
  await fixture(async (dir, write) => {
    await write(plan)
    await writeFile(join(dir, 'site/index.html'), site.replace('a.click()', 'setTimeout(() => a.click(), 1300)'))
    const printed = []
    async function* trial() {
      yield 'answer 처음'
      yield 'c 22 90 | c 22 20'
      yield 'answer 다음'
      await wait(1550)
      assert.ok(!printed.join('').includes('A 결과'))
      yield 'c 22 90'
      await wait(1550)
      yield 'answer 받은 항목'
      yield 'answer 인상'
    }
    const rows = await read(await firstUse(dir, trial(), s => printed.push(s)))
    const files = rows.filter(r => r.file)
    assert.deepEqual(files.map(r => [r.stage,r.after,r.visible]), [[2,null,false],[2,3,true]])
    assert.equal(files[0].bytes, files[1].bytes)
    assert.equal(rows.find(r => r.filesShown !== undefined).filesShown, 1)
    assert.deepEqual(files.map(r => r.sha256),
      ['A 결과','B 결과'].map(v => createHash('sha256').update(v).digest('hex')))
    assert.ok(printed.join('').includes('B 결과'))
  })
})

test('an answer before delivery stays unverified even if the file arrives in the next stage', async () => {
  await fixture(async (dir, write) => {
    await write({ ...plan, stages: plan.stages.slice(2) })
    await writeFile(join(dir, 'site/index.html'), site.replace('a.click()', 'setTimeout(() => a.click(), 1250)'))
    const printed = []
    async function* trial() {
      yield 'c 22 90'
      yield 'answer 확인 못함'
      await wait(1600)
      yield 'answer 인상'
    }
    const rows = await read(await firstUse(dir, trial(), s => printed.push(s)))
    assert.equal(rows.find(r => r.answer).filesShown, 0)
    assert.ok(!printed.join('').includes('A 결과'))
    assert.deepEqual(rows.filter(r => r.file).map(r => [r.stage, r.visible]), [[1,false]])
  })
})

test('preserve navigation and tested positions without replaying text or failed events', async () => {
  await fixture(async (folder, write) => {
    await write({ ...plan, stages: [{ mode: 'use', question: '둘러보기' }] })
    const lines = [
      'm 24.5 20 | c 21 20 | w -110 0 | key Shift+Tab',
      'text sample_text | key q | show | c 590 20 | key ArrowDown',
      'answer done'
    ]
    const rows = await read(await firstUse(folder, async function* () { yield* lines }(), () => {}))
    assert.deepEqual(rows.filter(row => row.route).map(row => row.route), [
      ['m 24.5 20', 'c 21 20', 'w -110 0', 'key Shift+Tab'],
      [null, null, 'show', null]
    ])
    assert.ok(!JSON.stringify(rows).includes('sample_text'))
    assert.ok(rows.at(-1).complete)
  })
})

test('revisit preserves the reader’s pixels, stage boundaries and downloaded bytes separately', async () => {
  await fixture(async (folder, write) => {
    await write({ ...plan, start: ['m 160 160'] })
    const actions = ['answer A', 'c 22 22 | m 168 180', 'answer B', 'c 22 90', 'answer file', 'answer remembered']
    const dir = await firstUse(folder, async function* () { yield* actions }(), () => {})
    const rows = await read(dir)
    assert.deepEqual(commands(rows), actions.map(s => s.startsWith('answer') ? 'answer replay' : s))
    const other = structuredClone(rows)
    other.find(r => r.file).sha256 = '0'.repeat(64)
    assert.notDeepEqual(evidence(rows), evidence(other))
    other.find(r => r.route).route[0] = null
    assert.throws(() => commands(other), /unrecorded/)
    assert.throws(() => commands(rows.slice(0, -1)), /incomplete/)
    const observed = []
    const result = await replayVisit(relative(process.cwd(), dir), {
      async afterFrame({page,name,stage}) {
        observed.push([name,stage,await page.locator('#choose').innerText()])
      }
    })
    assert.deepEqual(observed,[['001.png',-1,'A'],['002.png',1,'B'],['003.png',2,'B']])
    assert.match(result.dir, /^work\/rehearsal-[\w-]+\/visit-[\w-]+$/)
    try {
      assert.deepEqual(result.changed, [])
      assert.equal(result.pictures, 3)
      assert.equal(result.files, 1)
      assert.deepEqual(await read(dir), rows)
      assert.deepEqual((await read(result.dir)).filter(r => r.answer).map(r => r.answer), Array(4).fill('replay'))
    } finally { await rm(join(result.dir, '..'), { recursive: true, force: true }) }
  })
})

test('the delivered selection and the next selection can legitimately differ', async () => {
  await fixture(async (folder, write) => {
    await write(plan)
    const actions = ['answer first','c 22 22','answer use','c 22 90','c 22 22','answer recently received','answer done']
    const dir = await firstUse(folder,async function* () { yield* actions }(),()=>{})
    const rows = await read(dir)
    const screens = [], attempts = []
    const replayed = await replayVisit(relative(process.cwd(),dir),{
      async afterFrame({page,name,stage}) {
        if (stage===2) screens.push([name,await page.locator('#choose').innerText()])
      },
      async beforeAttempt({page,attempt,action}) {
        attempts.push([attempt,action,await page.locator('#choose').innerText()])
      }
    })
    try {
      assert.deepEqual(screens,[['003.png','B'],['004.png','A']])
      assert.deepEqual(attempts,[[2,'c 22 90','B'],[3,'c 22 22','B']])
      const [download] = rows.filter(r=>r.file)
      assert.equal(download.sha256,createHash('sha256').update('B 결과').digest('hex'))
      assert.equal(download.after,2)
      assert.equal(rows.find(r=>r.stage===2 && r.answer).screen,'004.png')
      assert.equal(replayed.files,1)
      assert.equal(replayed.pictures,4)
      assert.deepEqual(await read(dir),rows)
    } finally { await rm(join(replayed.dir,'..'),{recursive:true,force:true}) }
  })
})

test('variant parameters select the first page before scripts run and stay out of the reader log', async () => {
  await fixture(async (folder, write) => {
    const stages = [{mode:'look', question:'무엇이 보이나요?'}]
    await write({ width:390, entryQuery:{ caption:'inside', label:'A+B & C #2' }, stages })
    await writeFile(join(folder,'site','index.html'),`<p></p><script>
      const params = new URLSearchParams(location.search)
      const seen = Number(sessionStorage.getItem('seen')) + 1
      sessionStorage.setItem('seen',seen)
      document.querySelector('p').textContent = [seen, location.pathname, params.get('caption'), params.get('label')].join('|')
    </script>`)
    const printed = [], frames = []
    const observe = { async afterFrame({page}) { frames.push(await page.locator('p').innerText()) } }
    const dir = await firstUse(folder, async function*(){yield 'answer 확인'}(), s => printed.push(s), observe)
    const replayed = await replayVisit(relative(process.cwd(),dir),observe)
    try {
      assert.deepEqual(frames, Array(2).fill('1|/|inside|A+B & C #2'))
      assert.deepEqual(replayed.changed, [])
      assert.doesNotMatch(printed.join(' '), /inside|caption/)
      assert.doesNotMatch(JSON.stringify(await read(dir)), /inside|caption/)
    } finally { await rm(join(replayed.dir,'..'),{recursive:true,force:true}) }
    for (const entryQuery of [null, ['bad'], 'path', {caption:1}]) {
      await write({width:390,entryQuery,stages})
      await assert.rejects(firstUse(folder, async function*(){}()),{code:'ERR_ASSERTION'})
    }
  })
})
