// Reproduce the published paths on trusted W6 static sites without the private work folder.
import assert from 'node:assert/strict'
import { cp, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { outputFolder } from '../../../research/browser.mjs'
import { firstUse } from '../../../research/first-use.mjs'
import { compareDeliveries } from '../../../research/continuity/received.mjs'
import tasks from '../frozen/bench/questions.json' with {type:'json'}
import { observeJourney } from './revisit.mjs'
import { run, targets } from './plans.mjs'

const fields = 'id assignment plan change withheld answerFrames saveSteps scrollY changedFrames peak firstTXT secondTXT'.split(' ')

export function decode(input) {
  const [heading, ...lines] = input.trimEnd().split('\n')
  assert.deepEqual(heading.split('\t'),fields)
  assert.equal(lines.length,32)
  return lines.map((line,i) => {
    const data = line.split('\t')
    assert.equal(data.length,fields.length)
    const row = Object.fromEntries(fields.map((key,index) => [key,data[index]]))
    assert.equal(row.id,'u'+String(i+1).padStart(2,'0'))
    assert.match(row.assignment,/^[xy][12] (390|1440) (one|two) [AB]$/)
    const [pair,width,,side] = row.assignment.split(' ')
    const plan = row.plan.split('|'), change = row.change.split('|')
    const steps = [...plan, ...change]
    for (const step of steps) assert.match(step,/^(c \d+ \d+|w -?\d+|key (ArrowDown|Enter))$/)
    const numbers = s => s.split(',').map(n => {
      assert.match(n,/^\d+$/)
      return Number(n)
    })
    assert.deepEqual(numbers(row.answerFrames),[1,1+plan.length,1+steps.length])
    const save = numbers(row.saveSteps), ys = numbers(row.scrollY)
    assert.equal(save.length,2)
    assert.ok(save[0]>plan.length && save[1]>save[0] && save[1]<=steps.length)
    assert.equal(ys.length,1+steps.length)
    const hashes = [row.firstTXT,row.secondTXT]
    for (const hash of hashes) assert.match(hash,/^[a-f0-9]{64}$/)
    assert.notEqual(...hashes)
    return {id:row.id,pair,width:Number(width),side,plan,change,save,ys,hashes}
  })
}

async function retrace(recipe, source) {
  const {id,pair,width,plan,change,save,ys,hashes} = recipe
  const goals = targets(pair)
  const stages = tasks[pair[0]].stages
  const root = await mkdtemp(join(await outputFolder('work/0006'), 'repeat-'+id+'-'))
  assert.equal(await realpath(source),resolve(source))
  await cp(source,join(root,'site'),{recursive:true})
  await writeFile(join(root,'plan.json'),JSON.stringify({width,stages}),{flag:'wx'})
  const {hooks,frames,inspected} = observeJourney(pair)
  // Re-issue only actions that reached the browser. Responses are never simulated.
  const path = await firstUse(relative(process.cwd(),root),async function* () {
    yield 'answer replay'
    yield* plan
    yield 'answer replay'
    yield* change
    yield 'answer replay'
  }(), () => {}, hooks)
  const events = (await readFile(join(path,'events.jsonl'),'utf8')).trim().split('\n').map(s => JSON.parse(s))
  const expected = ['one','two'].map((when,i) => ({key:goals[when].join(' '),sha256:hashes[i]}))
  const status = compareDeliveries(events,inspected,expected)
  assert.ok(status.aligned,JSON.stringify(status))
  assert.ok(!events.some(e => e.withheld || e.dialog || e.actions?.includes('failed')))
  assert.deepEqual(events.filter(e => e.name).slice(1).map(e => e.route),
    [...plan,...change].map(step => [step]))
  assert.deepEqual(inspected.filter(a => a.save).map(a => a.attempt),save)
  const at = [frames[0],frames[plan.length],frames.at(-1)]
  assert.deepEqual(at.map(f => f.key),['initial','one','two'].map(s => goals[s].join(' ')))
  for (const frame of [...frames,...inspected]) {
    assert.ok(frame.key)
    assert.deepEqual(frame.matches,[frame.key])
  }
  assert.deepEqual(frames.map(f => f.scroll[1]),ys)
  console.log(id,relative(process.cwd(),path),frames.length,'screens',hashes.length,'files')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const anonymous = args[0]==='--anonymous'
  if (anonymous) args.shift()
  const rows = decode(await readFile(join(run,'paths.tsv'),'utf8'))
  const chosen = args.length ? args.map(id => rows.find(row => row.id===id)) : rows
  assert.ok(chosen.every(Boolean),'use u01 to u32')
  assert.equal(new Set(chosen).size,chosen.length)
  let folder = side => join(run,'pair',side)
  if (!anonymous) {
    const state = JSON.parse(await readFile(join(run,'state.json'),'utf8'))
    assert.equal(state.stage,'closed','use --anonymous with local pairs during review')
    assert.deepEqual([...state.order].sort(),['after','before'])
    folder = side => join(run,state.order[side==='A'?0:1])
  }
  for (const recipe of chosen)
    await retrace(recipe,join(folder(recipe.side),'out',recipe.pair))
}
