// Complement the normal return path with new decisions whose material lists match.
// The restored selection, its rendering and the TXT can then disagree invisibly to a totals check.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { screens, visit, withBrowser, outputFolder } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { sources } from './sources.mjs'
import { engines, lookup } from './facts.mjs'
import { connect } from './sites.mjs'
import { choose } from './observe.mjs'
import { revisit } from './restoration.mjs'

const {root,labels,args}=sources(process.argv.slice(2))
assert.equal(args.length,1)
const [engine]=args
assert.ok(engines.includes(engine))
const folder=await mkdtemp(join(await outputFolder('work/0005'),'counts-'))
const records=[]
console.log('Totals',relative(process.cwd(),folder))
await withBrowser(engine,async browser=>{
  for(const pair of ['x1','x2'])for(const side of labels)for(const viewport of screens.slice(0,2)){
    const source=join(root,side,'out',pair)
    const width=viewport.width
    const path=await outputFolder(join(folder,[pair,side,width].join('-')))
    await visit(browser,source,viewport,async (page,issues)=>{
      const ui=await connect(page,source,pair)
      const tracker=watchDownloads(page)
      const target=['물장구',ui.initial[1]]
      const initial=lookup(pair,ui.initial)
      const other=lookup(pair,target)
      assert.deepEqual(initial.counts,other.counts)
      for(const [i,[colour,head,length]] of initial.fish.entries()){
        const row=other.fish[i]
        assert.ok(colour===row[0] && head!==row[1] && length===row[2])
      }
      await choose(page,ui,pair,target)
      const prior=await revisit(page,ui,pair,tracker,path,'prior')
      assert.ok(prior.agreement)
      await page.goto('about:blank')
      await page.goBack()
      const restored=await revisit(page,ui,pair,tracker,path,'restored')
      await ui.option(0,restored.key[0]).click()
      const repeat=await revisit(page,ui,pair,tracker,path,'repeat')
      for(const r of [prior,restored,repeat])assert.deepEqual(r.count,initial.counts)
      records.push({pair,side,width,prior,restored,repeat})
      console.log(pair,side,width,...[restored,repeat].map(r=>[r.key,r.matches[0],r.received.key].map(v=>v?.[0]).join('/')))
      tracker.close()
      assert.deepEqual(issues,[])
    },{acceptDownloads:true})
  }
})
await writeFile(join(folder,'totals.json'),JSON.stringify({engine,records},null,2)+'\n',{flag:'wx'})
