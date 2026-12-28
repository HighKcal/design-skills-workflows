import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {withBrowser} from '../research/browser.mjs'
import {boards} from '../research/identity/boards.mjs'
import {intervals,works,plain,variants} from '../research/identity/plates.mjs'

test('all three observations can independently wait zero or two frames',()=>{
  assert.deepEqual(intervals,[...'02'].flatMap(a=>[...'02'].flatMap(b=>[...'02'].map(c=>a+b+c))))
})

test('check across visits even when every individual return looks stable',()=>{
  const run=(scale,texture,a,b)=>({id:'pool',scale,texture,screens:{first:a,large:b,back:a,end:a}})
  const rows=[run(2,'full','x','y'),run(2,'full','z','y'),run(2,'plain','a','b'),run(1,'full','a','b')]
  assert.deepEqual(variants(rows),['first','back','end'].map(step=>['pool-2-full-'+step,2]))
})

test('each width uses both directions, with every plate once',()=>{
  assert.equal(new Set(boards.map(([key])=>key)).size,6)
  assert.deepEqual([...new Set(boards.map(([,width])=>width))].sort((a,b)=>a-b),[96,140,210])
  for (const [,width,list] of boards) {
    assert.deepEqual([...list].sort(),Object.keys(works).sort())
    const both=boards.filter(([,w])=>w===width)
    assert.equal(both.length,2)
    assert.deepEqual(both[0][2],[...both[1][2]].reverse())
  }
})

test('fixed, self-contained vectors with resolvable references, legible metadata and texture controls',async()=>{
  await withBrowser('chromium',async browser=>{
    const page=await browser.newPage()
    const dims={binding:[220,50],jong:[430,100]}
    for (const id of [...Object.keys(works),...Object.keys(dims)]) {
      const art=await readFile(new URL('../research/identity/shelf/art/'+id+'.svg',import.meta.url),'utf8')
      const book=works[id]
      if (book) {
        const stripped=plain(id,art)
        assert.ok(stripped.length<art.length)
        assert.throws(()=>plain(id,stripped))
        for (const name of book.slice(3)) {
          assert.ok(!stripped.includes('url(#'+name+')'))
          assert.ok(stripped.includes('id="'+name+'"'))
        }
      }
      for (const code of book?[art,plain(id,art)]:[art]) {
        const {size,title,desc,errors}=await page.evaluate(body=>{
          const doc=new DOMParser().parseFromString(body,'image/svg+xml')
          const svg=doc.documentElement
          const errors=[]
          const ids=new Set()
          const allowed='svg path rect circle ellipse g defs use title desc linearGradient clipPath stop pattern'.split(' ')
          for (const node of doc.querySelectorAll('*')) {
            if (!allowed.includes(node.localName)) errors.push(node.localName)
            if (node.id) {
              if (ids.has(node.id)) errors.push('duplicate '+node.id)
              ids.add(node.id)
            }
            for (const a of node.attributes) {
              if (/^(on|style)/i.test(a.name)) errors.push(a.name)
              if (a.localName==='href' && (!a.value.startsWith('#')||!doc.getElementById(a.value.slice(1)))) errors.push(a.value)
              if (a.value.includes('url(') && (!/^url\(#[\w-]+\)$/.test(a.value)
                || !doc.getElementById(a.value.slice(5,-1)))) errors.push(a.value)
            }
          }
          return {size:['width','height'].map(n=>Number(svg.getAttribute(n))),
            title:doc.querySelector('title')?.textContent,desc:doc.querySelector('desc')?.textContent,errors}
        },code)
        assert.deepEqual(errors,[],id)
        assert.deepEqual(size,dims[id]||[id==='moon'?1200:800,1200])
        if (book) {
          assert.equal(title,book[0])
          assert.ok(desc.includes(book[1]) && desc.includes(book[2]))
        }
      }
    }
  })
})
