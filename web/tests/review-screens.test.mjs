import assert from 'node:assert/strict'
import test from 'node:test'
import {crc32} from 'node:zlib'
import {withBrowser} from '../research/browser.mjs'
import {plainPng,manifest,checkRegistered} from '../research/review-screens.mjs'

test('both galleries can be equally wrong',async()=>{
  assert.equal(manifest('0001').length,14)
  assert.equal(manifest('0002').length,28)
  assert.equal(manifest('0003').length,28)
  assert.deepEqual(manifest('0003').filter(([path])=>path.includes('05-')).map(([path])=>path),
    ['fair1/05-middle.png','fair2/05-middle.png','theatre1/05-lamp.png','theatre2/05-lamp.png'])
  assert.equal(manifest('0004').length,26)
  assert.deepEqual(manifest('0004').filter(([path])=>/0[67]-/.test(path)).map(([path])=>path),
    ['objects1/06-sheet.png','objects2/06-sheet.png',
      'story1/06-lake.png','story1/07-note.png','story2/06-lake.png','story2/07-note.png'])
  const items=manifest('0005')
  assert.equal(items.length,40)
  for(const name of ['x1','x2','y1','y2']){
    const group=items.filter(([path])=>path.startsWith(name+'/'))
    assert.deepEqual(group.slice(4),[
      [name+'/05-390-flow.png',390,844],[name+'/06-390-handoff.png',390,844],
      [name+'/07-390-end.png',390,844],[name+'/08-1440-flow.png',1440,900],
      [name+'/09-1440-handoff.png',1440,900],[name+'/10-1440-end.png',1440,900]
    ])
  }
  const allNarrow=items.map(row=>row[0].includes('1440-handoff')?[row[0],390,844]:row)
  await assert.rejects(checkRegistered('runs/0005',allNarrow),/registered list/)
  const plans=manifest('0006')
  assert.equal(plans.length,16)
  for(const name of ['x1','x2','y1','y2']){
    assert.deepEqual(plans.filter(([path])=>path.startsWith(name+'/')),[
      [name+'/01-390-start.png',390,844],[name+'/02-1440-start.png',1440,900],
      [name+'/03-390-use.png',390,844],[name+'/04-1440-use.png',1440,900]
    ])
  }
  await assert.rejects(checkRegistered('runs/0006',items),/registered list/)
  const edits=manifest('0007')
  assert.equal(edits.length,32)
  for(const name of ['x1','x2','y1','y2']){
    assert.deepEqual(edits.filter(([path])=>path.startsWith(name+'/')),
      ['first','pick','commit','done'].flatMap((stage,i)=>[
        [name+'/0'+(i*2+1)+'-390-'+stage+'.png',390,844],
        [name+'/0'+(i*2+2)+'-1440-'+stage+'.png',1440,900]
      ]))
  }
  await assert.rejects(checkRegistered('runs/0007',plans),/registered list/)
  for(const id of ['0001','0002','0003','0004','0005','0006','0007']){
    const scenes=manifest(id)
    const short=scenes.slice(0,-1)
    const wrong=structuredClone(scenes)
    wrong[2][1]++
    for(const bad of [short,wrong,scenes.toReversed()]){
      await assert.rejects(checkRegistered('runs/'+id,bad),/registered list/)
      await assert.rejects(checkRegistered('work/replays/'+id+'-abcdefgh',bad),/registered list/)
    }
  }
  assert.equal(await checkRegistered('runs/9999',[]),false)
})

test('a decodable screenshot with version text needs review',async()=>{
  await withBrowser('chromium',async browser=>{
    const page=await browser.newPage({viewport:{width:100,height:100}})
    const shot=await page.screenshot()
    plainPng(shot)
    const content=Buffer.from('tEXtComment\0mock version')
    const chunk=Buffer.alloc(content.length+8)
    chunk.writeUInt32BE(content.length-4)
    content.copy(chunk,4)
    chunk.writeUInt32BE(crc32(content),chunk.length-4)
    const tagged=Buffer.concat([shot.subarray(0,-12),chunk,shot.subarray(-12)])
    assert.equal(await page.evaluate(async src=>{
      const img=new Image()
      img.src=src
      await img.decode()
      return img.naturalWidth
    },'data:image/png;base64,'+tagged.toString('base64')),100)
    assert.throws(()=>plainPng(tagged),/tEXt/)
    assert.throws(()=>plainPng(shot.subarray(0,-1)),/Incomplete chunk/)
    assert.throws(()=>plainPng(Buffer.concat([shot,Buffer.from('x')])),/Incomplete chunk/)
  })
})
