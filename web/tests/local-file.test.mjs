import assert from 'node:assert/strict'
import test from 'node:test'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {withBrowser,outputFolder,screens} from '../research/browser.mjs'
import {visitFile} from '../research/local-file.mjs'

const html='<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="site.css"><button>복사</button><script src="site.js"></script>'
const js=`
const btn=document.querySelector("button")
const buffered=navigator.clipboard.writeText.bind(navigator.clipboard)
btn.onclick=()=>buffered("한 줄")
`

for(const name of ['chromium','firefox','webkit'])test(name+' opens an offline file with styles, script and private copy',async()=>{
  const path=await mkdtemp(await outputFolder('work/direct-tests')+'/한 장 #')
  try{
    for(const [filename,text] of [
      ['index.html',html],['site.js',js],['site.css','button { font-size: 31px; }']
    ])await writeFile(path+'/'+filename,text,{flag:'wx'})
    await withBrowser(name,async browser=>{
      await visitFile(browser,path,screens[1],async(page,issues,lines)=>{
        assert.match(page.url(),/^file:\/\//)
        const btn=page.getByRole('button',{name:'복사'})
        assert.equal(await btn.evaluate(el=>getComputedStyle(el).fontSize),'31px')
        assert.deepEqual(await lines(),[])
        await btn.click()
        assert.deepEqual(await lines(),['한 줄'])
        assert.deepEqual(issues,[])
      })
      await writeFile(path+'/index.html','<!doctype html><link rel="stylesheet" href="lost.css"><script src="missing.js"></script><img src="gone.webp">')
      await visitFile(browser,path,screens[1],async(_page,issues)=>{
        for(const file of ['missing.js','lost.css','gone.webp'])
          assert.ok(issues.some(item=>item.includes(file)),'Track missing '+file)
      })
      await assert.rejects(visitFile(browser,'/',screens[0],()=>{}),/dedicated/)
    })
  }finally{await rm(path,{recursive:true,force:true})}
})
