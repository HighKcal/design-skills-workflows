// Pass this function to page.evaluate in an isolated test browser, after the page settles.
// Returned indices follow querySelectorAll order. No page mutations or external requests.
export function inspectLabels({selector,expected}){
  const nodes=[...document.querySelectorAll(selector)]
  if(!Number.isSafeInteger(expected)||expected<1||nodes.length!==expected)
    throw Error('Check label selection: expected '+expected+', found '+nodes.length)
  const hints={unmeasured:[],outside:[],clipped:[],overlaps:[]}
  const lines=[]
  const viewport={left:0,top:0,right:innerWidth,bottom:innerHeight}
  const intersect=(a,b)=>({
    left:Math.max(a.left,b.left),right:Math.min(a.right,b.right),
    top:Math.max(a.top,b.top),bottom:Math.min(a.bottom,b.bottom)
  })
  const positive=rect=>rect.right>rect.left && rect.bottom>rect.top
  const reduced=(full,part)=>part.left>full.left+.5 || part.top>full.top+.5 ||
    part.right<full.right-.5 || part.bottom<full.bottom-.5

  function paintClip(css){
    if(css.display==='inline'||css.display==='ruby'||css.display.startsWith('ruby-')||
      (css.display.startsWith('table-')&&!['table-cell','table-caption'].includes(css.display)))return false
    return css.contentVisibility==='auto'||/(^|\s)(paint|content|strict)(\s|$)/.test(css.contain)
  }

  function bounds(element){
    const clip={left:-Infinity,right:Infinity,top:-Infinity,bottom:Infinity}
    if(getComputedStyle(element).visibility!=='visible')return null
    let skipUntil=null
    for(let el=element;el;el=el.parentElement){
      const css=getComputedStyle(el)
      if(css.display==='none'||css.opacity==='0'||css.contentVisibility==='hidden')return null
      if(el===skipUntil)skipUntil=null
      if(!skipUntil && el!==document.documentElement && css.display!=='contents'){
        const paint=paintClip(css)
        if(paint||css.overflowX!=='visible'||css.overflowY!=='visible'){
          const border=el.getBoundingClientRect()
          const box={
            left:border.left+parseFloat(css.borderLeftWidth),
            right:border.right-parseFloat(css.borderRightWidth),
            top:border.top+parseFloat(css.borderTopWidth),
            bottom:border.bottom-parseFloat(css.borderBottomWidth)
          }
          if(paint||css.overflowX!=='visible'){
            clip.left=Math.max(clip.left,box.left)
            clip.right=Math.min(clip.right,box.right)
          }
          if(paint||css.overflowY!=='visible'){
            clip.top=Math.max(clip.top,box.top)
            clip.bottom=Math.min(clip.bottom,box.bottom)
          }
        }
        // An absolutely positioned HTML label may escape an intermediate static wrapper.
        if(el instanceof HTMLElement && css.position==='absolute')
          skipUntil=el.offsetParent||document.documentElement
        if(el instanceof HTMLElement && css.position==='fixed')skipUntil=document.documentElement
      }
    }
    return clip
  }

  nodes.forEach((el,index)=>{
    if(nodes.some(other=>el!==other && el.contains(other)))
      throw Error('Select separate labels, not both parent and child')
    const texts=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
    const range=new Range()
    let count=0,clipped=false,outside=false
    for(let text=texts.nextNode();text;text=texts.nextNode()){
      if(!text.data.trim())continue
      const clip=bounds(text.parentElement)
      if(!clip)continue
      range.selectNodeContents(text)
      for(const box of range.getClientRects()){
        if(!positive(box))continue
        count++
        const portion=intersect(box,clip)
        if(reduced(box,portion))clipped=true
        if(reduced(box,intersect(box,viewport)))outside=true
        if(positive(portion))lines.push({index,portion})
      }
    }
    if(!count)hints.unmeasured.push(index)
    if(clipped)hints.clipped.push(index)
    if(outside)hints.outside.push(index)
  })

  const pairs=new Set()
  for(let a=0;a<lines.length;a++)for(let b=a+1;b<lines.length;b++){
    const left=lines[a],right=lines[b]
    if(left.index===right.index)continue
    const key=left.index+','+right.index
    if(!pairs.has(key)&&positive(intersect(left.portion,right.portion))){
      pairs.add(key)
      hints.overlaps.push([left.index,right.index])
    }
  }
  return {count:nodes.length,...hints}
}
