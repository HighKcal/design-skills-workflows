// For still, local screens only. Lay each element over the same background.
// The result is the intersection of two sets of changed pixels, not text OCR.
import assert from 'node:assert/strict'
import {settle} from '../browser.mjs'

async function inspect({frames,labels,targets}) {
  const images=await Promise.all(frames.map(async raw=>{
    const img=new Image()
    img.src='data:image/png;base64,'+raw
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=img.width
    canvas.height=img.height
    const ctx=canvas.getContext('2d')
    ctx.drawImage(img,0,0)
    return ctx.getImageData(0,0,img.width,img.height)
  }))
  const {width,height}=images[0]
  if(!images.every(img=>img.width===width&&img.height===height))throw Error('Changed viewport')
  const [before,blank,...rest]=images.map(i=>i.data)
  const after=rest.pop()
  const blankAgain=rest.pop()
  const different=(a,b,i)=>Math.max(Math.abs(a[i]-b[i]),
    Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
  const thresholds=[32,96]
  const counts=Object.fromEntries(labels.map(key=>[key,[0,0]]))
  const pairs=targets.map(([a,b])=>({
    labels:[a,b],common:[0,0],bounds:[width,height,-1,-1]
  }))
  const cuts=targets.map(t=>t.map(key=>labels.indexOf(key)))
  const delta=new Uint8Array(labels.length)
  let moved=0
  for(let i=0;i<before.length;i+=4){
    if(different(before,after,i)||different(blank,blankAgain,i))moved++
    let total=0
    for(let j=0;j<rest.length;j++){
      const d=delta[j]=different(rest[j],blank,i)
      if(d>=32){
        total++
        counts[labels[j]][0]++
        if(d>=96)counts[labels[j]][1]++
      }
    }
    if(total<2)continue
    const x=(i/4)%width,y=Math.floor(i/4/width)
    for(const [index,[a,b]] of cuts.entries()){
      const d=Math.min(delta[a],delta[b])
      if(d<32)continue
      const {common,bounds}=pairs[index]
      common[0]++
      if(d>=96)common[1]++
      bounds[0]=Math.min(bounds[0],x)
      bounds[1]=Math.min(bounds[1],y)
      bounds[2]=Math.max(bounds[2],x)
      bounds[3]=Math.max(bounds[3],y)
    }
  }
  for(const row of pairs){
    if(!row.common[0])row.bounds=null
    for(const j of [0,1]){
      if(moved||row.labels.some(k=>!counts[k][j]))row.common[j]=null
    }
  }
  return {width,height,moved,thresholds,counts,pairs}
}

// Each value is one CSS selector. Sets of elements must be disjoint.
// No target may depend on the visibility of another for its layout or paint.
export async function compareLayers(page,layers,targets,save) {
  const labels=Object.keys(layers)
  assert.ok(labels.length>=2&&targets.length)
  assert.ok(!labels.some(k=>['original','blank','blank-again','restored'].includes(k)),'Reserved label')
  for(const [a,b] of targets){
    assert.ok(a!==b&&labels.includes(a)&&labels.includes(b))
  }
  await settle(page)
  function geometry({layers,hidden}){
    const nodes=Object.entries(layers).map(([key,s])=>{
      const group=[...document.querySelectorAll(s)]
      if(!group.length)throw Error('Missing layer')
      // A child or generated label can explicitly opt out of inherited visibility.
      // When we cannot isolate a layer, do not report an empty intersection.
      if(hidden.includes(key))for(const root of group){
        for(const el of [root,...root.querySelectorAll('*')]){
          if(getComputedStyle(el).visibility==='visible')throw Error('Visible element in hidden layer '+s)
          for(const part of ['::before','::after']){
            const style=getComputedStyle(el,part)
            if(!['none','normal',''].includes(style.content)&&style.visibility==='visible')
              throw Error('Visible '+part+' in hidden layer '+s)
          }
        }
      }
      return group
    })
    const all=nodes.flat()
    if(all.some((a,i)=>all.some((b,j)=>i!==j&&a.contains(b))))throw Error('Overlapping selectors')
    return [innerWidth,innerHeight,scrollX,scrollY,...all.map(e=>{
      const {x,y,width,height}=e.getBoundingClientRect()
      return [x,y,width,height]
    })]
  }
  const measure=(hidden=[])=>page.evaluate(geometry,{layers,hidden})
  const initial=await measure()
  const frames=[]
  async function take(label,hidden=[]){
    const css=hidden.map(k=>{
      const root=':is('+layers[k]+')'
      const selectors=[root,root+' *'].flatMap(s=>[s,s+'::before',s+'::after'])
      return selectors.join(',')+'{visibility:hidden!important}'
    }).join('\n')
    const style=css?await page.addStyleTag({content:css}):null
    try{
      await settle(page)
      assert.deepEqual(await measure(hidden),initial,'Layout changed')
      const shot=await page.screenshot({caret:'hide'})
      frames.push(shot.toString('base64'))
      if(save)await save(label,shot)
    }finally{
      if(style)await style.evaluate(tag=>tag.remove())
    }
  }
  await take('original')
  await take('blank',labels)
  for(const key of labels)await take(key,labels.filter(k=>k!==key))
  await take('blank-again',labels)
  await take('restored')
  return page.evaluate(inspect,{frames,labels,targets})
}
