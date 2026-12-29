import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { outputFolder } from '../research/browser.mjs'
import { firstUse } from '../research/first-use.mjs'
import { evidence } from '../research/verify-visit.mjs'
import { compareDeliveries } from '../research/continuity/received.mjs'

const digest = value => createHash('sha256').update(value).digest('hex')
const keys = ['동관', '서관']
const samples = keys.map(key => ({key, sha256: digest('학교 ' + key + ' 2권')}))
const route = ['c 40 30', 'c 40 90', 'c 40 30', 'c 40 150']
const plan = {width: 390, stages: [{mode: 'receive', question: '두 장소의 인수 내역을 받으세요.'}]}

function fixture(mode) {
  assert.ok(['direct', 'waiting', 'other', 'stale'].includes(mode))
  return `<!doctype html><meta charset="utf-8"><style>
    body{margin:8px}button{display:block;width:150px;height:44px;margin-bottom:16px}
    </style><button id="save">받기</button><button id="swap">장소 바꾸기</button>
    <button id="info">도움말</button><p id="place">동관</p><p id="help"></p>
    <script>
    const mode = '${mode}'
    const get = id => document.getElementById(id)
    const plan = () => '학교 ' + get('place').textContent + ' 2권'
    function receive(value) {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}))
      a.download = '학교.txt'
      a.click()
    }
    let pending
    get('save').onclick = () => {
      if (mode === 'direct') receive(plan())
      if (mode === 'waiting') pending = plan()
      if (mode === 'stale') receive('학교 동관 2권')
    }
    function beforeChange() {
      if (mode === 'other') receive(plan())
      if (pending) { receive(pending); pending = null }
    }
    get('swap').onclick = () => {
      beforeChange()
      get('place').textContent = get('place').textContent === '서관' ? '동관' : '서관'
    }
    get('info').onclick = () => { beforeChange(); get('help').textContent = '두 권씩 인수하세요.' }
    </script>`
}

async function run(mode, actions = route) {
  const root = await mkdtemp(join(await outputFolder('work'), 'receipt-test-'))
  try {
    await mkdir(join(root, 'site'))
    await writeFile(join(root, 'site/index.html'), fixture(mode))
    await writeFile(join(root, 'plan.json'), JSON.stringify(plan))
    const inspected = []
    const folder = await firstUse(relative(process.cwd(), root), async function* () {
      yield* actions
      yield 'answer 완료'
    }(), () => {}, {
      async beforeAttempt({page, attempt, action}) {
        const point = action.split(' ').slice(1).map(Number)
        const observed = await page.evaluate(([x, y]) => ({
          save: document.elementFromPoint(x, y).id === 'save',
          key: document.getElementById('place').textContent
        }), point)
        inspected.push({attempt, ...observed})
      }
    })
    const rows = (await readFile(join(folder, 'events.jsonl'), 'utf-8')).trim()
      .split('\n').map(line => JSON.parse(line))
    return {rows, inspected, result: compareDeliveries(rows, inspected, samples)}
  } finally {
    await rm(root, {recursive: true, force: true})
  }
}

test('same two visibly correct files can follow different controls', async () => {
  const direct = await run('direct')
  assert.ok(direct.result.aligned)
  const missing = structuredClone(direct.inspected)
  missing[1].save = null
  assert.ok(!compareDeliveries(direct.rows, missing, samples).aligned)
  const extra = structuredClone(direct.rows)
  extra.splice(-1, 0, {...extra.find(r => r.file), stage:-1, visible:false})
  assert.ok(!compareDeliveries(extra, direct.inspected, samples).complete)
  const reversed = compareDeliveries(direct.rows, direct.inspected, [...samples].reverse())
  assert.ok(!reversed.selection && !reversed.contents)
  assert.deepEqual(direct.rows.filter(r => r.file).map(f => f.after), [1, 3])
  const waiting = await run('waiting')
  const other = await run('other')
  for (const r of [waiting, other]) {
    assert.deepEqual(r.rows.filter(f => f.file).map(f => f.after), [2, 4])
    assert.ok(r.result.contents && r.result.selection)
    assert.ok(!r.result.nearby && !r.result.aligned)
  }
  assert.deepEqual(evidence(waiting.rows), evidence(other.rows))
  const skip = [route[1], route[3]]
  const withoutSave = await run('waiting', skip)
  const unrelated = await run('other', skip)
  assert.equal(withoutSave.result.complete, false)
  assert.equal(unrelated.result.contents, true)
  assert.equal(unrelated.result.selection, false)
  assert.equal(unrelated.result.aligned, false)
})

test('volume and timing cannot detect repeated old text', async () => {
  const {result, rows, inspected} = await run('stale')
  assert.ok(result.complete && result.nearby)
  assert.ok(!result.contents && !result.aligned)
  const same = compareDeliveries(rows, inspected, [samples[0], {...samples[1], sha256:samples[0].sha256}])
  assert.ok(same.contents && !same.distinct && !same.aligned)
  const hidden = structuredClone(rows)
  hidden.find(r => r.file).visible = false
  assert.ok(!compareDeliveries(hidden, inspected, samples).complete)
  assert.throws(() => compareDeliveries(rows.slice(0, -1), inspected, samples), /incomplete/)
  assert.throws(() => compareDeliveries(rows, inspected.slice(1), samples), /replay attempts/)
})
