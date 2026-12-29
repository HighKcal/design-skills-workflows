'use strict'
// Firefox can leave the first recipient above a short window when Shift+Tab
// lands on the tall swap control. Keep the surrounding pair in view, too.
let keyboardItem = null
function reveal(item) {
  const group = item.closest('.recipients,fieldset,.buy') || item
  const target = group.offsetHeight + 24 <= innerHeight ? group : item
  const box = target.getBoundingClientRect()
  if (box.top < 8 || box.bottom > innerHeight - 8) target.scrollIntoView({block:'nearest'})
}
function followKeyboard() {
  if (keyboardItem && keyboardItem === document.activeElement) reveal(keyboardItem)
}
document.addEventListener('focusin', ({target}) => {
  keyboardItem = document.documentElement.classList.contains('keys') && target.closest('#studio') ? target : null
  if (keyboardItem) requestAnimationFrame(followKeyboard)
})
addEventListener('resize', followKeyboard)
// If the reader scrolls away, a resize should not take them back to a button.
for (const event of ['pointerdown','wheel','touchstart']) {
  addEventListener(event, () => { keyboardItem = null }, {passive:true})
}
addEventListener('keydown', event => {
  const scrolling = ['PageUp','PageDown','Home','End'].includes(event.key) ||
    (!event.target.matches?.('input') && ['ArrowUp','ArrowDown'].includes(event.key))
  if (scrolling) keyboardItem = null
})

// Keep both paths close to the current task. The dialog returns to the
// invoking control, including on browsers where a click does not focus it.
let opener
comparison.addEventListener('close', () => {
  if (!opener || document.activeElement !== opener) return
  // A touch may have opened the dialog from the first row of a wrapped
  // footer. Scrolling to the second row puts a new action under the hand.
  const box = opener.getBoundingClientRect()
  if (box.top < 0 || box.bottom > innerHeight) reveal(opener)
})
for (const trigger of [el('turn'), el('verify')]) {
  trigger.onclick = () => {
    opener = trigger
    trigger.focus({preventScroll:true})
    comparison.showModal()
    comparison.scrollTop = 0
  }
}
