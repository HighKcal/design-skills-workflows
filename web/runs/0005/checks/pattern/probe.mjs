// ./with-env node runs/0005/checks/pattern/probe.mjs    (web/)
// Synthetic pictures only. Keep browser profiles and all intermediate images local.
import {mkdir, mkdtemp, readFile, writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import { withBrowser, screens, outputFolder } from '../../../../research/browser.mjs'
const base = await mkdtemp((await outputFolder('work/0005')) + '/pattern-')
console.log('Samples',base.slice(process.cwd().length+1))
const out=base+'/out/'
await mkdir(out)
const facts = JSON.parse(await readFile('runs/0005/frozen/bench/x/facts.json','utf8'))
const key = facts.자리_기호
const lookup = parts => Object.keys(key).find(k => String(key[k]) === String(parts))
const fixture = (await readFile('runs/0005/frozen/brief/x/request.txt','utf8')).split('\n')
  .filter(s => s.includes(' · ')).map(s => s.split(' · '))
  .flatMap(([name,s]) => [4,6,8].map(n => {
    const seq = s.split(' / ').map(text => lookup(text.replace('cm','').split(' '))).join('')
    const row = facts.결과.find(([p,r]) => p===name && r===10*n+10)
    assert.equal(seq.repeat(2).slice(0,n),row[2])
    return [name + row[1], row[2], seq.repeat(2).slice(0,n)]
  }))
assert.equal(fixture.length,12)
const cases = [...fixture, ...Object.entries({
  color:'GHCDAB', height:'EFCDAB', oneHead:'ACCDAB', heads:'ACBDAB',
  reorder:'ABCDBA', reverse:'BADCBA', mirror:'CDABCD', flat:'AFGDAF'
}).map(([id,seq]) => [id,'ABCDAB',seq]), ['stale','DCBADC','ABCDAB'], ['warm','ABCDAB','ABCDAB']]

// Three right-facing drawings. A broad tail can outweigh the head. An eye may
// be the only directional cue inside a symmetric colored patch.
const art = {
  oval: '<path d="M-20 0 -38 -16 -34 0 -38 16Z"/><ellipse cx="6" rx="32" ry="20"/><circle cx="24" cy="-4" r="4" fill="#222"/>',
  sail: '<path d="M-38 -29 -10 -8 Q12 -23 38 0 Q12 23 -10 8 L-38 29 -32 0Z"/><path d="M17 -9Q7 0 17 9" stroke="#fff" stroke-width="3" fill="none"/><circle cx="24" cy="-3" r="2.8" fill="#111"/>',
  stitch: '<path d="M-20 0 -38 -17 -34 0 -38 17Z" fill="#666"/><ellipse rx="26" ry="16"/><circle cx="15" cy="-3" r="3.2" fill="#222"/><path d="M-15 3l6 -6 6 6 6 -6" fill="none" stroke="#fff" stroke-width="2"/>'
}
function draw(style,seq,id) {
  return '<style>body{margin:0;background:'+(id==='warm'?'#fff6ef':'white')+'}'+
    'svg{display:block;width:100%;transform:scaleX('+(id==='mirror'?-1:1)+')}</style>'+
    '<svg viewBox="0 0 800 240"><path d="M8 16H792" stroke="#555" stroke-width="6"/>'+
    [...seq].map((s,i) => {
      const [c,d,h] = key[s], x = (i+.5)*800/seq.length, y = h===10 ? 92 : 195
      const colors = style==='stitch' ? ['#96c3c1','#f5b294'] : ['#007c79','#df512b']
      return '<path d="M'+x+' 16V'+y+'" stroke="#777" stroke-width="2"/>'+
        '<g transform="translate('+x+' '+y+') scale('+(d==='왼쪽'?-1:1)+' 1)" fill="'+
        colors[+(c==='주홍')]+'">'+art[style]+'</g>'
    }).join('')+'</svg>'
}

// Take only a PNG. This deliberately simple sensor assumes a neutral background
// and one separated band of color per fish. No DOM, palette samples or labels.
async function readPng(png) {
  const img = await createImageBitmap(await (await fetch('data:image/png;base64,'+png)).blob())
  const {width:w,height:h} = img, ctx = new OffscreenCanvas(w,h).getContext('2d')
  ctx.drawImage(img,0,0)
  const pixels = ctx.getImageData(0,0,w,h).data, fish=[]
  let current
  for(let x=0;x<w;x++){
    let signed=0, top=h, bottom=0
    for(let y=0;y<h;y++){
      const i=4*(x+y*w), tint = pixels[i]-pixels[i+1]
      if(!tint) continue
      signed += tint
      top=Math.min(top,y); bottom=Math.max(bottom,y)
    }
    if(!signed){ current=null; continue }
    if(!current){current={x,top:h,bottom:0,sums:[]};fish.push(current)}
    current.top=Math.min(current.top,top); current.bottom=Math.max(current.bottom,bottom)
    current.sums.push(signed)
  }
  function signature(sums){
    const bins=Array(24).fill(0), total=sums.reduce((a,b)=>a+b,0)
    // Integrate each column over bins, avoiding rounding towards one side.
    sums.forEach((v,x)=>{
      const a=x*24/sums.length,b=(x+1)*24/sums.length
      for(let i=0;i<24;i++) bins[i]+=v/total*Math.max(0,Math.min(i+1,b)-Math.max(i,a))/(b-a)
    })
    const mass=bins.reduce((s,v,i)=>s+v*(i-11.5),0)
    return {bins,mass,total}
  }
  return fish.map(({x,top,bottom,sums},i)=>{
    const {bins,mass,total}=signature(sums), tone=[]
    const from=i?Math.floor((fish[i-1].x+fish[i-1].sums.length+x)/2):0
    const to=i+1<fish.length?Math.floor((x+sums.length+fish[i+1].x)/2):w
    for(let col=from;col<to;col++){
      let ink=0
      for(let y=top;y<=bottom;y++){
        const j=4*(y*w+col)
        ink+=765-pixels[j]-pixels[j+1]-pixels[j+2]
      }
      if(ink) tone.push(ink)
    }
    return {color:total>0?'주홍':'청록', y:(top+bottom)/2, bins, tone:signature(tone).bins, mass}
  })
}
function decode(fish,anchor,mode='bins') {
  if(!fish.length) return '?'
  const ys=fish.map(f=>f.y), lo=Math.min(...ys), hi=Math.max(...ys)
  return fish.map(({color,y,[mode]:bins,mass})=>{
    const dir=anchor ? bins.reduce((s,b,i)=>s+b*(anchor[i]-anchor[23-i]),0) : -mass
    return lookup([color,!dir?'?':dir>0?'왼쪽':'오른쪽',lo===hi?'?':y<(lo+hi)/2?10:20]) || '?'
  }).join('')
}
const blind=[], answers=[], rows=['width\tstyle\tid\texpected\tdrawn\tmass\tchroma\ttone\twrongAnchor\tcolor\thead\theight']
await withBrowser('chromium',async browser=>{
  console.log(process.version,browser.version())
  for(const viewport of [screens[0],screens[3]]){
    const page=await browser.newPage({viewport,deviceScaleFactor:1})
    const reader=await browser.newPage({viewport})
    for(const style of Object.keys(art)){
      const snap=async (seq,id)=>{
        await page.setContent(draw(style,seq,id))
        const png=(await page.screenshot()).toString('base64')
        return {fish:await reader.evaluate(readPng,png),png}
      }
      const {bins,tone}=(await snap('AAAAAA')).fish[0] // separate known left-facing strip
      const wrong=[0,0,0]
      for(const [id,expected,drawn] of cases){
        const {fish,png}=await snap(id==='mirror'?expected:drawn,id)
        const guesses=[decode(fish),decode(fish,bins),decode(fish,tone,'tone')]
        if(id!=='warm' && expected===drawn) guesses.forEach((g,i)=>{ if(g!==drawn) wrong[i]++ })
        const read=guesses[2]
        const diff=[0,1,2].map(k=> read.length!==expected.length || read.includes('?') ? '?' :
          [...read].flatMap((s,i)=>key[s][k]===key[expected[i]][k]?[]:[i+1]).join(',') || '-')
        rows.push([viewport.width,style,id,expected,drawn,...guesses,
          decode(fish,tone.slice().reverse(),'tone'),...diff].join('\t'))
        if(viewport.width===320 && ['물수제비70','heads','reorder'].includes(id)){
          const n=[7,2,3,1,6,8,5,0,4][blind.filter(Boolean).length]+1
          const image='<figure><img src="data:image/png;base64,'+png+'"></figure>'
          blind[n]='<p>'+n+'</p><div>'+image+'</div><details><summary>3×</summary><div>'+image+'</div></details>'
          answers[n]=[n,style,id,drawn].join('\t')
        }
      }
      console.log(viewport.width,style,'12 controls misread (mass, chroma, tone)',wrong)
    }
    await page.close(); await reader.close()
  }
})
await writeFile(out+'result.tsv',rows.join('\n')+'\n')
await writeFile(out+'key.tsv',answers.slice(1).join('\n')+'\n')
await writeFile(out+'read.html','<!doctype html><meta charset=utf-8><title>합성 그림 비교</title><meta name="viewport" content="width=device-width"><style>'+
  'body,figure{margin:0}div{overflow:auto}figure{width:320px;height:96px;overflow:hidden}'+
  'details figure{width:960px;height:288px}details img{width:960px;image-rendering:pixelated}'+
  '</style><p>길에서 본 왼쪽부터 색, 머리 쪽, 높이를 적어 보세요. 불분명하면 ?로 남기세요. 원본을 다 읽은 뒤 3×로 대조하세요.</p>'+blind.join('\n'))
