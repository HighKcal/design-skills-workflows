// One pending palette per visit. The canvas and its undo stack update immediately.
function visitColors(valid, report) {
  const here = new Map()
  let pending, timer
  function entry() {
    const item = window.navigation?.currentEntry
    return item?.key && item.id ? 'byeot.v1.' + item.key + '.' + item.id : ''
  }

  // An entry's slot can be reused by a different document. Require its id too.
  function temporary(slot, value) {
    if (!slot || (!value && !here.has(slot))) return
    if (value) here.set(slot, value)
    else here.delete(slot)
    try {
      sessionStorage.removeItem(slot)
      if (value) sessionStorage.setItem(slot, JSON.stringify(value))
    } catch {
      // The warning and local PNG export remain available without storage.
    }
  }

  function flush() {
    removeEventListener('beforeunload', flush)
    clearTimeout(timer)
    timer = null
    if (!pending || pending.slot !== entry()) return
    const { slot, value } = pending
    const url = new URL(location.href)
    url.hash = value.bench ? 'desk' : ''
    try {
      history.replaceState({ byeot: value }, '', url.href)
      if (JSON.stringify(history.state?.byeot) === JSON.stringify(value) && location.hash === url.hash) {
        pending = null
        temporary(slot)
        report(false)
        return
      }
    } catch {
      // Frequent writes can fail. Preserve the current drawing and its undo history.
    }
    temporary(slot, value)
    report(true)
  }

  function write(value) {
    pending = { slot: entry(), value }
    if (value.bench !== (location.hash === '#desk')) flush()
    else {
      // Some local-file navigations can skip pagehide. Do not request a dialog.
      if (location.protocol === 'file:') addEventListener('beforeunload', flush)
      timer ??= setTimeout(flush, 250)
    }
  }

  function read() {
    removeEventListener('beforeunload', flush)
    clearTimeout(timer)
    const slot = entry()
    // Fragment navigation can overtake the timer without hiding the document.
    if (pending) temporary(pending.slot, pending.value)
    pending = timer = null
    report(false)
    if (slot) {
      let copy = here.get(slot)
      try {
        copy ??= JSON.parse(sessionStorage.getItem(slot))
      } catch {
        // Use the confirmed history record.
      }
      if (valid(copy)) {
        here.set(slot, copy)
        pending = { slot, value: copy }
        flush()
        return copy
      }
    }
    return history.state?.byeot
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush()
  })
  addEventListener('pagehide', flush)
  return { read, write }
}
