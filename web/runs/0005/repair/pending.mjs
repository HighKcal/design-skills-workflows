import assert from 'node:assert/strict'
import {sync} from './sync.mjs'

// Keep the most recent job in the document. A timer alone can lose it on departure.
function buffer(sendOnHide) {
  let next=null, timer
  function send() {
    if (!next) return
    clearTimeout(timer)
    history.replaceState({...history.state,workshop:next},'')
    next=null
  }
  if (sendOnHide) window.addEventListener('pagehide',send)
  return {
    read:()=>next??history.state?.workshop,
    keep(job) {
      clearTimeout(timer)
      next=job
      timer=setTimeout(send,400)
    }
  }
}

export function paced(method,paused=false) {
  assert.ok(['eager','timer','flush'].includes(method))
  return (data,site)=>{
    sync('eager',paused)(data,site)
    if (method==='eager') return
    const init='const job=history.state?.workshop'
    const save="history.replaceState({...history.state,workshop},'')"
    const js=data['main.js']
    for (const needle of [init,save,'function remember(']) assert.equal(js.split(needle).length,2)
    const code='const buffered=('+buffer.toString()+')('+(method==='flush')+')'
    data['main.js']=js.replace(init,'const job=buffered.read()').replace(save,'buffered.keep(workshop)')
      .replace('  function restore() {','  '+code+'\n  function restore() {')
    assert.ok(data['main.js'].includes(code))
  }
}
