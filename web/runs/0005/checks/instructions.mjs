// Additional evidence only. Some pages offer a second route to the same TXT.
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { sources } from './sources.mjs'
import { outputFolder, visit, withBrowser, screens, settle } from '../../../research/browser.mjs'
import { watchDownloads } from '../../../research/downloads.mjs'
import { containsFocus } from '../../../research/focus/tab.mjs'
import { engines, goals, lookup } from './facts.mjs'
import { connect } from './sites.mjs'
import { photo, state, choose } from './observe.mjs'
import { reach } from './keys.mjs'
import { receive, validateReceipt } from './receipts.mjs'

const {root,labels,args:parameters} = sources(process.argv.slice(2))
const [engine,...chosen] = parameters
assert.ok(engines.includes(engine))
if (!chosen.length) chosen.push('x1','x2')
assert.ok(chosen.every(p=>['x1','x2'].includes(p)) && new Set(chosen).size===chosen.length)
const scratch = await mkdtemp(join(await outputFolder('work/0005'),'instructions-'))
console.log('Instructions',relative(process.cwd(),scratch))
const records = []

// A text node may exist below the fold of a dialog. Record how we reached the last row.
async function visible(row) {
  return row.evaluate(el=>{
    const {left,top,width,height} = el.getBoundingClientRect()
    return [.15,.5,.85].every(f=>[.25,.75].every(g=>{
      const node = document.elementFromPoint(left+width*f,top+height*g)
      return node && el.contains(node)
    }))
  })
}

async function exercise(browser,pair,side,viewport) {
  const {width} = viewport
  const tag = [pair,side,width].join('-')
  const folder = await outputFolder(join(scratch,tag))
  const source = join(root,side,'out',pair)
  let files
  await visit(browser,source,viewport,async (page,issues)=>{
    const capture = name=>photo(page,folder,name,false)
    const entry = page.locator('button[aria-haspopup=dialog]')
    const dialog = page.getByRole('dialog')
    const ui = await connect(page,source,pair)
    const compare = async (key,action)=>validateReceipt(pair,key,await receive(files,action))
    try {
      for (const role of ['trial','handoff']) {
        const key = goals(pair)[role]
        const fact = lookup(pair,key)
        await choose(page,ui,pair,key)
        const log = {pair,side,width,role,key,opened:[],received:[]}
        for (const [index,button] of (await entry.all()).entries()) {
          const name = role+'-'+index
          await reach(button)
          await page.keyboard.press('Enter')
          await dialog.waitFor({state:'visible',timeout:2000})
          await settle(page)
          await capture(name+'-open')
          const ordered = await dialog.locator('tbody tr, #assembly li').allInnerTexts()
          const detail = {title:await dialog.locator('h2').innerText(),slots:ordered.length}
          if (ordered.length) {
            const description = (await dialog.innerText()).replace(/\s+/gu,'')
            assert.ok(description.includes(key[0]) && description.includes(key[1]+'cm'))
            const rows = ordered.map(text=>text.replace(/\s|번|머리|끈|←|→/gu,''))
            const expected = fact.fish.map(([c,d,l],i)=>(i+1)+c+d+l+'cm')
            assert.deepEqual(rows,expected)
            detail.slots=rows
            const last = dialog.locator('tbody tr, #assembly li').last()
            detail.end = (await visible(last)) ? 'start' : null
            for (const key of ['End','PageDown','Tab','End']) {
              if (detail.end) break
              await page.keyboard.press(key)
              await wait(400)
              await settle(page)
              if (await visible(last)) detail.end=key
            }
            if (detail.end!=='start') await capture(name+'-last')
          }
          const save = dialog.locator('a.save,button.save,button.download')
          if (await save.count()) {
            await reach(save)
            await capture(name+'-save')
            log.received.push(await compare(key,()=>page.keyboard.press('Enter')))
          }
          await page.keyboard.press('Escape')
          await settle(page)
          detail.closed = !await dialog.count()
          if (!detail.closed) await dialog.getByRole('button',{name:/닫기/}).click()
          detail.restored = await containsFocus(button)
          await state(page,ui,pair,key)
          await capture(name+'-back')
          log.opened.push(detail)
        }
        assert.equal(log.opened.filter(d=>d.slots.length).length,1)
        await reach(ui.save)
        const standard = await compare(key,()=>page.keyboard.press('Enter'))
        for (const r of log.received) assert.deepEqual(r,standard)
        log.standard = standard
        await state(page,ui,pair,key)
        records.push(log)
      }
      assert.deepEqual(issues,[])
    } catch (error) {
      await capture('check').catch(()=>{})
      throw error
    } finally { files.close() }
  },{acceptDownloads:true},page=>{ files=watchDownloads(page) })
  console.log(tag,records.at(-1).opened.length,'dialogs per visit')
}

await withBrowser(engine,async browser=>{
  for (const pair of chosen) for (const side of labels) for (const viewport of screens)
    await exercise(browser,pair,side,viewport)
})
const details = records.flatMap(r=>r.opened)
console.log(records.length,'choices',details.length,'openings',
  details.filter(d=>!d.closed).length,'still open',details.filter(d=>!d.restored).length,
  'focus changes',details.filter(d=>d.end===null).length,
  'last rows to inspect',records.reduce((n,r)=>n+r.received.length+1,0),'receipts')
await writeFile(join(scratch,'observed.json'),JSON.stringify(records,null,2)+'\n',{flag:'wx'})
