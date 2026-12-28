// Original 23 by 17 square stitch chart. Each symbol is one bead.
(() => {
  const rows = [
    '...~~...............y..',
    '.~~~.......w...~~..yyy.',
    '......y.........~~..y..',
    '...w.yyy...........rrr.',
    '......y...rrrrr..rrryr.',
    '..w.....rrrrr...rryrr..',
    '.......rrrrrrr.rryrr...',
    '....rrrrrrwrrrrrrr.....',
    '...rrwwrrwwrrrrrrr.....',
    '..rrwdwwwwrrryrryrr....',
    '..rrwwwwrrryyrr..yrr...',
    '...rryrwwrrrrr....yrr..',
    '....wrrrrrr.......rryr.',
    '.....~~~rr...y......rr.',
    '..y.....r...yyy...~~...',
    '.yyy.........y...~~~.w.',
    '..y..~~~~..............'
  ]

  const palettes = {
    pool: {
      title: '물빛',
      colors: {
        '.': ['하늘', '#6dcef0'], '~': ['파랑', '#2076d3'], w: ['크림', '#fff7df'],
        r: ['다홍', '#ff481f'], y: ['노랑', '#ffbf12'], d: ['먹색', '#152732']
      }
    },
    peach: {
      title: '노을',
      colors: {
        '.': ['살구', '#ffbca6'], '~': ['산호', '#f36a51'], w: ['크림', '#fff7df'],
        r: ['보라', '#6353c7'], y: ['레몬', '#fff160'], d: ['먹색', '#152732']
      }
    },
    night: {
      title: '밤바다',
      colors: {
        '.': ['남색', '#153762'], '~': ['청록', '#008d9c'], w: ['하늘', '#81e3f2'],
        r: ['우유', '#fff8e5'], y: ['귤색', '#ffa21c'], d: ['검정', '#100f15']
      }
    }
  }
  const width = rows[0].length
  const height = rows.length
  function order(index, turn) {
    const reverse = turn && index % 2 === 1
    const beads = [...rows[index]]
    if (reverse) beads.reverse()
    const groups = []
    for (const key of beads) {
      if (groups.at(-1)?.key === key) groups.at(-1).count++
      else groups.push({ key, count: 1 })
    }
    return { reverse, groups, start: reverse ? '오른쪽' : '왼쪽' }
  }
  function quantities(palette) {
    return Object.keys(palette.colors).map(key => ({
      key, count: rows.reduce((sum, row) => sum + row.split(key).length - 1, 0)
    })).sort((a, b) => b.count - a.count)
  }
  window.beadChart = { rows, palettes, order, quantities, width, height }
})()
