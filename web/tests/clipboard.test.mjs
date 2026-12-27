import assert from 'node:assert/strict'
import {test} from 'node:test'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {withBrowser,outputFolder,screens} from '../research/browser.mjs'
import {visitCopy,memoryClipboard} from '../research/clipboard.mjs'

const fixture=`<!doctype html><meta charset="utf-8">
<input value="앞한 줄뒤">
<button id="usual">Send line</button>
<button id="selection">Copy selection</button>
<button id="custom">Custom line</button>
<output></output>
<script>
const api=navigator.clipboard
const exec=document.execCommand.bind(document)
const out=document.querySelector('output')
function selected(){
  const input=document.querySelector('input')
  input.focus()
  input.setSelectionRange(1,4)
  out.textContent=exec('copy')?'Selected':'Unsent'
}
document.querySelector('#selection').onclick=selected
document.querySelector('#usual').onclick=async()=>{
  try {
    if(!api){selected();return}
    await api.writeText('✓ one line')
    out.textContent='Written'
  }catch(e){
    if(e.name==='NotAllowedError')selected()
    else throw e
  }
}
document.querySelector('#custom').onclick=()=>{
  document.addEventListener('copy',e=>{
    e.preventDefault()
    e.clipboardData.setData('text/plain','Event content')
  },{once:true})
  selected()
}
</script>`

for(const name of ['chromium','firefox','webkit'])test(name+' web copy, fallback and denial use a private buffer',async()=>{
  const dest=await mkdtemp(await outputFolder('work/copy-tests')+'/check-')
  try{
    await writeFile(dest+'/index.html',fixture,{flag:'wx'})
    await withBrowser(name,async browser=>{
      await assert.rejects(memoryClipboard(null,'bad'),/Invalid copy mode/)
      for(const mode of ['memory','legacy','fallback','denied']){
        await visitCopy(browser,dest,screens[1],async(page,issues,lines)=>{
          assert.deepEqual(await lines(),[])
          await page.locator('#usual').click()
          const output=page.locator('output')
          const denied=mode==='denied'
          const ok=mode==='memory'
          assert.equal(await output.innerText(),ok?'Written':denied?'Unsent':'Selected')
          await page.locator('#selection').click()
          await page.locator('#custom').click()
          assert.deepEqual(await lines(),denied?[]:[ok?'✓ one line':'한 줄','한 줄','Event content'])
          if(ok){
            await page.evaluate(()=>navigator.clipboard.write([{
              types:['text/plain'],getType:async()=>new Blob(['Plain text'])
            }]))
            assert.equal((await lines()).at(-1),'Plain text')
          }
          await page.reload()
          assert.deepEqual(await lines(),[])
          assert.deepEqual(issues,[])
        },{},mode)
      }
    })
  }finally{await rm(dest,{recursive:true,force:true})}
})
