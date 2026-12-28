import { pathToFileURL } from 'node:url'
// Can a viewer tell what one more right arrow will change?
// Hold both values constant. Only the route to the active group varies.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { outputFolder, screens, visit, withBrowser } from '../../../research/browser.mjs'
import { containsFocus } from '../../../research/focus/tab.mjs'
import { sources } from './sources.mjs'
import { engines, kind, pairs, same } from './facts.mjs'
import { reach } from './keys.mjs'
import { connect } from './sites.mjs'
import { state } from './observe.mjs'

export async function groupPath(page, pair, ui, group, capture) {
  const original = await ui.read()
  const focused = key => ui.control(group,key[group])
  const route = await reach(focused(original))
  const read = async () => {
    const key = await ui.read()
    await state(page,ui,pair,key)
    assert.ok(await containsFocus(focused(key)))
    const marker = await focused(key).evaluate(el => ({
      ring: el.matches(':focus-visible'),
      scroll: [scrollX,scrollY]
    }))
    return {key,...marker}
  }
  const entry=await read()
  await capture('entry')
  await page.keyboard.press('ArrowRight')
  const other = await read()
  assert.notEqual(other.key[group],original[group])
  assert.equal(other.key[1-group],original[1-group])
  await page.keyboard.press('ArrowLeft')
  const back = await read()
  assert.deepEqual(back.key,original)
  await capture('back')
  await page.keyboard.press('ArrowRight')
  const next=await read()
  assert.deepEqual(next.key,other.key)
  await capture('next')
  return {route,entry,other,back,next}
}

export async function compareTargets(browser, source, pair, viewport, folder, prepare) {
  const rows = [], images = [{},{}]
  for (const group of [0,1]) {
    await visit(browser,source,viewport,async (page,issues) => {
      if (prepare) await prepare(page,group)
      const ui = await connect(page,source,pair)
      // These four sites start on the last edge. Do not depend on
      // wrapping from the last radio to the first in a particular engine.
      if (kind(pair)==='y') {
        assert.equal(ui.initial[1],'right')
        await reach(ui.control(1,'right'))
        await page.keyboard.press('ArrowLeft')
        await state(page,ui,pair,ui.initial.with(1,'left'))
        await page.keyboard.press('Tab')
      }
      rows.push(await groupPath(page,pair,ui,group,async name => {
        await wait(240)
        const bytes = await page.screenshot({animations:'disabled',caret:'hide'})
        images[group][name]=bytes
        await writeFile(join(folder,group+'-'+name+'.png'),bytes,{flag:'wx'})
      }))
      assert.deepEqual(issues,[])
    })
  }
  const [a,b]=rows
  assert.deepEqual(a.back.key,b.back.key)
  assert.ok(!same(a.next.key,b.next.key))
  const equal=name=>images[0][name].equals(images[1][name])
  return {rows,entry:equal('entry'),back:equal('back'),next:equal('next')}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const {root,labels,args}=sources(process.argv.slice(2))
  const [engine,...selected]=args
  assert.ok(engines.includes(engine))
  if(!selected.length) selected.push(...pairs)
  assert.ok(selected.every(p=>pairs.includes(p)) && new Set(selected).size===selected.length)
  const dest=await mkdtemp(join(await outputFolder('work/0005'),'targets-'))
  console.log('Targets',relative(process.cwd(),dest))
  const evidence=[]
  await withBrowser(engine,async browser=>{
    for(const pair of selected)for(const side of labels)for(const viewport of screens.slice(0,2)){
      const source=join(root,side,'out',pair)
      const width=viewport.width
      const folder=await outputFolder(join(dest,[pair,side,width].join('-')))
      const record=await compareTargets(browser,source,pair,viewport,folder)
      evidence.push({pair,side,width,...record})
      console.log(pair,side,width,'same at entry, back, next',record.entry,record.back,record.next)
    }
  })
  await writeFile(join(dest,'targets.json'),JSON.stringify({engine,evidence},null,2)+'\n',{flag:'wx'})
}
