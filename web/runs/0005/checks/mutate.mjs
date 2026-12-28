// Exercise the real note grammars with one semantic change at a time. All
// mutations are in memory. Never replace a packet, screenshot or reader record.
import assert from 'node:assert/strict'
import { readFile, realpath } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { cases, kind, same } from './facts.mjs'
import { validateReceipt } from './receipts.mjs'

function changed(text,pattern,replacement) {
  const altered = text.replace(pattern,replacement)
  assert.notEqual(altered,text,String(pattern))
  return altered
}

export function counterexamples(pair,text) {
  const bad = {
    repeat:text+'\n'+text,
    id:kind(pair)==='x'
      ? changed(text,/물수제비|물장구|윤슬|여울/,n=>n==='물수제비'?'물장구':'물수제비')
      : changed(text,/\bF\d\d\b/,n=>n==='F17'?'F27':'F17')
  }
  if (kind(pair)==='x') {
    const reverse = (_,a,b)=>a+(b==='왼쪽'?'오른쪽':'왼쪽')
    const rows = text.split(/\r?\n/)
    const first = rows.findIndex(s=>/^\s*\d+번/.test(s))
    assert.ok(first>=0)
    const one = (pattern,sub)=>rows.with(first,changed(rows[first],pattern,sub)).join('\n')
    Object.assign(bad,{
      side:changed(text,'길에서','방에서'),
      rod:changed(text,/(50|70|90)(\s*cm)/,(_,n,u)=>(n==='50'?70:50)+u),
      count:changed(text,/청록\s*(?:물고기\s*)?\d+\s*마리/,'청록 0마리'),
      string:changed(text,/10\s*cm\s*(?:끈\s*)?\d+\s*개/,'10cm 0개'),
      sameTotals:changed(text,/(머리\s*)(왼쪽|오른쪽)/g,reverse),
      head:one(/(머리\s*)(왼쪽|오른쪽)/,reverse),
      length:one(/10|20/,n=>n==='10'?'20':'10'),
      colour:one(/청록|주홍/,n=>n==='청록'?'주홍':'청록'),
      position:one(/1번/,'2번')
    })
  } else {
    const reverse = (_,a,b)=>a+(b.toLowerCase()==='left'?'right':'left')
    Object.assign(bad,{
      width:changed(text,/200\s*mm/i,'199 mm'),
      height:changed(text,/(finished[^\r\n]*?)140\s*mm/i,(_,prefix)=>prefix+'139 mm'),
      hinge:changed(text,/hinge at the top/i,'hinge at the bottom'),
      first:changed(text,/(leaf 1:?[^\r\n]*?on the )(left|right)/i,reverse),
      second:changed(text,/(leaf 2:?\s+on the )(left|right)/i,reverse),
      seam:changed(text,/(join (?:the|its) )(left|right)/i,reverse),
      mirror:changed(text,/reflected|reflection|mirror/i,'rotated'),
      drop:changed(text,/(?:32|108)\s*mm/i,'20 mm'),
      knots:changed(text,/(?:66|134)\s*mm/i,'15 mm'),
      bands:changed(text,/(?:52|148)\s*mm/i,'25 mm'),
      unit:changed(text,/((?:52|148)\s*)mm/i,'$1cm'),
      halfway:changed(text,/70\s*mm/i,'71 mm')
    })
  }
  return bad
}

export function examine(pair,key,bytes) {
  const test = (raw,target=key)=>validateReceipt(pair,target,{name:'check.txt',bytes:Buffer.from(raw)})
  test(bytes)
  const text = new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  const bad = counterexamples(pair,text)
  for (const [name,raw] of Object.entries(bad))
    assert.throws(()=>test(raw),{code:'ERR_ASSERTION'},pair+' '+key+' '+name)
  const others = cases[kind(pair)].filter(row=>!same(row.key,key))
  for (const other of others) assert.throws(()=>test(bytes,other.key),{code:'ERR_ASSERTION'})
  return {mutations:Object.keys(bad).length,otherJobs:others.length}
}

for (const folder of process.argv.slice(2)) {
  assert.match(folder,/^work\/0005\/matrix-[\w-]+$/)
  assert.equal(await realpath(folder),resolve(folder))
  const {engine,trials} = JSON.parse(await readFile(join(folder,'matrix.json'),'utf8'))
  const total={files:0,mutations:0,otherJobs:0}
  for (const {pair,side,width,states} of trials) {
    assert.ok(['before','after','A','B'].includes(side) && [390,1440].includes(width))
    const base = join(folder,[pair,side,width].join('-'))
    for (const [i,entry] of states.entries()) {
      const file = join(base,String(i+1).padStart(2,'0')+'.txt')
      assert.equal(await realpath(file),resolve(file))
      const n=examine(pair,entry.observed.key,await readFile(file))
      total.files++
      total.mutations+=n.mutations
      total.otherJobs+=n.otherJobs
    }
  }
  assert.ok(total.files)
  console.log(engine,total)
}
