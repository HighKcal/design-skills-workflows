// Coordinates stay on the same 400 × 460 pattern at every window size.
const pattern = (() => {
  const palette = [
    ['홍시', '#ef502a'], ['귤', '#fc8a19'], ['꿀', '#ecad2c'], ['옥수수', '#ffeaa2'],
    ['복숭아', '#ffbc9e'], ['모래', '#ffefd3'], ['이슬', '#c9e2db'], ['옥빛', '#68c4ab'],
    ['비취', '#00a598'], ['바다', '#137e9b'], ['군청', '#18467b'], ['남빛', '#133354']
  ]
  const panels = []
  function piece(name, color, x, y, path) {
    panels.push({name, color, x, y, path})
  }
  const at = (a, r, y) => {
    const t = a * Math.PI / 180
    return [(200 + r * Math.cos(t)).toFixed(3), (y + r * Math.sin(t)).toFixed(3)].join(' ')
  }
  const inner = a => at(a, 87, 226)
  const outer = a => at(a, 200, 200)
  const sky = [180, 211, 251, 289, 329, 360]
  const ray = i => {
    const a = sky[i], b = sky[i+1]
    return 'M' + outer(a) + ' A200 200 0 0 1 ' + outer(b) + (b === 360 ? 'V226' : '') +
      ' L' + inner(b) + ' A87 87 0 0 0 ' + inner(a) + (a === 180 ? 'H0' : '') + 'Z'
  }
  piece('해', 0, 200, 187, 'M113 226A87 87 0 0 1 287 226Z')
  piece('왼쪽 하늘', 2, 58, 182, ray(0))
  piece('왼쪽 햇살', 3, 101, 94, ray(1))
  piece('하늘빛', 5, 200, 70, ray(2))
  piece('오른쪽 햇살', 3, 299, 94, ray(3))
  piece('오른쪽 하늘', 1, 342, 182, ray(4))
  const sea = [
    [226, 132, 226, 262, 226, 226],
    [269, 145, 295, 247, 225, 257],
    [292, 154, 354, 234, 250, 308],
    [351, 116, 298, 246, 370, 331],
    [374, 157, 345, 260, 422, 366],
    [427, 146, 467, 251, 383, 423],
    [460, 130, 460, 280, 460, 460]
  ]
  const wave = i => {
    const [a,b,c,d,e,f] = sea[i], [g,h,j,k,l,m] = sea[i+1]
    return `M0 ${a} C${b} ${c} ${d} ${e} 400 ${f} V${m} C${k} ${l} ${h} ${j} 0 ${g}Z`
  }
  piece('수평선', 6, 85, 250, wave(0))
  piece('잔물결', 7, 328, 270, wave(1))
  piece('먼 파도', 8, 250, 318, wave(2))
  piece('너울', 6, 168, 355, wave(3))
  piece('깊은 물', 9, 85, 401, wave(4))
  piece('밤바다', 11, 286, 436, wave(5))
  const border = 'M0 460V200A200 200 0 0 1 400 200V460Z'
  return {panels, palette, border}
})()
