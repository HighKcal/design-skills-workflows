// Build six controlled editorial screens for a reading pilot. Each reader receives one PNG.
import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {basename,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {outputFolder,withBrowser,settle} from '../browser.mjs'

const source=new URL('./photos/moth.jpg',import.meta.url)
const groups=[
  ['full','두 마리가 한 송이에 모였다. 정면에서 본 꽃 너머로 풀잎이 길게 뻗었다.'],
  ['detail','두 마리가 한 송이에 모였다. 정면에서 본 꽃 너머로 풀잎이 길게 뻗었다.'],
  ['words','오른쪽 나방은 양쪽 뒷날개에 분홍 띠를 펼쳤다. 배 끝은 아래쪽을 향한다.']
]
function html(name,caption){
  return `<!doctype html>
<html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>수분 일지</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:28px 20px;color:#28221f;background:#f8f4ee;
font:16px/1.65 "Noto Sans CJK KR",sans-serif;letter-spacing:-.035em;word-break:keep-all}
header{display:flex;justify-content:space-between;align-items:center;
border-block:1px solid;padding:6px 0;font-size:14px;letter-spacing:.12em}
span{font:15px/1.7 ui-monospace,monospace}
h1{font:700 38px/1.3 "Noto Serif CJK KR",serif;letter-spacing:-.065em;margin:28px 0 21px}
figure{margin:0}
div{background:#d5d1c9}
img{display:block;width:100%;height:auto;object-fit:cover}
.detail img{height:147px;object-position:50% 0}
figcaption{margin:16px 0 20px}
small{display:block;font-size:12px;letter-spacing:.02em;color:#665951}
</style>
<body class="${name}">
<header>들꽃 관찰 일지<span>06 / 12</span></header>
<main><h1>한 꽃에 두 나방</h1>
<figure><div><img src="${source.href}" alt="왼쪽 아래에서 날아온 나방과 오른쪽에서 날개를 편 나방이 분홍색 꽃에 모였다."></div>
<figcaption>${caption}</figcaption>
</figure>
<small>사진　Tom Koerner / USFWS</small></main></body></html>`
}

const base=await outputFolder('work/framing-readers')
const dir=await mkdtemp(join(base,'pilot-'))
const render=async(page,name)=>{
  await settle(page)
  const metrics=await page.evaluate(()=>{
    const image=document.querySelector('img')
    const rect=el=>{
      const {x,y,width,height}=el.getBoundingClientRect()
      return [x,y,width,height]
    }
    return {
      file:new URL(image.currentSrc).pathname.split('/').at(-1),
      size:[image.naturalWidth,image.naturalHeight],
      text:document.body.innerText,
      boxes:[...document.querySelectorAll('header,h1,img,figcaption,small')].map(rect),
      overflow:document.documentElement.scrollWidth-innerWidth
    }
  })
  assert.equal(metrics.file,'moth.jpg')
  assert.deepEqual(metrics.size,[1300,958])
  assert.equal(metrics.overflow,0)
  for(const [x,y,w,h] of metrics.boxes)assert.ok(x>=0&&y>=0&&x+w<=390&&y+h<=640)
  const png=await page.screenshot({path:join(dir,name+'.png')})
  return {metrics,png}
}
await withBrowser('chromium',async browser=>{
  const masks=[]
  for(const [name,caption] of groups){
    const file=join(dir,name+'.html')
    await writeFile(file,html(name,caption),{flag:'wx'})
    const page=await browser.newPage({locale:'ko-KR',viewport:{width:390,height:640},
      deviceScaleFactor:1,reducedMotion:'reduce'})
    await page.goto(pathToFileURL(file).href)
    const first=await render(page,name)
    await page.addStyleTag({content:'img{opacity:0!important}'})
    const second=await render(page,name+'-mask')
    assert.deepEqual(first.metrics,second.metrics)
    assert.ok(!first.png.equals(second.png))
    masks.push(second.png)
    await page.close()
  }
  assert.ok(!masks[0].equals(masks[1])&&!masks[0].equals(masks[2]))
})
console.log('work/framing-readers/'+basename(dir))
