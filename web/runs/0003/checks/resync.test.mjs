import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {ids} from './conditions.mjs'
import {site} from './driver.mjs'
import {supplement} from './resync.mjs'

test('a restoration experiment adds only one listener and leaves unaffected versions alone',async()=>{
  for(const id of ids)for(const side of ['before','after']){
    const original=await readFile(join(site(side,id),'main.js'),'utf8')
    const variant=supplement(original,id,side)
    const changed=id.startsWith('fair')||(id==='theatre2'&&side==='after')
    if(changed){
      assert.equal(variant.split("addEventListener('pageshow'").length,2)
      assert.equal(variant.replace(/\n *window\.addEventListener\('pageshow', (?:render|\(\) => \{[^{}]+?\})\);/,''),original)
    }else assert.equal(variant,original)
  }
})

test('unknown or ambiguous insertion point cannot quietly generate another version',()=>{
  for(const input of ['','\nrender();\nrender();'])assert.throws(()=>supplement(input,'fair1','before'),/insertion/)
})
