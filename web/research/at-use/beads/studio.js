(() => {
  const { rows, palettes, order, quantities, height } = window.beadChart
  const { draw, sample } = window.beadArt
  const byId = id => document.getElementById(id)
  const picture = byId('picture')
  const which = byId('which')
  const mode = byId('mode')
  const live = byId('live')
  const rowText = index => String(index + 1).padStart(2, '0')
  const el = (tag, content = '') => {
    const item = document.createElement(tag)
    item.textContent = content
    return item
  }
  let index = 0
  let turn = true
  let theme = 'pool'
  let lastDrawn

  const choices = new Map()
  for (const [key, palette] of Object.entries(palettes)) {
    const label = el('label')
    label.className = 'choice'
    const radio = el('input')
    radio.type = 'radio'
    radio.name = 'theme'
    radio.value = key
    choices.set(key, radio)
    const swatch = el('span')
    swatch.className = 'sample'
    for (const color of ['.', 'r', 'y']) swatch.append(sample(palette.colors[color][1]))
    label.append(radio, swatch, palette.title)
    byId('palette').append(label)
    radio.addEventListener('change', () => {
      if (!radio.checked) return
      theme = key
      render()
    })
  }
  const ticks = rows.map((row, i) => {
    which.add(new Option((i + 1) + '줄', i))
    return el('span', i + 1)
  })
  byId('ruler').replaceChildren(...ticks)

  function item({ key, count }) {
    const [name, color] = palettes[theme].colors[key]
    const li = el('li')
    li.append(sample(color), name, el('b', count + '알'))
    return li
  }

  function render(write = true) {
    if (byId('download').classList.contains('sent')) {
      clearTimeout(resetFeedback)
      showRequest(false)
    }
    const palette = palettes[theme]
    const { reverse, groups, start } = order(index, turn)
    which.value = String(index)
    mode.value = turn ? 'turn' : 'right'
    choices.get(theme).checked = true
    if (theme !== lastDrawn) {
      draw(picture, palette)
      byId('supplies').replaceChildren(...quantities(palette).map(item))
      lastDrawn = theme
    }
    byId('marker').classList.toggle('reverse', reverse)
    byId('marker').style.setProperty('--row', index)
    ticks.forEach((tick, i) => tick.classList.toggle('here', i === index))
    byId('caption').textContent = palette.title + ' · ' + (index + 1) + '줄'
    byId('number').textContent = rowText(index)
    byId('route').setAttribute('href', turn ? '#both' : '#one')
    byId('mode-name').textContent = mode.selectedOptions[0].textContent
    byId('direction').replaceChildren('그림 ' + start + ' 끝에서 시작')
    let from = 1
    byId('order').replaceChildren(...groups.map(group => {
      const part = item(group)
      const end = from + group.count - 1
      const range = el('span', from + (end === from ? '' : '–' + end) + '번째')
      part.prepend(range)
      from = end + 1
      return part
    }))
    byId('previous').setAttribute('aria-disabled', String(index === 0))
    byId('next').setAttribute('aria-disabled', String(index === height - 1))
    if (write) {
      live.textContent = palette.title + ', ' + (index + 1) + '줄, ' + start + '부터. ' +
        groups.map(({ key, count }) => palette.colors[key][0] + ' ' + count + '알').join(', ')
      const hash = '#' + [theme, mode.value, index + 1].join('-')
      if (location.hash !== hash) {
        try {
          history.replaceState(null, '', hash)
        } catch {
          // On file URLs and rapid consecutive input, keep the chart usable.
          location.replace(hash)
        }
      }
    }
  }

  function fromAddress() {
    const match = /^#(pool|peach|night)-(turn|right)-([1-9]|1[0-7])$/.exec(location.hash)
    theme = match?.[1] || 'pool'
    turn = match?.[2] !== 'right'
    index = match ? Number(match[3]) - 1 : 0
    render(false)
  }
  // A shorter list cannot reduce scrollTop while the user is stepping through rows.
  // Give back the temporary room as soon as the reader scrolls away.
  let held = 0
  function holdBottom(y) {
    held = y
    document.body.style.minHeight = y > 0 ? Math.ceil(y + document.documentElement.clientHeight) + 'px' : ''
  }
  window.addEventListener('scroll', () => {
    if (scrollY < held) holdBottom(Math.max(0, scrollY))
  }, { passive: true })
  window.addEventListener('resize', () => holdBottom(0))

  function move(to) {
    if (to < 0 || to >= height || to === index) return
    holdBottom(Math.max(0, scrollY))
    index = to
    render()
  }
  which.addEventListener('change', () => move(Number(which.value)))
  mode.addEventListener('change', () => {
    turn = mode.value === 'turn'
    render()
  })
  byId('previous').addEventListener('click', () => move(index - 1))
  byId('next').addEventListener('click', () => move(index + 1))
  picture.addEventListener('click', event => {
    const rect = picture.getBoundingClientRect()
    move(Math.floor((event.clientY - rect.y) / rect.height * height))
  })
  const dialog = document.querySelector('dialog')
  byId('how').addEventListener('click', () => dialog.showModal())

  let resetFeedback
  function showRequest(sent) {
    byId('download').classList.toggle('sent', sent)
    byId('save-icon').setAttribute('href', sent ? '#tick' : '#file')
    byId('save-label').textContent = sent ? '저장 요청 · TXT' : '도안 저장 · TXT'
  }
  byId('download').addEventListener('click', () => {
    const palette = palettes[theme]
    const name = '한여름 금붕어 · ' + palette.title + ' · ' + byId('mode-name').textContent
    const part = ({ key, count }) => palette.colors[key][0] + ' ' + count + '알'
    const text = [
      name, '알알이  /  가로 23알 × 세로 17줄', '저장한 위치  ' + (index + 1) + '줄',
      '', '준비할 구슬  ·  전체 391알',
      ...quantities(palette).map(group => part(group) + '  ' + palette.colors[group.key][1]),
      '', '위에서 아래로, 각 줄은 표시된 쪽에서 시작하세요.',
      '어느 쪽에서 시작해도 목록은 왼쪽부터 읽어요.', '',
      ...rows.map((row, i) => {
        const { start, groups } = order(i, turn)
        return rowText(i) + '줄  ' + start + '부터  /  ' + groups.map(part).join(' → ')
      }), ''
    ].join('\n')
    const file = new Blob(['\ufeff', text], { type: 'text/plain;charset=utf-8' })
    const link = el('a')
    link.download = name + ' · ' + (index + 1) + '줄.txt'
    link.href = URL.createObjectURL(file)
    document.body.append(link)
    link.click()
    link.remove()
    clearTimeout(resetFeedback)
    showRequest(true)
    live.textContent = palette.title + ' ' + (index + 1) + '줄 도안. 브라우저의 다운로드 목록을 확인하세요.'
    resetFeedback = setTimeout(() => showRequest(false), 2200)
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  })

  // Keep the keyboard path aligned with the active visual arrangement.
  const narrow = matchMedia('(max-width: 870px)')
  function arrange() {
    const palette = document.querySelector('fieldset')
    const active = document.activeElement
    const restoreFocus = palette.contains(active)
    const working = document.querySelector('.working')
    if (narrow.matches) working.after(palette)
    else working.before(palette)
    if (restoreFocus) {
      active.focus({ preventScroll: true })
      const bounds = active.getBoundingClientRect()
      if (bounds.top < 8 || bounds.bottom > innerHeight - 8)
        active.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    }
  }
  arrange()
  narrow.addEventListener('change', arrange)
  window.addEventListener('pageshow', fromAddress)
  window.addEventListener('hashchange', fromAddress)
  fromAddress()
})()
