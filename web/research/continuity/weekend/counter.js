'use strict'
// The two views already choose a position. Do not overwrite that choice
// with the previous view's scroll distance after the popstate handler runs.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

// A history entry selects the editor or the slip. A modal belongs to the
// editor and must release focus before the destination heading is focused.
addEventListener('popstate', event => {
  if (event.state?.instance !== instance) return
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close()
})
