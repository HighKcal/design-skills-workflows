import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { outputFolder, withBrowser } from '../research/browser.mjs'
import { checkViews } from '../research/check-views.mjs'

test('blind comparison catches mismatched, missing and undecodable scenes', async () => {
  const dir = await mkdtemp(join(await outputFolder('.local/tmp'), 'views-'))
  try {
    const a = join(dir,'A'), b = join(dir,'B')
    await mkdir(a)
    await mkdir(b)
    await withBrowser('chromium', async browser => {
      const page = await browser.newPage({viewport:{width:320,height:640}})
      const shot = await page.screenshot()
      const left = join(a,'01.png'), right = join(b,'01.png')
      await assert.rejects(checkViews(browser,a,b), /Scene names/)
      await writeFile(left,shot)
      await assert.rejects(checkViews(browser,a,b), /Scene names/)
      await writeFile(right,shot.subarray(0,20))
      await assert.rejects(checkViews(browser,a,b), /Cannot decode/)
      await page.setViewportSize({width:390,height:844})
      await page.screenshot({path:right})
      await assert.rejects(checkViews(browser,a,b), /viewport mismatch/)
      await writeFile(right,shot)
      assert.deepEqual(await checkViews(browser,a,b), [['01.png',320,640]])
      await rename(right,join(b,'02.png'))
      await assert.rejects(checkViews(browser,a,b), /Scene names/)
    })
  } finally { await rm(dir,{recursive:true,force:true}) }
})
