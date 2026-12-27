'use strict'

// For a proportional viewer starting at Fit. Rectangles are [left, top, right,
// bottom]. The anchor is a point in the original file, before pan limits.
function planDetail(source, frame, keep, zoom, anchor) {
  const numbers = (a, n) => Array.isArray(a) && a.length === n && [...a].every(Number.isFinite)
  if (!numbers(source, 2) || !numbers(frame, 2) || [...source, ...frame].some(v => v <= 0))
    throw TypeError('Use positive dimensions for source and frame')
  if (!numbers(keep, 4) || keep.some((v, i) => v < 0 || v > source[i % 2]) ||
    keep[0] >= keep[2] || keep[1] >= keep[3])
    throw TypeError('Mark a nonempty rectangle in the original file')
  const center = source.map((_, i) => keep[i] + (keep[i + 2] - keep[i]) / 2)
  anchor ??= center
  if (!numbers(anchor, 2) || anchor.some((v, i) => v < 0 || v > source[i]))
    throw TypeError('Use a point in the original file')
  if (!Number.isFinite(zoom) || zoom < 1) throw TypeError('Zoom must be at least 1')
  const fit = Math.min(...frame.map((v, i) => v / source[i]))
  const scale = zoom * fit
  const maxZoom = Math.min(...frame.map((v, i) => v / (keep[i + 2] - keep[i]))) / fit
  const imageSize = source.map(v => v * scale)
  if (![fit, scale, maxZoom, ...imageSize].every(n => Number.isFinite(n) && n > 0))
    throw RangeError('Unrepresentable scale')
  const axes = source.map((size, i) => {
    const span = Math.min(size, frame[i] / scale)
    const start = Math.min(size - span, Math.max(0, anchor[i] - span / 2))
    const end = start + span
    const epsilon = 16 * Number.EPSILON * size
    const inside = start <= keep[i] + epsilon && end + epsilon >= keep[i + 2]
    return { start, end, inside, offset: start * scale }
  })
  const [x, y] = axes
  return {
    zoom, maxZoom, center, imageSize, offset: [x.offset, y.offset],
    visible: [x.start, y.start, x.end, y.end], inside: x.inside && y.inside,
    possible: zoom <= maxZoom * (1 + 16 * Number.EPSILON)
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { planDetail }
