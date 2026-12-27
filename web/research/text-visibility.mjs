// Screen geometry of label fragments in ordinary horizontal layouts. No paint or contrast verdict.
export async function textBounds(locator){
  return locator.evaluate(el=>{
    const stats={fragments:0,inside:0,partial:0}
    const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
    for(let text=walk.nextNode();text;text=walk.nextNode()){
      const source=text.parentElement
      if(!text.textContent.trim() || source.closest('[hidden],[aria-hidden=true]')) continue
      const clip={left:0,top:0,right:innerWidth,bottom:innerHeight}
      // Avoid treating the root element's content box as the viewport. A document made
      // entirely of fixed controls can have a zero-height root and still paint text.
      for(let node=source;node && node!==document.documentElement;node=node.parentElement){
        const css=getComputedStyle(node)
        if(css.display==='none' || css.opacity==='0' || (node===source && css.visibility!=='visible')){
          clip.right=-1
          break
        }
        const r=node.getBoundingClientRect()
        if(css.overflowX!=='visible'){
          clip.left=Math.max(clip.left,r.left)
          clip.right=Math.min(clip.right,r.right)
        }
        if(css.overflowY!=='visible'){
          clip.top=Math.max(clip.top,r.top)
          clip.bottom=Math.min(clip.bottom,r.bottom)
        }
        if(css.position==='fixed') break
      }
      const range=new Range()
      range.selectNodeContents(text)
      for(const r of range.getClientRects()){
        if(!r.width || !r.height) continue
        stats.fragments++
        const w=Math.min(r.right,clip.right)-Math.max(r.left,clip.left)
        const h=Math.min(r.bottom,clip.bottom)-Math.max(r.top,clip.top)
        if(w<=0 || h<=0) continue
        if(w>=r.width-.5 && h>=r.height-.5)stats.inside++
        else stats.partial++
      }
    }
    return stats
  })
}
