// The chart, palette samples and working strand use the same original glass beads.
(() => {
  const { rows, width, height } = window.beadChart
  const cache = new Map()
  const size = 80
  function bead(color) {
    if (cache.has(color)) return cache.get(color)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const c = canvas.getContext('2d')
    c.scale(size / 100, size / 100)
    c.translate(50, 50)
    const circle = (x, y, r, fill) => {
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fillStyle = fill
      c.fill()
    }
    const radial = (x, y, radius, stops) => {
      const gradient = c.createRadialGradient(x, y, 0, x, y, radius)
      stops.forEach(([n, value]) => gradient.addColorStop(n, value))
      return gradient
    }
    const reflection = (x, y, a, b, angle, fill) => {
      c.beginPath()
      c.ellipse(x, y, a, b, angle, 0, Math.PI * 2)
      c.fillStyle = fill
      c.fill()
    }

    // A rounded rim, one light source at the top left and a shaded inner bore.
    circle(1.7, 2.5, 47.5, radial(1.7, 2.5, 47.5, [[0, '#30261c60'], [.86, '#30261c55'], [1, '#30261c00']]))
    circle(0, 0, 45.3, color)
    circle(0, 0, 45.3, radial(-10, -13, 65, [
      [0, '#ffffff3a'], [.42, '#ffffff16'], [.55, '#ffffff00'], [.84, '#180a1c53'], [1, '#13071d94']
    ]))
    circle(0, 0, 45.4, radial(0, 0, 45.4, [
      [0, '#180c0c20'], [.32, '#00000e33'], [.49, '#ffffff08'], [.73, '#ffffff00'],
      [.87, '#ffffff25'], [.93, '#ffffff0b'], [1, '#15060948']
    ]))
    circle(0, 0, 18, color)
    const inner = c.createLinearGradient(-5, -18, 5, 18)
    inner.addColorStop(0, '#17111a59')
    inner.addColorStop(.47, '#180e1aa0')
    inner.addColorStop(.83, '#170a1d55')
    inner.addColorStop(1, '#ffffff85')
    circle(0, 0, 18, inner)
    circle(1, 2.5, 11.8, '#0c0a1c70')
    reflection(-20, -27, 12, 5, -.61, '#fffff6b0')
    reflection(-31, -14, 4.8, 2.8, -1.04, '#fffef1ad')
    reflection(16, 27, 10, 3.4, -.44, '#ffffff35')
    reflection(8, 17, 4, 1.4, -.4, '#fffce5ac')
    cache.set(color, canvas)
    return canvas
  }

  function draw(canvas, palette) {
    const step = 64
    canvas.width = step * width
    canvas.height = step * height
    const c = canvas.getContext('2d')
    c.imageSmoothingQuality = 'high'
    rows.forEach((row, y) => [...row].forEach((key, x) => {
      c.save()
      const n = (x * 61 + y * 173 + x * y * 89) % 173
      c.translate((x + .5 + .015 * Math.sin(n)) * step, (y + .5 + .015 * Math.cos(n)) * step)
      c.rotate(.14 * Math.cos(n))
      const span = step * (.993 + Math.sin(n * 3) * .013)
      c.drawImage(bead(palette.colors[key][1]), -span / 2, -span / 2, span, span)
      c.restore()
    }))
  }

  function sample(color) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    canvas.setAttribute('aria-hidden', 'true')
    canvas.getContext('2d').drawImage(bead(color), 0, 0)
    return canvas
  }

  window.beadArt = { draw, sample }
})()
