// Follow-up diagnosis on disposable copies only. Never overwrite comparison material.
import assert from 'node:assert/strict'
import {mkdir,mkdtemp,readFile,writeFile,realpath} from 'node:fs/promises'
import {join} from 'node:path'
import {outputFolder} from '../../../research/browser.mjs'
import {site} from './driver.mjs'
import {ids} from './conditions.mjs'

export function supplement(code,id,side){
  const insert=(text,extra)=>{
    assert.equal(code.split(text).length,2,'Expected one insertion point')
    return code.replace(text,text+extra)
  }
  if(id.startsWith('fair')){
    const spaces=id==='fair1'&&side==='before'?'':'  '
    return insert('\n'+spaces+'render();',"\n"+spaces+"window.addEventListener('pageshow', render);")
  }
  if(id==='theatre2'&&side==='after'){
    return insert('\n  display(opening);',`
  window.addEventListener('pageshow', () => {
    const radio = document.querySelector('input[name="distance"]:checked');
    const row = rehearsals.find(r => r.lampToScreenCm === Number(radio?.value));
    if (row) display(row);
  });`)
  }
  return code
}

export async function copySites(){
  const root=await mkdtemp(join(await outputFolder('work/0003/diagnostics'),'resync-'))
  for(const id of ids)for(const side of ['before','after']){
    const dest=join(root,side,id)
    await mkdir(dest,{recursive:true})
    for(const filename of ['data.js','main.js','index.html','style.css']){
      const source=join(site(side,id),filename)
      assert.equal(await realpath(source),source)
      const contents=await readFile(source)
      const out=filename==='main.js'?supplement(contents.toString('utf8'),id,side):contents
      await writeFile(join(dest,filename),out,{flag:'wx'})
      assert.deepEqual(await readFile(source),contents)
    }
  }
  return root
}
