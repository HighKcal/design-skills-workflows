'use strict'
{
  const plate = document.querySelector('#plate')
  const turn = document.querySelector('#turn')
  // One face and one action. Both accessible names reference the stamp.
  plate.onclick = () => turn.click()

  function current() {
    const item = document.activeElement
    return item?.matches('#studio button, #studio input, .actions button') ? item : null
  }
  const bounds = node => node.getBoundingClientRect()
  function reveal(item) {
    const pick = item.closest('.designs label')
    const target = bounds(pick || item)
    // Include the key outline on the swatch, the label beneath it, or
    // the rotated corner of the large paper. Leave the browser's position
    // alone when the whole working area is already on screen.
    let top = target.top - 8
    let bottom = target.bottom + (pick ? 1 : 8)
    if (pick || item === turn || item.matches('.who, #exchange')) {
      const r = bounds(plate)
      const start = Math.min(top, r.top - 2)
      const end = Math.max(bottom, r.bottom + 2)
      if (end - start <= innerHeight) {
        top = start
        bottom = end
      } else if (item === turn && r.bottom <= target.top) {
        // Keep as much of the address above the stamp as the window allows.
        top = Math.max(start, Math.ceil(bottom) - innerHeight)
      }
    }
    if (bottom - top > innerHeight) return
    if (top < 0) scrollBy(0, Math.floor(top))
    else if (bottom > innerHeight) scrollBy(0, Math.ceil(bottom - innerHeight))
  }

  // Re-evaluate after native Tab or radio navigation. A wheel, a reading
  // key or a touch gesture hands the position back to the reader.
  let pending, keep
  function cancel() {
    cancelAnimationFrame(pending)
    keep = null
  }
  function follow() {
    cancel()
    pending = requestAnimationFrame(() => {
      const item = current()
      if (!item) return
      reveal(item)
      if (document.documentElement.classList.contains('keys')) keep = item
    })
  }
  addEventListener('keydown', event => {
    cancel()
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const item = current()
    if (event.key === 'Tab' ||
        (item?.matches('input[name=art]') && event.key.startsWith('Arrow')) ||
        (item?.matches('button') && ['Enter',' '].includes(event.key))) follow()
  })
  for (const type of ['pointerdown','touchmove','wheel']) addEventListener(type, cancel, {passive:true})
  addEventListener('resize', () => {
    if (keep && keep === current()) reveal(keep)
  })
  // Respect the selected recipient after returning from the print slip.
  addEventListener('popstate', follow)
}
