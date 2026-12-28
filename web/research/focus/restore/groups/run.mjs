import assert from 'node:assert/strict'
import { isDeepStrictEqual as equal } from 'node:util'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { relative, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { outputFolder, settle, visit, withBrowser } from '../../../browser.mjs'
import { watchDownloads } from '../../../downloads.mjs'
import { visitFile } from '../../../local-file.mjs'
import { serve } from './transport.mjs'
import { documentFor, wrappers, groups, initial, target, layouts, policies } from './fixture.mjs'

export function routes() {
  const rows=[]
  for(const wrapper of wrappers) for(const i of layouts) for(const j of layouts){
    const layout=[i,j]
    for(const policy of policies) for(const order of ['01','10']) {
      if(policy!=='render' && !layout.every(k=>['html','element'].includes(k))) continue
      rows.push({wrapper,layout,policy,order})
    }
  }
  for (const wrapper of wrappers) for(const placement of ['inside','outside']){
    for(const layout of [['html','markup'],['markup','html']])for(const order of ['01','10']){
      rows.push({wrapper,layout,policy:'render',order,placement})
    }
  }
  return rows
}

export function category(pair,prior) {
  if(!Array.isArray(pair) || pair.length!==2)return 'other'
  if(equal(pair,initial))return 'initial'
  if(equal(pair,target))return 'last'
  if(!pair.every((v,i)=>[initial[i],target[i]].includes(v)))return 'other'
  return equal(pair,prior)?'middle':'new'
}

async function track(page,errors,{wrapper,order}) {
  const read=()=>page.evaluate(tag=>{
    const radios=[...document.querySelectorAll('input[type=radio]')]
    const form=document.querySelector('form')
    if(radios.length!==5 || Boolean(form)!==(tag==='form') || radios.some(r=>r.form!==form))
      throw Error('Unexpected inputs or form owner')
    return {
      pair:['cut','paper'].map(name=>document.querySelector('input[name='+name+']:checked')?.value??null),
      summary:document.querySelector('output').innerText,
      trace:window.trace
    }
  },wrapper)
  const opened=await page.evaluate(()=>performance.timeOrigin)
  const fresh=await read()
  assert.deepEqual(fresh.pair,initial)
  assert.equal(fresh.summary,initial.join(' / '))
  let aim=initial, prior
  for(const index of Array.from(order,Number)){
    prior=aim
    aim=aim.with(index,target[index])
    await page.locator('input[name='+groups[index]+'][value='+target[index]+']').check()
    const changed=await read()
    assert.deepEqual(changed.pair,aim)
    assert.equal(changed.summary,aim.join(' / '))
  }
  assert.deepEqual(aim,target)
  const before=await read()
  const url=page.url()
  await Promise.all([page.waitForURL('**/next.html'),page.locator('a[href="next.html"]').click()])
  assert.equal(await page.title(),'Other')
  await page.goBack()
  assert.equal(page.url(),url)
  await settle(page)
  const after=await read()
  const tracker=watchDownloads(page)
  const files=await tracker.during(()=>page.locator('a[download]').click(),{quiet:100})
  tracker.close()
  assert.equal(files.length,1)
  assert.equal(files[0].name,'job.txt')
  const file=files[0].bytes.toString('utf8')
  const final=await read()
  assert.deepEqual(final.pair,after.pair)
  assert.equal(final.summary,after.summary)
  assert.deepEqual(errors,[])
  const status=category(after.pair,prior)
  const match=after.pair.join(' / ')===after.summary && after.summary===file
  const shown=after.trace.filter(e=>e.event==='show').at(-1)
  assert.ok(shown)
  const recreated=opened!==await page.evaluate(()=>performance.timeOrigin)
  return {prior,before,after,file,status,match,recreated,persisted:shown.persisted,navigation:shown.navigation}
}

async function main(engine, ...args) {
  assert.ok(engine && args.length===0,'Pass one browser engine')
  const root=await mkdtemp(join(await outputFolder('work/multiple-return'),'trial-'))
  console.log(relative(process.cwd(),root))
  const rows=[]
  const sources=new Map()
  await withBrowser(engine,async browser=>{
    for(const job of routes()){
      const {wrapper,layout,policy,order,placement}=job
      const key=[wrapper,...layout,policy,placement].filter(Boolean).join('-')
      if(!sources.has(key)){
        const folder=await outputFolder(join(root,key))
        await writeFile(join(folder,'index.html'),documentFor(layout,policy,wrapper,placement),{flag:'wx'})
        await writeFile(join(folder,'next.html'),'<!doctype html><title>Other</title><p>Another page</p>',{flag:'wx'})
        sources.set(key,folder)
      }
      for(const [mode,open] of [['lab',visit],['file',visitFile],['plain',serve(false)],['noStore',serve(true)]]){
        const details=await open(browser,sources.get(key),{width:390,height:844},(page,errors)=>
          track(page,errors,job),{acceptDownloads:true})
        rows.push({engine,version:browser.version(),mode,...job,...details})
        console.log(mode,key,order,details.status,details.match,details.persisted,details.navigation)
      }
    }
  })
  await writeFile(join(root,'results.json'),JSON.stringify(rows,null,2)+'\n',{flag:'wx'})
  const broken=rows.filter(r=>!r.match || (r.policy==='history'&&r.status!=='last') ||
    (r.policy==='reset'&&r.status!=='initial'))
  console.log(rows.length,'routes,',broken.length,'inconsistent values or failed explicit policies')
  if (broken.length) process.exitCode=1
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) await main(...process.argv.slice(2))
