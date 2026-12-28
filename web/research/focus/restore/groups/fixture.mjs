// A and B use distinct names and independent defaults. The two selections together
// identify a single job. Native checked states, rendered text and actual file are read separately.
import assert from 'node:assert/strict'

export const wrappers = ['div','form']
export const groups = ['cut','paper']
export const initial = ['circle','ivory']
export const target = ['triangle','mint']
export const options = [['circle','square','triangle'],['mint','ivory']]
export const layouts = ['html','markup','element','rewrite']
export const policies = ['render','history','reset']

function groupHTML(i) {
  return options[i].map(value =>
    '<label><input type="radio" name="'+groups[i]+'" value="'+value+'"'+
      (initial[i]===value?' checked':'')+'>'+value+'</label>').join(' ')
}

export function documentFor(layout,policy='render',wrapper='div',placement='end') {
  assert.ok(Array.isArray(layout) && layout.length===2 && layout.every(s=>layouts.includes(s)))
  assert.ok(policies.includes(policy))
  assert.ok(wrappers.includes(wrapper))
  assert.ok(['inside','outside','end'].includes(placement))
  const data={layout,policy,initial,groups,options,markup:[groupHTML(0),groupHTML(1)]}
  let before='',after=''
  if(placement!=='end'){
    assert.deepEqual(layout.toSorted(),['html','markup'])
    const i=layout.indexOf('markup')
    const script='<script>document.querySelector("#set'+i+'").innerHTML='+
      JSON.stringify(data.markup[i])+'</script>'
    // The same two input groups, different script position in the parsed document.
    if(placement==='inside') before=script
    else after=script
    data.layout=['html','html']
  }
  const body=layout.map((style,i)=>'<fieldset><legend>'+groups[i]+'</legend><div id="set'+i+'">'+
    (style==='html'||style==='rewrite'?data.markup[i]:'')+'</div></fieldset>').join('\n')
  return '<!doctype html><html lang="en"><meta charset="utf-8"><title>Cut and paper</title>\n'+
    '<h1>Cut and paper</h1><'+wrapper+'>'+body+before+'</'+wrapper+'>'+after+
    '<p>Job <output></output></p><a download="job.txt">Save note</a> · <a href="next.html">Next page</a>\n'+
    '<script>('+start.toString()+')('+JSON.stringify(data)+')</script></html>\n'
}

function start({layout,policy,initial,groups,options,markup}) {
  const query=q=>document.querySelector(q)
  const read=()=>groups.map(g=>query('input[name='+g+']:checked')?.value??null)
  const output=query('output')
  const download=query('a[download]')
  const trace=window.trace=[]
  function log(event,meta={}) {
    trace.push({event,values:read(),summary:output.textContent,...meta})
  }
  log('parsed')
  layout.forEach((style,i)=>{
    const area=query('#set'+i)
    if(style==='markup') area.innerHTML=markup[i]
    if(style==='element') {
      for(const value of options[i]){
        const input=document.createElement('input')
        input.type='radio'
        input.name=groups[i]
        input.value=value
        input.defaultChecked=value===initial[i]
        const label=document.createElement('label')
        label.append(input,value)
        area.append(label,' ')
      }
    }
    if(style==='rewrite') area.innerHTML=area.innerHTML
  })
  log('mounted')
  function render() {
    const text=read().join(' / ')
    output.textContent=text
    const old=download.href
    download.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}))
    if (old.startsWith('blob:')) URL.revokeObjectURL(old)
  }
  function valid(pair) {
    return Array.isArray(pair) && pair.length===2 && options.every((a,i)=>a.includes(pair[i]))
  }
  function save(pair) {
    if(!valid(pair))throw Error('unexpected controls')
    history.replaceState({...history.state,paperJob:pair},'')
  }
  if(policy==='history' && !valid(history.state?.paperJob)) save(initial)
  render()
  addEventListener('change',()=>{
    if(policy==='history')save(read())
    render()
    log('change')
  })
  addEventListener('input',()=>log('input'))
  document.addEventListener('DOMContentLoaded',()=>log('ready'))
  addEventListener('load',()=>log('load'))
  addEventListener('pageshow',e=>{
    log('show',{persisted:e.persisted,navigation:performance.getEntriesByType('navigation')[0]?.type})
    if(policy!=='render'){
      const pair=policy==='history' && valid(history.state?.paperJob) ? history.state.paperJob : initial
      groups.forEach((g,i)=>{
        const item=Array.from(document.getElementsByName(g)).find(v=>v.value===pair[i])
        item.checked=true
      })
    }
    render()
    log('rendered')
  })
}
