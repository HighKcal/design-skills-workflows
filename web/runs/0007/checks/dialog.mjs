// Rotation diagnostic only. A modal can have its own scrollport, independent of the page.
import assert from 'node:assert/strict'
import { aim, hit } from '../../../research/change/approach.mjs'

export async function withinDialog(control, hand) {
  const start = await aim(control)
  if (!start.dy && !start.problem) return { start }
  const move = await control.evaluate((el) => {
    const box = el.closest('dialog[open]')
    if (
      !box ||
      box.scrollHeight <= box.clientHeight ||
      !['auto', 'scroll'].includes(getComputedStyle(box).overflowY)
    )
      return null
    const b = box.getBoundingClientRect(),
      r = el.getBoundingClientRect()
    const low = Math.max(0, b.top + box.clientTop)
    const high = Math.min(innerHeight, b.top + box.clientTop + box.clientHeight)
    if (high - low < r.height || r.height === 0) return null
    const x = Math.floor((b.left + b.right) / 2),
      y = Math.floor((low + high) / 2)
    if (!box.contains(document.elementFromPoint(x, y))) return null
    const dy = r.top < low ? Math.floor(r.top - low) : Math.ceil(Math.max(0, r.bottom - high))
    return dy ? { x, y, dy, low, high, at: box.scrollTop } : null
  })
  if (!move) return { start }
  await hand.send(`m ${move.x} ${move.y}`)
  await hand.send(`w ${move.dy}`)
  const end = await aim(control)
  assert.ok(!end.problem && !end.dy && (await hit(control, end)), 'verify the dialog scroll by hand')
  return { start, move, end }
}
