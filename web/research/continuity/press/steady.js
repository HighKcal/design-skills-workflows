// This site's fixed footer can still cover the browser's chosen scroll position.
(() => {
  const dock = document.querySelector('.export')
  let frame, follow, pressed

  function stopFollowing() {
    cancelAnimationFrame(frame)
    follow = null
  }

  function reveal() {
    stopFollowing()
    if (pressed != null) return
    frame = requestAnimationFrame(() => {
      const el = document.activeElement
      if (!el.matches('#options input, #download')) return
      const { top, bottom } = el.getBoundingClientRect()
      const edge = !dock.contains(el) && getComputedStyle(dock).position === 'fixed'
        ? dock.getBoundingClientRect().top : document.documentElement.clientHeight
      const dy = top < 10 ? Math.floor(top - 10) : Math.max(0, Math.ceil(bottom + 10 - edge))
      if (dy) scrollBy(0, dy)
      follow = el
    })
  }

  document.addEventListener('keydown', ({ target, key }) => {
    const picking = target.matches('#options input') && (key.startsWith('Arrow') || key === ' ')
    if (key === 'Tab' || picking || (target.id === 'download' && key === 'Enter')) reveal()
    else if (['Home', 'End', 'PageUp', 'PageDown', ' ', 'ArrowUp', 'ArrowDown'].includes(key)) stopFollowing()
  })
  addEventListener('resize', () => {
    if (follow && follow === document.activeElement) reveal()
  })
  addEventListener('wheel', stopFollowing, { passive: true })

  // Only defer the named page layouts. Never capture the pointer or send a click.
  const layouts = Array.from(document.querySelector('style[data-layout]')?.sheet.cssRules || [], rule => ({
    list: rule.media, original: rule.media.mediaText, query: matchMedia(rule.media.mediaText)
  }))

  addEventListener('pointerdown', e => {
    stopFollowing()
    if (!e.isPrimary || e.button !== 0 || !e.target.closest('#options input, #download')) return
    pressed = e.pointerId
    for (const { list, query } of layouts) list.mediaText = query.matches ? 'all' : 'not all'
  }, true)

  function release(e) {
    if (pressed == null || (e.pointerId != null && e.pointerId !== pressed)) return
    pressed = null
    requestAnimationFrame(() => {
      if (pressed == null) for (const { list, original } of layouts) list.mediaText = original
    })
  }
  // Native link drags can take over without delivering pointerup to the page.
  addEventListener('dragstart', release, true)
  addEventListener('dragend', release, true)
  addEventListener('pointercancel', release, true)
  addEventListener('pointerup', release, true)
  function leave(e) {
    stopFollowing()
    release(e)
  }
  addEventListener('blur', leave)
  addEventListener('pagehide', leave)
})()
