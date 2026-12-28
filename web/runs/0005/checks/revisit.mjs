// Operator's replay of one completed anonymous visit. Never send to readers.
// The new browser replays the recorded actions without the original thinking time.
import assert from 'node:assert/strict'
import { readFile, writeFile, realpath } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { withBrowser } from '../../../research/browser.mjs'
import { replayVisit } from '../../../research/verify-visit.mjs'
import { connect } from './sites.mjs'
import { describe } from './restoration.mjs'
import { goals, pairs, same } from './facts.mjs'
import { digest } from './receipts.mjs'
import questions from '../frozen/bench/questions.json' with {type:'json'}

async function difference(paths) {
  const sources = await Promise.all(paths.map(p=>readFile(p,'base64')))
  return withBrowser('chromium',async browser=>{
    const page = await browser.newPage({offline:true})
    try {
      return await page.evaluate(async sources=>{
        const buffers = []
        let w,h
        for (const data of sources) {
          const img = new Image()
          img.src = 'data:image/png;base64,'+data
          await img.decode()
          if (w && (w!==img.width || h!==img.height)) throw Error('Dimensions changed')
          const canvas = document.createElement('canvas')
          canvas.width=w=img.width
          canvas.height=h=img.height
          const ctx=canvas.getContext('2d')
          ctx.drawImage(img,0,0)
          buffers.push(ctx.getImageData(0,0,w,h).data)
        }
        let n=0, maximum=0, left=w, top=h, right=-1, bottom=-1
        for (let p=0;p<w*h;p++) {
          let delta=0
          for (let i=4*p;i<4*p+4;i++) delta=Math.max(delta,Math.abs(buffers[0][i]-buffers[1][i]))
          if (!delta) continue
          const x=p%w, y=Math.floor(p/w)
          n++
          maximum=Math.max(maximum,delta)
          left=Math.min(left,x)
          top=Math.min(top,y)
          right=Math.max(right,x)
          bottom=Math.max(bottom,y)
        }
        return {n,maximum,region:n?[left,top,right,bottom]:null}
      },sources)
    } finally { await page.close() }
  })
}

const [pair,role,folder] = process.argv.slice(2)
assert.ok(pairs.includes(pair) && ['flow','handoff'].includes(role))
assert.match(folder,/^work\/0005\/(?:read|rehearse-[\w-]+)\/u\d\d\/visit-[\w-]+$/)
assert.equal(await realpath(folder),resolve(folder))
const original = await readFile(join(folder,'events.jsonl'))
const events = original.toString().trim().split('\n').map(e=>JSON.parse(e))
const answers = events.filter(e=>e.answer)
const question = questions[pair[0]][role]
assert.equal(question.length,answers.length)
const screens=[], attempts=[]
let ui
const result = await replayVisit(folder,{
  async afterFrame({name,stage,page}) {
    ui ??= await connect(page,folder,pair)
    const {key,matches} = await describe(ui,pair)
    const y = await page.evaluate(()=>Math.round(scrollY))
    screens.push({name,stage,key,matches,y})
  },
  async beforeAttempt({attempt,action}) {
    const {key,matches} = await describe(ui,pair)
    const files = events.filter(e=>e.file && e.after===attempt && e.visible).map(f=>f.sha256)
    attempts.push({attempt,action,key,matches,files})
  }
})
assert.equal(screens.length,result.pictures)
const diffs=[]
for (const name of result.changed) {
  const d = await difference([join(folder,name),join(result.dir,name)])
  assert.ok(d)
  diffs.push({name,...d})
}
const target = goals(pair)
const sequence = role==='flow'
  ? [ui.initial,target.flow,target.trial,target.flow,target.flow,ui.initial]
  : Array(3).fill(target.handoff)
const steps = answers.map(({screen},i)=>{
  const item = screens.find(row=>row.name===screen)
  const exact = same(item.key,sequence[i])
  const consistent = item.matches.some(k=>same(k,item.key))
  return {screen,key:item.key,exact,consistent}
})
const check = {hash:digest(original),pair,role,folder,...result,diffs,screens,attempts,steps}
await writeFile(join(result.dir,'comparison.json'),JSON.stringify(check,null,2)+'\n',{flag:'wx'})
assert.equal(digest(await readFile(join(folder,'events.jsonl'))),check.hash)
console.log(JSON.stringify({folder,dir:result.dir,pictures:result.pictures,files:result.files,
  keys:steps.map(s=>s.key),received:attempts.filter(a=>a.files.length).map(a=>a.key),
  inspect:steps.some(s=>!s.consistent||!s.exact)||attempts.some(a=>a.files.length&&!same(a.key,target[role])),diffs}))
