// Keep the working label and its keyboard outline together. A wheel or
// reading key hands the page back to the reader, even with focus elsewhere.
(() => {
  let pending, last
  function reveal(item) {
    const sample=item.closest('.paints label')
    const modal=item.closest('dialog')
    const r=(sample||item).getBoundingClientRect()
    let top=r.top-7, bottom=r.bottom+7
    if (sample) {
      top-=4
      const name=document.getElementById('colors').getBoundingClientRect().top-5
      if (bottom-name<=innerHeight) top=Math.min(top,name)
    }
    const low=modal ? modal.getBoundingClientRect().top+1 : 0
    const high=modal ? modal.getBoundingClientRect().bottom-1 : innerHeight
    if (bottom-top > high-low) return
    if (top<low) (modal||window).scrollBy(0,Math.floor(top-low))
    else if (bottom>high) (modal||window).scrollBy(0,Math.ceil(bottom-high))
  }
  function cancel() {
    cancelAnimationFrame(pending)
    last=null
  }
  addEventListener('keydown',e=>{
    cancel()
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const radio=e.key.startsWith('Arrow') && e.target.matches('input[name=paint]')
    const button=['Enter',' '].includes(e.key) && e.target.matches('button,a')
    if (e.key!=='Tab' && !radio && !button) return
    if (button) {
      const rect=e.target.getBoundingClientRect()
      if (rect.bottom<=0 || rect.top>=innerHeight) return
    }
    pending=requestAnimationFrame(()=>{
      const next=document.activeElement
      if (!next?.matches('button,input,a,[tabindex="0"]')) return
      last=next
      reveal(next)
    })
  })
  for(const event of ['wheel','touchmove','pointerdown']) addEventListener(event,cancel,{passive:true})
  addEventListener('resize',()=>{
    if (last && last===document.activeElement) reveal(last)
  })
})()
