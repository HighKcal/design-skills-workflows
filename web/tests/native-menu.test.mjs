import assert from 'node:assert/strict'
import test from 'node:test'
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {withBrowser,outputFolder,settle} from '../research/browser.mjs'
import {act,holdPointer,popupNotice,compareInBrowser} from '../research/review-console.mjs'
import {firstUse,prepareVisit} from '../research/first-use.mjs'
import {commands,replayVisit} from '../research/verify-visit.mjs'

const site=await readFile(new URL('../research/identity/native-menu/example.html',import.meta.url),'utf8')
const open='c 349 151', behind='c 62 225', drag='drag 62 225 81 236'
const keys='key ArrowDown | key Enter'
const rows=async folder=>(await readFile(join(folder,'events.jsonl'),'utf8')).trim().split('\n').map(JSON.parse)
const relativeDir=p=>relative(process.cwd(),p)
async function local(sides,use) {
  const root=await mkdtemp(join(await outputFolder('work'),'popup-'))
  try {
    for(const side of sides) {
      await mkdir(join(root,side))
      await writeFile(join(root,side,'index.html'),site)
    }
    return await use(relativeDir(root))
  } finally {await rm(root,{recursive:true})}
}

test('hold a click and drag on an open select, keep keyboard and inline lists usable',async()=>{
  await withBrowser('chromium',async browser=>{
    const page=await browser.newPage({viewport:{width:390,height:844},locale:'ko-KR'})
    await page.setContent(site)
    await settle(page)
    assert.equal(await holdPointer(page,behind),false)
    await assert.rejects(prepareVisit(page,[open,behind]),/좌표 입력/)
    assert.ok(await holdPointer(page,behind))
    assert.ok(await holdPointer(page,drag))
    assert.equal(await holdPointer(page,'key ArrowDown'),false)
    await act(page,'key ArrowDown')
    assert.ok(await holdPointer(page,behind))
    await act(page,'key Enter')
    assert.equal(await holdPointer(page,behind),false)
    assert.equal(await page.locator('select').inputValue(),'양천구')
    assert.equal(await page.locator('output').innerText(),'아직 미리보지 않았습니다.')
    await page.locator('select').evaluate(el=>{el.size=3})
    await settle(page)
    await act(page,'c 62 187')
    assert.equal(await holdPointer(page,'c 200 290'),false)
  })
})

test('two-screen review sends only the prefix before the held action',async()=>{
  await local(['first','second'],async folder=>{
    const out=[]
    async function* steps() {
      yield [open,behind,'key Enter'].join(' | ')
      yield drag
      yield keys
      yield 'c 200 207'
      yield 'next'
      yield 'c 200 207'
      yield 'quit'
    }
    const dir=await compareInBrowser(folder,390,steps(),line=>out.push(line))
    assert.equal(out.filter(x=>x===popupNotice).length,2)
    const events=await rows(dir)
    assert.deepEqual(events.filter(x=>x.withheld).map(x=>x.withheld),['c','drag'])
    assert.deepEqual(events.filter(x=>x.name).map(x=>x.actions),
      [['open'],['c'],[],['key','key'],['c'],['open'],['c']])
  })
})

test('a withheld pointer is never a receive attempt or a replay action',async()=>{
  await local(['site'],async folder=>{
    await writeFile(join(folder,'plan.json'),JSON.stringify({width:390,stages:[{mode:'receive',question:'실행 결과'}]}))
    const answers=[],printed=[]
    async function* steps(){
      yield [open,behind,'key Enter'].join(' | ')
      yield behind
      yield keys
      yield 'c 200 207'
      yield 'answer 결과'
    }
    const dir=await firstUse(folder,steps(),x=>printed.push(x),{
      afterFrame:async({page})=>answers.push(await page.locator('output').innerText())
    })
    const events=await rows(dir)
    assert.deepEqual(answers,[...Array(3).fill('아직 미리보지 않았습니다.'),'양천구 · 미리보기 1회'])
    assert.deepEqual(events.filter(x=>x.attempt).map(x=>x.attempt),[1,3,4])
    assert.equal(printed.filter(x=>x===popupNotice).length,2)
    assert.deepEqual(commands(events),[open,keys,'c 200 207','answer replay'])
    const bad=structuredClone(events)
    bad.find(x=>x.withheld).action='fake'
    assert.throws(()=>commands(bad))
    const replay=await replayVisit(relativeDir(dir))
    try {
      assert.equal(replay.pictures,4)
      assert.deepEqual(replay.changed,[])
    } finally {
      const path=replay.dir.split('/')
      assert.match(replay.dir,/^work\/rehearsal-[\w-]+\/visit-[\w-]+$/)
      await rm(path.slice(0,-1).join('/'),{recursive:true})
    }
  })
})
