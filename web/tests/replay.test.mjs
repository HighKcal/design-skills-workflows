import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFile,realpath,rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { test } from 'node:test'
import { withBrowser,screens,settle } from '../research/browser.mjs'
import { captureRoot } from '../research/outputs.mjs'

const command=promisify(execFile)
const first=new URL('../runs/0001/',import.meta.url)

test('closed runs can only render to fresh folders',async()=>{
  assert.equal(await captureRoot(first,[]),undefined)
  await assert.rejects(command('./with-env',['node','research/capture.mjs',
    'runs/0001/before/out/cinema','runs/0001/before/views/cinema']),/Historical views are locked/)
  await assert.rejects(captureRoot(first,['--capture']),/Historical views are locked/)
  await assert.rejects(captureRoot(first,['--capture','--replay','runs/0001']),/replay command/)
  await assert.rejects(captureRoot(first,['--capture','--replay','work/replays/0002-abcdefgh']),/replay command/)
})

const replayCases={
  '0001':{cinema:/작품/,print:/견적/},
  '0002':{journal1:/그림/,journal2:/그림/,stock1:/담을/,stock2:/담을/},
  '0003':{theatre1:/자란/,theatre2:/자란/,fair1:/선택한/,fair2:/선택한/},
  '0004':{story1:/비친 눈/,story2:/산책할/,objects1:/수업지/,objects2:/메모/},
  '0005':{x1:/물고기/,x2:/준비할/,y1:/옹이/,y2:/맞댈/},
  '0006':{x1:/만날 곳/,x2:/첫 공연/,y1:/첫 작업대/,y2:/서랍 번호/},
  '0007':{x1:/새 무늬/,x2:/쪽지/,y1:/첫 소리/,y2:/트레이/}
}

for(const [id,tasks] of Object.entries(replayCases))test('portable replay '+id+' has one neutral page per pair',async()=>{
  const record=new URL('../runs/'+id+'/state.json',import.meta.url)
  const state=await readFile(record)
  const {stdout}=await command('./with-env',['python3','-m','research.replay',id])
  const launch=stdout.match(new RegExp('^새 렌더링 • (work/replays/'+id+'-[a-z0-9_-]{8})$','m'))
  assert.ok(launch)
  const dir=resolve(launch[1])
  assert.equal(dir,await realpath(dir))
  try {
    await withBrowser('chromium',async browser=>{
      for(const viewport of [screens[0],screens[3]])for(const [task,pattern] of Object.entries(tasks)){
        const page=await browser.newPage({viewport})
        try {
          await page.goto(pathToFileURL(resolve(dir,task+'.html')).href)
          const btn=name=>page.getByRole('button',{name,exact:true})
          const question=await page.getByRole('heading',{level:2}).innerText()
          assert.match(question,pattern)
          assert.match(await page.title(),/새 렌더링/)
          const count=id==='0007'?8:id==='0006'?4:id==='0005'?10:id==='0004'&&task.startsWith('objects')?6:7
          for(let i=1;i<=count;i++){
            await settle(page)
            assert.equal(await page.locator('#page').innerText(),i+' / '+count)
            const shapes=await page.locator('#panels img').evaluateAll(images=>images.map(im=>[im.naturalWidth,im.naturalHeight]))
            assert.equal(shapes.length,2)
            assert.ok(shapes[0][0]>0)
            assert.deepEqual(shapes[0],shapes[1])
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
            if(i<count) await page.keyboard.press('ArrowRight')
          }
          assert.ok(await btn('다음 페이지').isDisabled())
          for(const label of ['A','B']) {
            await btn(label+'만').click()
            await btn(label+' 확대').click()
            await btn('확대').click()
            await page.keyboard.press('Escape')
            assert.equal(await page.getByRole('dialog').isVisible(),false)
          }
          await btn('나란히').click()
          await btn('판단 유보').click()
          assert.equal(await btn('의견 복사').isDisabled(),false)
        } finally { await page.close() }
      }
    })
    assert.deepEqual(await readFile(record),state)
  } finally { await rm(dir,{recursive:true,force:true}) }
})
