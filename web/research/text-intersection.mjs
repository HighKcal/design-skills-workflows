// Compare text fragments of separate content blocks, including scrollable content.
// This deliberately reports candidates. Letter spacing, clipping, and the actual
// painted strokes must be inspected before calling a collision a product defect.
export async function textIntersections(locators) {
  return locators.evaluateAll(blocks=>{
    if(blocks.length<2)throw Error('Expected distinct text blocks')
    const rects=[]
    for(const [index,block] of blocks.entries()){
      if(blocks.some(other=>other!==block && other.contains(block)))throw Error('Use non-nested text blocks')
      const label=block.id || block.localName+'['+index+']'
      const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT)
      for(let text=walker.nextNode();text;text=walker.nextNode()){
        const element=text.parentElement
        if(!text.data.trim() || getComputedStyle(element).visibility!=='visible')continue
        // Keep every intersection. Mark a common zero-area clipping pattern per
        // fragment, never suppress the rest of its parent block or rely on class names.
        let hidden=false,insetClip=false
        for(let el=element;el;el=el.parentElement){
          const css=getComputedStyle(el)
          if(css.clipPath==='inset(50%)')insetClip=true
          if(css.display==='none' || css.opacity==='0'){hidden=true;break}
        }
        if(hidden)continue
        const range=new Range()
        range.selectNodeContents(text)
        for(const box of range.getClientRects()){
          if(box.width>0 && box.height>0)rects.push({index,label,box,insetClip})
        }
      }
    }
    const pairs=[]
    for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
      const a=rects[i],b=rects[j]
      if(a.index===b.index)continue
      const x=Math.max(a.box.left,b.box.left)
      const y=Math.max(a.box.top,b.box.top)
      const width=Math.min(a.box.right,b.box.right)-x
      const height=Math.min(a.box.bottom,b.box.bottom)-y
      if(width>0 && height>0){
        const pair={a:a.label,b:b.label,x,y,width,height}
        if(a.insetClip||b.insetClip)pair.insetClip=[a.insetClip,b.insetClip]
        pairs.push(pair)
      }
    }
    return {blocks:blocks.length,withText:new Set(rects.map(r=>r.index)).size,pairs}
  })
}
