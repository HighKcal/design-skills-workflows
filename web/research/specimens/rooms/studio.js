'use strict'
;(() => {
  const $ = (selector) => document.querySelector(selector)
  const $$ = (selector) => Array.from(document.querySelectorAll(selector))
  const say = (selector, text) => {
    $(selector).textContent = text
  }
  const windows = ['09:00–11:00', '14:00–16:00', '18:00–20:00']
  const spaces = [
    {
      name: 'Window',
      width: 480,
      depth: 360,
      fee: 110000,
      intro: '낮은 창을 따라 길게 그어지는 빛. 따뜻한 아이보리 벽에 코발트블루 한 점을 더했습니다.',
      gear: '소파 · 사이드 테이블 · 장스탠드',
      example: '6월 09:20 · 맑음 · 창빛과 보조광',
      about: '왼쪽 벽의 격자창과 천장 롤 배경지는 고정입니다. 그림의 빛은 날씨와 계절에 따라 달라집니다.',
      supply: '파란 소파, 주황 테이블과 흰 장스탠드는 옮길 수 있습니다.',
      extra: '검은 촬영 조명과 보조광은 별도 대여입니다. 테이블 위 책은 촬영용 소품입니다.',
      light: [
        '오전에는 창빛이 들어옵니다. 창살 그림자를 만들 직사광은 당일 확인이 필요합니다.',
        '오후의 부드러운 창빛을 추천합니다. 직사광은 당일 확인이 필요합니다.',
        '저녁에는 창빛이 약해집니다. 별도 촬영 조명을 준비해 주세요.'
      ]
    },
    {
      name: 'Patio',
      width: 360,
      depth: 480,
      fee: 130000,
      intro: '살구빛 아치 너머로 들여놓은 여름의 수평선. 파란 항아리와 둥근 받침대로 정물을 쌓아 보세요.',
      gear: '원형 받침대 2개 · 항아리 · 화분',
      example: '8월 14:10 · 맑음 · 역광과 보조광',
      about: '아치 너머의 바다는 실내 배경입니다. 자연광은 아치 뒤에서 들어오며 하늘과 수평선은 고정입니다.',
      supply: '원형 받침대 두 개와 파란 항아리는 옮길 수 있습니다. 선인장과 주변 화분은 고정입니다.',
      extra: '보조광은 별도 대여입니다. 레몬과 접시는 촬영용 소품입니다.',
      light: [
        '아치 뒤 창으로 빛이 들어옵니다. 직사광은 당일 확인이 필요합니다.',
        '오후에는 역광이 듭니다. 바닥까지 닿는 직사광은 당일 확인이 필요합니다.',
        '저녁에 아치를 비추려면 조명을 별도 대여해 주세요.'
      ]
    },
    {
      name: 'Rouge',
      width: 540,
      depth: 400,
      fee: 160000,
      intro: '붉은 바닥에서 벽까지 경계 없이 이어지는 무대. 거울처럼 빛나는 금속에 원형 빛을 겹칩니다.',
      gear: '스폿 조명 · 금속 구 2개 · 스툴',
      example: '11월 18:30 · 암막 · 스폿과 보조광',
      about:
        '창이 없는 붉은 호리존입니다. 벽 위의 둥근 빛은 스폿 조명으로 만들었습니다. 곡면은 바닥 치수에서 뺐습니다.',
      supply: '스폿 조명 한 대, 금속 구 두 개와 검은 스툴은 위치를 바꿀 수 있습니다.',
      extra: '금속 고리와 보조광은 별도 대여입니다.',
      light: Array(3).fill('자연광이 없는 암막 공간입니다. 시간에 관계없이 스폿 조명을 쓸 수 있습니다.')
    }
  ]
  const inside = new URL(location.href).searchParams.get('caption') === 'inside'
  const pictures = $$('.poster img')
  const thumbnails = $$('.rooms img')
  // Reserve the largest caption at this width. Do not move the next control under the user.
  const caption = (room) =>
    inside ? '사진을 열면 연출 시각과 빛을 볼 수 있습니다.' : '연출 예시 · ' + room.example
  for (const room of spaces) {
    const space = document.createElement('span')
    space.setAttribute('aria-hidden', 'true')
    const name = document.createElement('span'),
      body = document.createElement('span')
    name.className = 'number'
    name.textContent = room.name
    body.textContent = caption(room)
    space.append(name, body)
    $('figcaption').append(space)
  }
  const controls = $$('input[name="room"]')
  const slots = $$('input[name="hour"]')
  const inputs = [$('#wide'), $('#deep')]
  const id = (n) => String(n + 1).padStart(2, '0')
  const cost = (room) => room.fee.toLocaleString('ko-KR') + '원'
  const size = ({ width, depth }) => width + ' × ' + depth + ' cm'
  const measurement = (el) =>
    /^\d{1,3}$/.test(el.value.trim()) && +el.value >= 50 && +el.value <= 600 ? +el.value : null
  const chosen = () => controls.findIndex((el) => el.checked)
  const when = () => slots.findIndex((el) => el.checked)
  const current = () => spaces[chosen()]
  const numbers = () => {
    const [width, depth] = inputs.map(measurement)
    return width && depth ? { width, depth } : null
  }
  const diff = (n) => (n === 0 ? '딱 맞음' : Math.abs(n) + (n > 0 ? ' cm 여유' : ' cm 부족'))
  function compare(room, set) {
    if (!set) return { label: '입력 확인', across: '—', back: '—', state: 'none' }
    const across = room.width - set.width,
      back = room.depth - set.depth
    const [label, state] =
      Math.min(across, back) < 0
        ? ['넘침', 'out']
        : Math.min(across, back) === 0
          ? ['경계에 맞음', 'edge']
          : ['들어감', 'in']
    return { label, state, across: diff(across), back: diff(back) }
  }
  function textResult(room, set) {
    if (!set) return '세트 크기를 확인해 주세요.'
    const c = compare(room, set)
    return c.label + ' · 가로 ' + c.across + ' · 깊이 ' + c.back
  }
  function note(room, hour, set) {
    return [
      'ODD HOUR STUDIO    /    ' + room.name,
      '2027년 3월 20일 토요일 ' + windows[hour],
      '2시간 ' + cost(room) + ' (공간 대여료)',
      '',
      '가용 바닥   ' + size(room) + ' (가로 × 깊이)',
      '내 세트   ' + size(set),
      textResult(room, set),
      '여유는 양쪽 합계입니다. 대각선·화각·통로는 별도 확인하세요.',
      '',
      '연출 예시    ' + room.example,
      '선택 시간    ' + room.light[hour],
      room.about,
      '',
      '기본 제공    ' + room.supply,
      '별도 준비    ' + room.extra,
      '',
      '가상 공간의 촬영 메모입니다. 실제 예약은 접수되지 않습니다.'
    ].join('\n')
  }

  // All three plots use 600cm square viewports. Center both rectangles at 300,300.
  function edges({ width, depth }) {
    return { x: (600 - width) / 2, y: (600 - depth) / 2, width, height: depth }
  }
  function place(box, rect) {
    for (const [key, v] of Object.entries(rect)) box.setAttribute(key, v)
  }
  function build(room, i) {
    const part = document.createElement('article')
    part.className = 'sheet'
    part.innerHTML = `
    <div class="drawing" aria-hidden="true">
      <span class="dimension span-x"><span>${room.width}</span></span>
      <span class="dimension span-y"><span>${room.depth}</span></span>
      <svg viewBox="0 0 600 600">
        <defs>
          <pattern id="stripe${i}" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
            <rect width="13" height="13" fill="#ffe5d8"/><rect width="5" height="13" fill="#e54d20"/>
          </pattern>
          <clipPath id="room${i}"><rect class="area"/></clipPath>
        </defs>
        <rect class="base area"/>
        <g class="overlay">
          <rect class="set" fill="url(#stripe${i})"/>
          <rect clip-path="url(#room${i})" class="set fill"/>
          <rect class="set line"/>
        </g>
        <rect class="edge area"/>
      </svg>
    </div>
    <div class="result">
      <h3 lang="en"><span>${id(i)}</span>${room.name}</h3>
      <p>${size(room)}</p>
      <strong></strong>
      <dl>
        <div><dt>가로</dt><dd></dd></div>
        <div><dt>깊이</dt><dd></dd></div>
      </dl>
    </div>
    <button type="button"><span>${room.name} 보기</span><svg aria-hidden="true"><use href="#arrow"/></svg></button>`
    for (const el of part.querySelectorAll('.area')) place(el, edges(room))
    part.style.setProperty('--width', room.width / 6 + '%')
    part.style.setProperty('--depth', room.depth / 6 + '%')
    part.querySelector('button').addEventListener('click', () => {
      select(i)
      $('#room').focus({ preventScroll: true })
      $('#spaces').scrollIntoView({ block: 'start' })
    })
    $('#sheets').append(part)
    return part
  }
  const sheets = spaces.map(build)

  function draw(set) {
    const valid = !!set
    inputs.forEach((el) => el.setAttribute('aria-invalid', String(measurement(el) === null)))
    $('#help').classList.toggle('invalid', !valid)
    say('#help', valid ? '50~600cm, 1cm 단위' : '각 변을 50~600 사이의 정수로 적어 주세요.')
    for (const [i, room] of spaces.entries()) {
      const el = sheets[i],
        result = compare(room, set)
      el.dataset.state = result.state
      el.querySelector('strong').textContent = result.label
      const [first, last] = el.querySelectorAll('dd')
      for (const [axis, field, label, side] of [
        ['width', first, result.across, '좌우'],
        ['depth', last, result.back, '앞뒤']
      ]) {
        field.textContent = label
        const difference = valid ? room[axis] - set[axis] : 0
        field.classList.toggle('over', difference < 0)
        el.querySelector(axis === 'width' ? '.span-x' : '.span-y').classList.toggle('over', difference < 0)
        if (difference > 0) {
          const sub = document.createElement('small')
          sub.textContent = side + ' 각 ' + difference / 2 + ' cm'
          field.append(sub)
        }
      }
      if (valid) for (const rect of el.querySelectorAll('.set')) place(rect, edges(set))
      el.querySelector('button span').textContent = room.name + (i === chosen() ? ' 다시 보기' : ' 보기')
    }
    say('.fine .note span', current().name + ' 촬영 메모')
  }

  function showTime() {
    const time = windows[when()].replaceAll(':00', '')
    say('#slot', '3월 20일 · ' + time + '시')
    say('#price', cost(current()))
    say('#light', current().light[when()])
    remember()
  }
  function refreshPoster() {
    const img = pictures[chosen()]
    let msg = ''
    if (!img.complete) msg = '그림을 불러오는 중입니다.'
    else if (!img.naturalWidth) msg = '사진을 열 수 없습니다. 누르면 다시 시도합니다.'
    say('.status', msg ? current().name + ' · ' + msg : '')
    img.classList.toggle('missing', !!msg)
  }
  function select(n) {
    controls[n].checked = true
    const room = current()
    say('#room', room.name)
    say('#number', 'STUDIO ' + id(n))
    say('#figure', room.name)
    say('#caption', caption(room))
    for (const [i, img] of pictures.entries()) img.hidden = i !== n
    refreshPoster()
    say('#copy', room.intro)
    say('#area', size(room) + '  (가로 × 깊이)')
    say('#gear', room.gear)
    say('#fee', cost(room))
    showTime()
    draw(numbers())
  }
  function announce() {
    say(
      '#announce',
      current().name + ', ' + windows[when()] + ', ' + cost(current()) + ', ' + current().light[when()]
    )
  }
  thumbnails.forEach((img) => {
    const update = () => img.classList.toggle('missing', img.complete && !img.naturalWidth)
    img.addEventListener('load', update)
    img.addEventListener('error', update)
    update()
  })
  pictures.forEach((img) => {
    img.addEventListener('load', refreshPoster)
    img.addEventListener('error', refreshPoster)
  })
  $('#prev').onclick = () => {
    select((chosen() + 2) % 3)
    announce()
  }
  $('#next').onclick = () => {
    select((chosen() + 1) % 3)
    announce()
  }
  controls.forEach(
    (el) =>
      (el.onchange = () => {
        select(chosen())
        announce()
      })
  )
  slots.forEach(
    (el) =>
      (el.onchange = () => {
        showTime()
        announce()
      })
  )
  function resize() {
    remember()
    const set = numbers()
    draw(set)
    say(
      '#announce',
      set
        ? size(set) + '. ' + spaces.map((r) => r.name + ' ' + textResult(r, set)).join('. ')
        : $('#help').textContent
    )
  }
  inputs.forEach((el) => (el.oninput = resize))
  function fixInvalid() {
    const bad = inputs.find((el) => measurement(el) === null)
    if (bad) {
      draw(null)
      say('#announce', $('#help').textContent)
      bad.focus({ preventScroll: true })
      bad.scrollIntoView({ block: 'center' })
    }
    return !!bad
  }
  $('#flip').onclick = () => {
    if (fixInvalid()) return
    const [a, b] = inputs
    ;[a.value, b.value] = [b.value, a.value]
    resize()
  }

  const info = $('#info'),
    pad = $('#pad')
  const scale = $('#size'),
    frame = $('#picture'),
    hint = $('#panHint')
  let drag = null
  let centre = [0.5, 0.5]
  let settledView
  // Exclude the actual sticky areas from keyboard paging, including wrapped toolbars.
  const receipt = pad.querySelector('.receive')
  function fitFrame() {
    for (const dialog of [info, pad]) {
      if (!dialog.open) continue
      dialog.style.setProperty('--toolbar', dialog.querySelector('.bar').offsetHeight + 'px')
      if (dialog === pad) dialog.style.setProperty('--action', receipt.offsetHeight + 'px')
      else dialog.style.setProperty('--guidance', hint.offsetHeight + 'px')
    }
  }
  function pan() {
    if (!info.open || !frame.classList.contains('original')) return
    const [x, y] = centre
    frame.scrollLeft = x * frame.scrollWidth - frame.clientWidth / 2
    frame.scrollTop = y * frame.scrollHeight - frame.clientHeight / 2
    settledView = {
      width: frame.clientWidth,
      height: frame.clientHeight,
      left: frame.scrollLeft,
      top: frame.scrollTop
    }
  }
  function enlarge(enable, point = [0.5, 0.5]) {
    frame.classList.toggle('original', enable)
    scale.textContent = enable ? '전체 보기' : '원본 크기'
    if (enable) {
      frame.tabIndex = 0
      frame.setAttribute('aria-describedby', 'panHint')
      centre = point
    } else {
      frame.removeAttribute('tabindex')
      frame.removeAttribute('aria-describedby')
      frame.scrollTop = frame.scrollLeft = 0
    }
    hint.hidden = !enable
    fitFrame()
    if (enable) pan()
  }
  scale.onclick = () => {
    const zooming = !frame.classList.contains('original')
    enlarge(zooming)
    info.scrollTop = 0
    if (zooming && usingKeys) frame.focus({ preventScroll: true })
  }
  frame.addEventListener('click', (event) => {
    if (event.target.tagName !== 'IMG' || frame.classList.contains('original') || scale.hidden) return
    const r = event.target.getBoundingClientRect()
    enlarge(true, [(event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height])
    info.scrollTop = 0
  })
  frame.addEventListener('scroll', () => {
    if (!frame.classList.contains('original') || !frame.clientWidth) return
    // Resize can send a scroll event with the old offset in the new-sized view.
    const v = settledView
    if (!v || v.width !== frame.clientWidth || v.height !== frame.clientHeight) return
    const left = frame.scrollLeft,
      top = frame.scrollTop
    if (left !== v.left) centre[0] = (left + frame.clientWidth / 2) / frame.scrollWidth
    if (top !== v.top) centre[1] = (top + frame.clientHeight / 2) / frame.scrollHeight
    v.left = left
    v.top = top
  })
  if ('ResizeObserver' in window) {
    const head = new ResizeObserver(fitFrame)
    head.observe(info.querySelector('.bar'))
    head.observe(hint)
    head.observe(pad.querySelector('.bar'))
    head.observe(receipt)
    new ResizeObserver(pan).observe(frame)
  }
  frame.onpointerdown = (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !frame.classList.contains('original')) return
    drag = {
      x: event.clientX,
      y: event.clientY,
      left: frame.scrollLeft,
      top: frame.scrollTop,
      id: event.pointerId
    }
    frame.setPointerCapture(event.pointerId)
    frame.classList.add('grabbing')
  }
  frame.onpointermove = (event) => {
    if (!drag || event.pointerId !== drag.id) return
    frame.scrollLeft = drag.left + drag.x - event.clientX
    frame.scrollTop = drag.top + drag.y - event.clientY
  }
  frame.onlostpointercapture = () => {
    drag = null
    frame.classList.remove('grabbing')
  }

  function openInfo(event) {
    const large = event.currentTarget.id === 'zoom'
    const room = current()
    const img = pictures[chosen()]
    scale.hidden = true
    enlarge(false)
    frame.hidden = !large
    frame.replaceChildren()
    if (large) {
      const stage = img.cloneNode()
      const message = document.createElement('span')
      message.setAttribute('role', 'status')
      const thumb = thumbnails[chosen()]
      let synced = false
      stage.className = ''
      function check() {
        if (stage.naturalWidth && !synced) {
          synced = true
          for (const copy of [img, thumb]) {
            if (copy.complete && !copy.naturalWidth) copy.src = stage.src
          }
        }
        if (stage.parentNode !== frame) return
        stage.hidden = !stage.complete || !stage.naturalWidth
        message.textContent = stage.hidden
          ? stage.complete
            ? '그림을 열 수 없습니다. ' + stage.alt
            : '그림을 불러오는 중입니다.'
          : ''
        scale.hidden = stage.hidden
      }
      stage.onload = stage.onerror = check
      frame.append(stage, message)
      check()
    }
    say('#infoTitle', large ? room.name : room.name + ' · 빛과 소품')
    say('.exposure', '연출 예시 · ' + room.example)
    const list = $('#list')
    list.replaceChildren()
    for (const [name, text] of [
      ['공간', room.about],
      [windows[when()], room.light[when()]],
      ['기본 제공', room.supply],
      ['별도 준비', room.extra]
    ]) {
      const row = document.createElement('div')
      const label = document.createElement('dt')
      label.textContent = name
      const description = document.createElement('dd')
      description.textContent = text
      row.append(label, description)
      list.append(row)
    }
    info.classList.toggle('large', large)
    show(info, event.currentTarget)
  }
  function show(dialog, target) {
    dialog.returnTo = target
    dialog.showModal()
    dialog.scrollTop = 0
    fitFrame()
  }
  $('#zoom').onclick = $('#details').onclick = openInfo
  let memo
  for (const button of $$('.note'))
    button.onclick = () => {
      if (fixInvalid()) return
      const room = current(),
        hour = when()
      const set = numbers()
      const text = note(room, hour, set)
      memo = {
        text,
        file:
          'OddHour-' +
          room.name +
          '-' +
          windows[hour].slice(0, 2) +
          'h-' +
          set.width +
          'x' +
          set.depth +
          'cm.txt'
      }
      const contents = $('#contents')
      contents.replaceChildren()
      // Keep the exact text of the file, including paragraph breaks.
      for (const [i, group] of text.split('\n\n').entries()) {
        const block = document.createElement('p')
        const [lead, ...rest] = group.split('\n')
        const title = document.createElement(i === 4 ? 'span' : 'strong')
        title.textContent = lead
        block.append(title)
        if (rest.length) block.append('\n' + rest.join('\n'))
        if (i) contents.append('\n\n')
        contents.append(block)
      }
      say('#filename', memo.file)
      say('#receipt', '')
      show(pad, button)
    }
  $('#get').onclick = () => {
    const url = URL.createObjectURL(new Blob([memo.text + '\n'], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = memo.file
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    say('#receipt', '내려받기 요청 완료')
    if (getComputedStyle(receipt).position !== 'sticky') pad.scrollTop = pad.scrollHeight
  }

  // Keep the name as well as the ring visible when a keyboard user moves.
  const down = new Set()
  let lastKey,
    raf,
    usingKeys = false
  function stopFollowing() {
    lastKey = null
    cancelAnimationFrame(raf)
  }
  function ensure(el) {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      if (down.size || document.activeElement !== el) return
      if (el === frame) return
      const target = el.closest('label') || el
      const rect = target.getBoundingClientRect()
      const bar = target.closest('dialog')?.querySelector('.bar')
      const min =
        bar && getComputedStyle(bar).position === 'sticky' && !bar.contains(el)
          ? bar.getBoundingClientRect().bottom
          : 0
      if (rect.top < min + 7 || rect.bottom > innerHeight - 7)
        target.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    })
  }
  addEventListener(
    'keydown',
    (event) => {
      stopFollowing()
      // A held activation must not issue a second command as the dialog moves focus.
      if (event.repeat && event.key === 'Enter' && event.target.closest('a,button')) event.preventDefault()
      usingKeys =
        event.key === 'Tab' ||
        event.key.startsWith('Arrow') ||
        event.key === 'Escape' ||
        event.key === 'Enter' ||
        event.key === ' '
      document.body.classList.toggle('keyboard', usingKeys)
    },
    true
  )
  addEventListener('focusin', (event) => {
    if (usingKeys && !down.size) {
      lastKey = event.target
      ensure(lastKey)
    }
  })
  addEventListener(
    'pointerdown',
    (event) => {
      down.add(event.pointerId)
      usingKeys = false
      document.body.classList.remove('keyboard')
      stopFollowing()
    },
    true
  )
  for (const name of ['pointerup', 'pointercancel'])
    addEventListener(name, (e) => down.delete(e.pointerId), true)
  addEventListener('blur', () => {
    stopFollowing()
    down.clear()
  })
  addEventListener('wheel', stopFollowing, { passive: true })
  const follow = () => {
    if (lastKey) ensure(lastKey)
  }
  addEventListener('resize', follow)
  if ('ResizeObserver' in window) new ResizeObserver(follow).observe(document.body)
  for (const dialog of [info, pad]) {
    dialog.querySelector('button[aria-label="닫기"]').onclick = () => dialog.close()
    dialog.onclose = () => {
      const target = dialog.returnTo
      if (target && !document.querySelector('dialog[open]')) {
        target.focus({ preventScroll: true })
        ensure(target)
      }
    }
  }
  // Give same-document anchors one visit, including anchors visited before the first edit.
  // A reload or a separate visit to this URL starts another draft.
  function visitDraft() {
    const state = () => [chosen(), when(), ...inputs.map(measurement)]
    const defaults = [0, 1, 420, 340]
    let last = JSON.stringify(defaults)
    const key = history.state?.oddHour
    const returning = performance.getEntriesByType('navigation')[0]?.type === 'back_forward'
    let token = 'ohr1.' + Date.now() + '.' + Math.random().toString(36).slice(2)
    let warn = false
    if (returning && typeof key === 'string' && /^ohr1\.\d+\.[a-z0-9]+$/.test(key)) {
      token = key
      try {
        const text = sessionStorage.getItem(key)
        const data = JSON.parse(text)
        if (
          Array.isArray(data) &&
          data.length === 4 &&
          data.slice(0, 2).every((n) => Number.isInteger(n) && n >= 0 && n < 3) &&
          data.slice(2).every((v) => v === null || (Number.isInteger(v) && v >= 50 && v <= 600))
        ) {
          // Prefer actual edits made before this deferred script arrived.
          if (state().every((v, i) => v === defaults[i])) {
            controls[data[0]].checked = true
            slots[data[1]].checked = true
            inputs.forEach((el, i) => {
              el.value = data[i + 2] ?? ''
            })
          }
          last = text
        } else if (text !== null) warn = true
      } catch {
        warn = true
      }
    }
    function connect() {
      try {
        if (history.state?.oddHour !== token) history.replaceState({ oddHour: token }, '')
        return history.state?.oddHour === token
      } catch {
        return false
      }
    }
    let linked = connect()
    function keep() {
      const value = JSON.stringify(state())
      if (value !== last) {
        try {
          sessionStorage.setItem(token, value)
          if (sessionStorage.getItem(token) !== value) throw new Error('Draft was not stored')
          last = value
          warn = false
        } catch {
          warn = true
          // Do not knowingly restore a superseded configuration on the next visit.
          try {
            sessionStorage.removeItem(token)
          } catch {}
          last = null
        }
      }
      $('#restoreWarning').hidden = linked && !warn
    }
    addEventListener('hashchange', () => {
      linked = connect()
      keep()
    })
    return keep
  }
  const remember = visitDraft()
  // Native form fields can already be edited while the deferred script is loading.
  select(chosen())
  for (const button of $$('button:disabled')) button.disabled = false
  document.body.classList.remove('loading')
  // An image can finish after the visitor has already changed rooms.
  addEventListener('pageshow', () => {
    select(chosen())
  })
})()
