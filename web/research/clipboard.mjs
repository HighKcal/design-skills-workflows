// For local test fixtures. Intercept explicit Web API calls before the page loads.
// We never read or write the user's clipboard. Do not issue native copy shortcuts.
import {visit} from './browser.mjs'

function prepareCopy(mode){
  const entries=[]
  const denied=()=>new DOMException('No permission in this test','NotAllowedError')
  const write=async text=>{
    if(mode!=='memory')throw denied()
    entries.push(String(text))
  }
  const api={
    writeText:write,
    async write(items){
      if(mode!=='memory')throw denied()
      for(const item of items){
        if(item.types.includes('text/plain')){
          await write(await (await item.getType('text/plain')).text())
          return
        }
      }
      throw new TypeError('Only text/plain is recorded')
    }
  }
  Object.defineProperty(navigator,'clipboard',{value:mode==='legacy'?undefined:api})
  const original=document.execCommand?.bind(document)
  Object.defineProperty(document,'execCommand',{value:(name,...args)=>{
    const command=String(name).toLowerCase()
    if(command==='cut'||command==='paste')return false
    if(command!=='copy')return original?.(name,...args)??false
    if(mode==='denied')return false
    const focus=document.activeElement
    const text=typeof focus?.selectionStart==='number'
      ?focus.value.slice(focus.selectionStart,focus.selectionEnd)
      :String(getSelection())
    const data=new DataTransfer()
    const event=new Event('copy',{bubbles:true,cancelable:true})
    Object.defineProperty(event,'clipboardData',{value:data})
    const normal=focus.dispatchEvent(event)
    const result=normal?text:data.getData('text/plain')
    if(!result)return false
    entries.push(result)
    return true
  }})
  Object.defineProperty(window,'labCopiedLines',{get:()=>entries.slice()})
}

export async function memoryClipboard(page,mode='memory'){
  if(!['memory','legacy','denied','fallback'].includes(mode))throw Error('Invalid copy mode')
  await page.addInitScript(prepareCopy,mode)
}

export async function visitCopy(browser,dir,viewport,use,options={},mode='memory'){
  return visit(browser,dir,viewport,async(page,issues)=>{
    if(!await page.evaluate(()=>Array.isArray(window.labCopiedLines)))throw Error('Missing test clipboard')
    const lines=()=>page.evaluate(()=>window.labCopiedLines)
    return use(page,issues,lines)
  },options,page=>memoryClipboard(page,mode))
}
