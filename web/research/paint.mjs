// Diagnostic for a static, isolated test page only. Pointer hit-testing is not a paint test.
// Never score readability from PNG equality. Inspect the actual screen before using this.
import { settle } from './browser.mjs'

async function sample(page, locator, geometry) {
  const handle=await locator.elementHandle()
  if (!handle) throw Error('Expected one attached target')
  const pixels=async()=>{
    await settle(page)
    return page.screenshot({caret:'hide'})
  }
  try {
    const visible=await handle.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.width>0 && r.height>0 && r.left<innerWidth && r.right>0 && r.top<innerHeight && r.bottom>0
    })
    if (geometry && !visible) return {status:'outside-viewport'}
    const normal=await pixels()
    const previous=await handle.evaluate(el=>el.getAttribute('style'))
    let hidden, applied
    try {
      // Set and restore the attribute through the same API. CSSOM changes can leave
      // an empty style attribute after removeAttribute in Chromium and WebKit.
      await handle.evaluate(el=>el.setAttribute('style',(el.getAttribute('style')??'')+';opacity:0!important'))
      hidden=await pixels()
      applied=await handle.evaluate(el=>el.isConnected && getComputedStyle(el).opacity==='0')
    } finally {
      await handle.evaluate((el,style)=>{
        if (style===null) el.removeAttribute('style')
        else el.setAttribute('style',style)
      },previous)
    }
    const restored=await pixels()
    if (!applied || !normal.equals(restored)) return {status:'inconclusive'}
    return normal.equals(hidden) ? {status:'no-pixel-change'} : {status:'pixels-changed',normal,hidden}
  } finally {
    await handle.dispose()
  }
}

export async function paintContribution(page, locator) {
  return (await sample(page,locator,true)).status
}

// Visible viewport only. Do not use getBoundingClientRect as the crop region:
// references to an SVG symbol may occupy different pixels from the reported box.
export async function paintExtent(page, locator) {
  const {status,normal,hidden}=await sample(page,locator,false)
  if(status!=='pixels-changed')return {status}
  const data=await page.evaluate(async images=>{
    const loaded=await Promise.all(images.map(async source=>{
      const image=new Image()
      image.src='data:image/png;base64,'+source
      await image.decode()
      return image
    }))
    const width=loaded[0].naturalWidth,height=loaded[0].naturalHeight
    if(!loaded.every(img=>img.naturalWidth===width && img.naturalHeight===height))return null
    const canvas=document.createElement('canvas')
    canvas.width=width
    canvas.height=height
    const context=canvas.getContext('2d',{willReadFrequently:true})
    const [a,b]=loaded.map(image=>{
      context.clearRect(0,0,width,height)
      context.drawImage(image,0,0)
      return context.getImageData(0,0,width,height).data
    })
    let left=width,right=-1,top=height,bottom=-1,count=0
    for(let index=0;index<a.length;index+=4){
      if(a[index]===b[index]&&a[index+1]===b[index+1]&&
        a[index+2]===b[index+2]&&a[index+3]===b[index+3])continue
      const p=index/4,x=p%width,y=Math.floor(p/width)
      if(x<left)left=x
      if(x>right)right=x
      if(y<top)top=y
      if(y>bottom)bottom=y
      count++
    }
    if(!count)return null
    const scaleX=width/innerWidth,scaleY=height/innerHeight
    return {left:left/scaleX,top:top/scaleY,width:(right-left+1)/scaleX,height:(bottom-top+1)/scaleY,
      bottom:(bottom+1)/scaleY,count,scaleX,scaleY}
  },[normal.toString('base64'),hidden.toString('base64')])
  return data?{status,...data}:{status:'inconclusive'}
}
