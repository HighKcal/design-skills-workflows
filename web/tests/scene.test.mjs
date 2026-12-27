import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp,readdir,rm } from 'node:fs/promises'
import { join } from 'node:path'
import { outputFolder,withBrowser } from '../research/browser.mjs'
import { checkViews } from '../research/check-views.mjs'
import { scene } from '../research/scene.mjs'

test('same size, label and total can conceal the wrong item or a state transition',async()=>{
  const dir=await mkdtemp(join(await outputFolder('.local/tmp'),'states-'))
  try {
    const left=await outputFolder(join(dir,'left')),right=await outputFolder(join(dir,'right'))
    await withBrowser('chromium',async browser=>{
      const page=await browser.newPage({viewport:{width:390,height:844}})
      const screen=ids=>'<main><h1>선택 2건</h1><p>'+ids+'</p></main>'
      const name='01-selection'
      const expected={heading:'선택 2건',ids:'A-16, A-18'}
      const observe=async p=>({
        heading:await p.getByRole('heading').innerText(),ids:await p.locator('p').innerText()
      })
      await page.setContent(screen(expected.ids))
      await scene(page,{name,expected,observe,out:left})
      await assert.rejects(scene(page,{name,expected,observe,out:left}),{code:'EEXIST'})
      await page.setContent(screen('A-16, A-19'))
      await assert.rejects(scene(page,{name,expected,observe,out:right}),/before state/)
      assert.deepEqual(await readdir(right),[])
      // The old shape-only check still accepts this intentionally mismatched pair.
      await page.screenshot({path:join(right,name+'.png')})
      assert.deepEqual(await checkViews(browser,left,right),[[name+'.png',390,844]])
      await page.setContent(screen(expected.ids))
      let observed=0
      const change=async p=>{
        const data=await observe(p)
        if (++observed===1) await p.locator('p').evaluate(el=>el.textContent='A-16, A-19')
        return data
      }
      await assert.rejects(scene(page,{name:'02-transition',expected,observe:change,out:right}),/after state/)
      assert.deepEqual(await readdir(right),[name+'.png'])
      await page.setContent(screen(expected.ids))
      await scene(page,{name:'02-transition',expected,observe})
      await assert.rejects(scene(page,{name:'../leak',expected,observe,out:right}),/neutral/)
    })
  } finally { await rm(dir,{recursive:true,force:true}) }
})
