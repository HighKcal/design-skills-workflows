import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { outputFolder, settle } from './browser.mjs'

// Use an independent expectation and an observation from the visible product.
// Omitting out verifies the scene during a replay without touching past evidence.
export async function scene(page, {name, expected, observe, out}) {
  if (!/^[0-9]{2}-[a-z0-9-]+$/.test(name)) throw Error('Use a neutral numbered scene name')
  assert.ok(expected && typeof expected==='object' && Object.keys(expected).length,'Missing scene expectation')
  const initial=structuredClone(expected)
  const check=async when=>{
    await settle(page)
    assert.deepEqual(await observe(page),initial,name+' '+when+' state')
  }
  await check('before')
  if (out===undefined) return
  const bytes=await page.screenshot({animations:'disabled',caret:'hide'})
  await check('after')
  const folder=await outputFolder(out)
  await writeFile(join(folder,name+'.png'),bytes,{flag:'wx'})
}
