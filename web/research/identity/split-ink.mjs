import assert from 'node:assert/strict'
import {inspectPhrase} from './phrase.mjs'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,settle,visit,withBrowser} from '../browser.mjs'

// Does the union of the two changes cover the combined change, at every
// location and in all three masks? A shared pixel is never attributed twice.
async function coverage(images){
  const frames=await Promise.all(images.map(async bytes=>{
    const img=new Image()
    img.src='data:image/png;base64,'+bytes
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=img.width
    canvas.height=img.height
    const context=canvas.getContext('2d')
    context.drawImage(img,0,0)
    return context.getImageData(0,0,img.width,img.height)
  }))
  const {width,height}=frames[0]
  if(!frames.every(f=>f.width===width&&f.height===height))throw Error('Different image sizes')
  const [joint,outer,inner]=[0,3,6].map(n=>frames.slice(n,n+3).map(f=>new Uint32Array(f.data.buffer)))
  const result={parent:0,child:0,shared:0,unmatched:0}
  for(let i=0;i<width*height;i++){
    const a=outer[1][i]!==outer[2][i]
    const b=inner[1][i]!==inner[2][i]
    if(a&&b)result.shared++
    if(a)result.parent++
    if(b)result.child++
    for(let j=0;j<3;j++){
      if(joint[j][i]!==(b?inner:outer)[j][i]){
        result.unmatched++
        break
      }
    }
  }
  return result
}

export async function separate(page,parent,child,cutoff=4.5){
  const simple=await page.evaluate(([a,b])=>{
    const p=document.querySelector(a),c=document.querySelector(b)
    return p&&c&&p.childElementCount===1&&c.parentElement===p&&!c.childElementCount&&
      c.matches('em,span,strong,b,i')&&!!c.textContent.trim()&&
      [...p.childNodes].some(t=>t.nodeType===3&&t.textContent.trim())
  },[parent,child])
  assert.equal(simple,true,'Choose one direct phrase with one text child')
  const together=await inspectPhrase(page,parent,cutoff)
  const sub=await inspectPhrase(page,child,cutoff)
  // The parent mask may propagate to the child, even when CSS color differs.
  // Pin its actual text fill while masking the parent's direct text.
  const color=sub.report.fg
  assert.ok(color,'Expected an opaque child color')
  const rule=await page.addStyleTag({content:child+'{-webkit-text-fill-color:rgb('+color.join(',')+')!important}'})
  let alone
  try{alone=await inspectPhrase(page,parent,cutoff)}
  finally{await rule.evaluate(node=>node.remove());await settle(page)}
  const restored=await page.screenshot({fullPage:true,animations:'disabled',caret:'hide'})
  const issues=[]
  if(![together,sub,alone].every(({first})=>first.before.equals(restored)))issues.push('original changed')
  if(sub.report.phrase.minimum===null)issues.push('incomplete child')
  const rest=alone.report.phrase.issues.filter(name=>name!=='nested content')
  if(rest.length||!alone.report.phrase.levels[0].weakest)issues.push('incomplete parent')
  if(!together.report.phrase.issues.includes('nested content')||
      together.report.phrase.issues.some(item=>!['nested content','interaction with other paint'].includes(item)))
    issues.push('incomplete joint')
  assert.deepEqual(together.first.masks.targets,alone.first.masks.targets)
  const images=[together,alone,sub].flatMap(({first:{masks}})=>[masks.blank,masks.white,masks.black])
  const pixels=await page.evaluate(coverage,images.map(bytes=>bytes.toString('base64')))
  if(pixels.shared||pixels.unmatched||!pixels.parent||!pixels.child)issues.push('masks not disjoint')
  const counts=r=>r.report.phrase.counts.all+r.report.phrase.counts.partial
  if(pixels.parent!==counts(alone)||pixels.child!==counts(sub))issues.push('unexpected channel change')
  const a=alone.report.phrase.levels[0].weakest?.ratio
  const b=sub.report.phrase.minimum
  return {parent,child,issues,pixels,minimum:issues.length?null:Math.min(a,b),
    parentText:alone.report.label,parentEstimate:a,childText:sub.report.label,childEstimate:b}
}

const title=['#theme > span:nth-child(2)','em']
const destination=['.destination > legend','legend > span']
const samples=[
  ['jong','home',title],
  ['midnight','home',title],
  ['jong','book&book=coast',destination],
  ['jong','book&book=coast&edition=audio',destination]
]

async function bookshops(engine){
  const folder=await mkdtemp(join(await outputFolder('work/continuity'),'split-'))
  console.log(engine,relative(process.cwd(),folder))
  const records=[]
  await withBrowser(engine,async browser=>{
    await visit(browser,'research/identity/shelf',{width:390,height:844},async(page,errors)=>{
      for(const [shop,view,selectors] of samples)for(const width of [390,1440]){
        await page.setViewportSize({width,height:width===390?844:900})
        await page.goto(new URL('?shop='+shop+'&view='+view,page.url()).href)
        const result=await separate(page,...selectors)
        const data={engine,shop,view,width,...result}
        console.log(shop,view,width,result.parentText,result.childText,result.minimum,result.issues)
        assert.deepEqual(errors,[])
        records.push(data)
      }
    })
  })
  await writeFile(join(folder,'pairs.json'),JSON.stringify(records,null,2)+'\n',{flag:'wx'})
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await bookshops(process.argv[2]??'chromium')
