// These standalone submissions have no router, state owner, or storage requirement.
// A second policy retaining the last job is a separate experiment.
import assert from 'node:assert/strict'
import {sites} from './workspace.mjs'

export const arms=['original','show','entry','eager']
export const groups={
  bx1:['patterns','sizes'],bx2:['pattern','rod'],ax1:['pattern','rod'],ax2:['design','rail']
}
export const guides={
  by1:['guides','#measurements'],by2:['guides','#dimensions'],
  ay1:['toggle','#guides'],ay2:['show','.overlay']
}

// A lab-only entry value. Ignore incomplete, foreign or outdated selections as a unit.
function remember(site,names,toggle,eager,repaint) {
  const controls=names.map(name=>Array.from(document.getElementsByName(name)))
  const guide=toggle ? document.getElementById(toggle) : null
  function restore() {
    const job=history.state?.workshop
    if (job?.site===site && Array.isArray(job.values) && job.values.length===2 &&
        (guide ? typeof job.guides==='boolean' : job.guides===null)) {
      const selected=controls.map((list,i)=>list.find(el=>el.value===job.values[i]))
      if (selected.every(Boolean)) {
        for (const el of selected) el.checked=true
        if (guide) guide.checked=job.guides
      }
    }
    repaint()
  }
  document.addEventListener('change',event=>{
    if (event.target!==guide && !controls.some(list=>list.includes(event.target))) return
    const values=controls.map(list=>list.find(el=>el.checked).value)
    const workshop={site,values,guides:guide?.checked ?? null}
    history.replaceState({...history.state,workshop},'')
  })
  if (eager) restore()
  window.addEventListener('pageshow',restore)
}

function replaceOne(text,pattern,value) {
  const matches=text.match(pattern)
  assert.ok(matches && matches.length===1,'Check the original lifecycle before making a copy')
  return text.replace(pattern,value)
}

export function sync(arm,delay=false) {
  assert.ok(arms.includes(arm))
  return (data,site)=>{
    assert.ok(sites.includes(site))
    data['away.html']='<!doctype html><html lang="en"><title>Away</title><p>Second document</p></html>'
    if (delay) {
      data['index.html']=replaceOne(data['index.html'],/<\/body>/g,
        '<script async src="barrier.js"></script></body>')
    }
    if (arm==='original') return
    let js=data['main.js']
    const render=['ax2','ay1'].includes(site) ? 'update();' : 'render();'
    const repaint=render+(site==='by1'?' showGuides();':site==='ay2'?' toggleRulers();':'')
    if (site==='ay2') {
      js=replaceOne(js,/\/\/ On history navigation,[\s\S]*$/g,repaint+'\n')
    } else if (['ax1','bx2','ax2'].includes(site)) {
      js=replaceOne(js,/window\.addEventListener\(["']pageshow["'], event => \{\s*if \(event\.persisted\) (?:render|update)\(\);\s*\}\);/g,'')
    }
    assert.ok(!js.includes('pageshow') && !js.includes('history.'))
    if (arm==='show') js+='\nwindow.addEventListener("pageshow",()=>{'+repaint+'})\n'
    else {
      const args=[site,groups[site]??['sleeve','edge'],guides[site]?.[0]??null,arm==='eager']
      js+='\n;('+remember.toString()+')(...'+JSON.stringify(args)+',()=>{'+repaint+'})\n'
    }
    data['main.js']=js
  }
}
