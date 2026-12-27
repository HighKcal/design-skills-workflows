'use strict'

const $ = id => document.getElementById(id)
const examples = $('examples')
const fields = [...$('edit').querySelectorAll('input')]
const axes = [$('horizontal'), $('vertical')]
const ratios = [...document.querySelectorAll('[name=ratio]')]
const levels = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12]
const agency = 'https://www.fws.gov/media/'
const samples = {
  guard: {
    url: 'guard.jpg', size: [1200, 1200], keep: [716, 453, 1088, 757], at: [938, 555], initial: 4,
    alt: '둥근 칼코등이의 갈라진 잎 위로 가장자리가 물결치는 구멍 세 개와 작은 원 두 개가 있다.',
    question: '큰 구멍 셋과 작은 원 둘을 한 화면에 담아 보세요.',
    credit: 'The Metropolitan Museum of Art · 46.122.14 · CC0',
    link: 'https://www.metmuseum.org/art/collection/search/24780'
  },
  anna: {
    url: 'photos/anna.jpg', size: [1300, 865], keep: [512, 282, 858, 422], at: [530, 345], initial: 3,
    alt: '왼쪽으로 날개를 편 벌새가 오른쪽의 붉은 꽃과 맞닿아 있다.',
    question: '벌새의 눈과 꽃에 닿은 부리 끝을 함께 찾아보세요.',
    credit: 'USFWS · 퍼블릭 도메인', link: agency + 'annas-hummingbird-julia-butler-hansen-refuge-columbian-white-tailed-deer'
  },
  moth: {
    url: 'photos/moth.jpg', size: [1300, 958], keep: [40, 265, 1260, 847], at: [827, 455], initial: 2,
    alt: '큰 보랏빛 꽃에 나방 두 마리가 서로 다른 자세로 앉아 있다.',
    question: '한 꽃에 모인 두 나방의 자세를 비교해 보세요.',
    credit: 'Tom Koerner / USFWS · 퍼블릭 도메인', link: agency + 'hummingbird-moth-milkweed'
  },
  swamp: {
    url: 'photos/swamp.jpg', size: [943, 1300], keep: [308, 287, 580, 596], at: [504, 398], initial: 3,
    alt: '꽃송이에 매달린 벌이 위로 날개 두 장을 펼치고 있다.',
    question: '뒤영벌의 날개와 꽃에 걸친 다리를 살펴보세요.',
    credit: 'Mara Koenig / USFWS · 퍼블릭 도메인', link: agency + 'bumble-bee-on-swamp-milkweed'
  }
}

const data = new Map()
let active = null, current = null, suggestion = null, marking = null, ticket = 0
const both = list => list.join(' × ')
const round = n => Number(n.toFixed(2))
const label = (id, text) => {
  if ($(id).textContent !== text) $(id).textContent = text
}
const enabled = (button, yes) => button.setAttribute('aria-disabled', !yes)
const size = (element, w, h) => {
  element.style.width = w + 'px'
  element.style.height = h + 'px'
}
function outline(id, [l, t, r, b], [w, h]) {
  const s = $(id).style
  s.left = l / w * 100 + '%'
  s.top = t / h * 100 + '%'
  s.width = (r - l) / w * 100 + '%'
  s.height = (b - t) / h * 100 + '%'
}
function preview() {
  if (!current) return
  const { size: source, keep, zoom, point, ratio } = current
  const [a, b] = ratio.split(':').map(Number)
  const [w, h] = source
  const desk = $('desk')
  const unit = Math.min(desk.clientWidth / a, desk.clientHeight / b)
  if (!(unit > 0)) return
  const frame = [unit * a, unit * b]
  const plan = planDetail(source, frame, keep, zoom, point)
  const { imageSize, visible, offset, inside, possible, maxZoom } = plan
  const photo = $('large')
  size($('crop'), ...frame)
  size(photo, ...imageSize)
  photo.style.left = (Math.max(0, frame[0] - imageSize[0]) / 2 - offset[0]) + 'px'
  photo.style.top = (Math.max(0, frame[1] - imageSize[1]) / 2 - offset[1]) + 'px'
  const scale = Math.min(document.querySelector('.controls').clientWidth / w, 355 / h)
  size($('navigator'), scale * w, scale * h)
  outline('wanted', keep, source)
  outline('visible', visible, source)
  const aim = marking?.origin ?? point
  $('cross').style.left = aim[0] / w * 100 + '%'
  $('cross').style.top = aim[1] / h * 100 + '%'
  axes.forEach((input, i) => {
    input.value = point[i]
    label(i ? 'row' : 'col', String(point[i]))
  })
  label('amount', zoom + '×')
  enabled($('smaller'), zoom > levels[0])
  enabled($('bigger'), zoom < levels.at(-1))
  const next = levels.findLast(z => z <= maxZoom + 1e-10) ?? 1
  const action = $('adjust')
  const fits = inside && zoom === next
  const edges = ['왼쪽', '위', '오른쪽', '아래']
  const hidden = keep.map((n, i) => (visible[i] - n) * (i < 2 ? 1 : -1))
    .map((v, i) => v <= 1e-7 ? '' : edges[i] + ' ' + (v < 0.01 ? '0.01px 미만' : round(v) + 'px'))
    .filter(Boolean)
  const outside = [0, 1].some(i => visible[i] >= keep[i + 2] || keep[i] >= visible[i + 2])
  const steps = inside ? ['노란 영역 전체가 보입니다', fits ? '윤곽이 충분히 선명한지 확인하세요.' : '조금 더 키워도 함께 볼 수 있어요.'] :
    [outside ? '노란 영역이 창 밖에 있습니다' :
      possible ? '노란 영역이 일부 벗어납니다' : '노란 영역이 창보다 큽니다',
      '원본 기준으로 ' + hidden.join(' · ') + ' 벗어납니다.']
  document.querySelector('.verdict').dataset.state = inside ? 'fits' : 'cut'
  label('result', steps[0])
  label('nearby', zoom + '배 · ' + steps[0])
  label('advice', steps[1])
  enabled(action, !fits)
  suggestion = { zoom: possible && !inside ? zoom : next, point: plan.center }
  action.querySelector('span').textContent = fits ? '영역을 담는 최대 단계' :
    possible && !inside ? '중심 옮기기' : next + '배로 담기'
  label('limit', '약 ' + round(maxZoom) + '배')
  label('available', next + '배')
  label('bounds', '(' + visible.slice(0, 2).map(round).join(', ') + ') – (' + visible.slice(2).map(round).join(', ') + ')')
  label('screen', both(frame.map(round)) + ' px')
}

function writeFields() {
  fields.forEach((field, i) => {
    field.max = current.size[i % 2]
    field.value = current.keep[i]
  })
  label('input-error', '')
}
function stopMarking() {
  if (!marking) return
  marking = null
  $('move-help').hidden = false
  $('pick').setAttribute('aria-pressed', 'false')
  label('pick', '두 모서리 찍기')
  label('prompt', current.question)
}
function update(change) {
  if (!current) return
  stopMarking()
  Object.assign(current, change)
  if (change.keep) writeFields()
  preview()
}
function resetState(sample) {
  return {
    ...sample, keep: [...sample.keep], point: [...sample.at], zoom: sample.initial, ratio: '1:1'
  }
}
function present(key, sample) {
  stopMarking()
  active = key
  examples.value = active
  if (!data.has(key)) data.set(key, resetState(sample))
  current = data.get(key)
  axes.forEach((input, i) => { input.max = current.size[i] })
  ratios.forEach(input => { input.checked = input.value === current.ratio })
  $('source').alt = sample.alt
  label('prompt', current.question)
  label('dimensions', '원본 ' + both(current.size) + ' px')
  label('credit', sample.credit)
  if (sample.link) {
    const a = document.createElement('a')
    a.href = sample.link
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.textContent = '원문'
    $('credit').append(' · ', a)
  }
  writeFields()
  preview()
}

// Only replace the visible pair after both images decode. A late load cannot
// replace a newer choice, or leave the preceding photo under a new title.
async function loadPhoto(key, file) {
  const attempt = ++ticket
  examples.value = active || 'guard'
  label('notice', '사진을 여는 중입니다.')
  let temporary
  try {
    if (!file && !Object.hasOwn(samples, key)) throw Error('Missing example')
    if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Error('Unsupported file')
    const url = file ? (temporary = URL.createObjectURL(file)) : samples[key].url
    const pair = await Promise.all(['source', 'large'].map(async id => {
      const img = new Image()
      img.id = id
      img.draggable = false
      img.alt = ''
      img.src = url
      await img.decode()
      return img
    }))
    if (attempt !== ticket) return
    const [small] = pair
    const w = small.naturalWidth, h = small.naturalHeight
    if (w <= 0 || h <= 0 || pair.some(img => img.naturalWidth !== w || img.naturalHeight !== h))
      throw Error('Image sizes disagree')
    if (!file && (samples[key].size[0] !== w || samples[key].size[1] !== h)) throw Error('Wrong example')
    const previous = samples.local?.url
    if (file) {
      const x = Math.floor(w / 4), y = Math.floor(h / 4)
      samples.local = { url, size: [w, h], keep: [x, y, w - x, h - y],
        at: [Math.round(w / 2), Math.round(h / 2)], initial: 1, alt: '이 창에서 연 내 사진',
        question: '가운데 절반을 표시했습니다. 남길 영역을 직접 정해 보세요.',
        credit: '내 사진 · ' + file.name }
      data.delete('local')
      if (![...examples.options].some(item => item.value === 'local')) examples.add(new Option('내 사진', 'local'))
    }
    pair.forEach(img => $(img.id).replaceWith(img))
    present(key, samples[key])
    temporary = null
    if (file) {
      if (previous) URL.revokeObjectURL(previous)
      $('settings').open = true
    }
    label('notice', '')
  } catch {
    if (attempt === ticket) {
      examples.value = active || ''
      label('notice', file ? '파일을 열 수 없습니다. JPEG, PNG, WebP 사진을 골라 주세요.' :
        '예시 사진을 열 수 없습니다. 다른 사진을 고르거나 파일을 열어 주세요.')
    }
  } finally {
    if (temporary) URL.revokeObjectURL(temporary)
  }
}

examples.addEventListener('change', () => loadPhoto(examples.value))
$('upload').addEventListener('change', event => {
  const [file] = event.target.files
  event.target.value = ''
  if (file) loadPhoto('local', file)
})
$('reset').onclick = () => {
  if (!active) return
  ++ticket
  label('notice', '')
  data.delete(active)
  present(active, samples[active])
}
$('adjust').onclick = event => {
  if (event.currentTarget.getAttribute('aria-disabled') !== 'true' && suggestion) update(suggestion)
}
for (const [id, delta] of [['smaller', -1], ['bigger', 1]]) $(id).onclick = () => {
  if (!current) return
  const zoom = levels[levels.indexOf(current.zoom) + delta]
  if (zoom) update({ zoom })
}
for (const input of ratios) input.addEventListener('change', () => update({ ratio: input.value }))
axes.forEach((input, axis) => input.addEventListener('input', () => {
  if (current) update({ point: current.point.with(axis, input.valueAsNumber) })
}))

function setRegion(keep) {
  const [l, t, r, b] = keep
  if (l >= r || t >= b) {
    label('input-error', '왼쪽은 오른쪽보다, 위는 아래보다 작은 좌표를 입력하세요.')
    return false
  }
  update({ keep, point: [(l + r) / 2, (t + b) / 2],
    question: '직접 지정한 영역 · ' + both([r - l, b - t]) + ' px' })
  label('prompt', current.question)
  return true
}

$('undo-fields').onclick = () => {
  if (!current) return
  stopMarking()
  writeFields()
  preview()
}
$('edit').onsubmit = event => {
  event.preventDefault()
  if (current && setRegion(fields.map(f => f.valueAsNumber))) {
    $('navigator').scrollIntoView({ block: 'center' })
  }
}
$('pick').onclick = () => {
  if (!current) return
  if (marking) {
    stopMarking()
    preview()
    return
  }
  marking = {}
  $('move-help').hidden = true
  label('input-error', '')
  label('pick', '선택 취소')
  $('pick').setAttribute('aria-pressed', 'true')
  label('prompt', '원본에서 첫 모서리를 누르세요.')
  document.querySelector('.mark-tools').scrollIntoView({ block: 'start' })
}

$('navigator').onclick = event => {
  if (!current) return
  const { left, top, width, height } = $('navigator').getBoundingClientRect()
  const pixel = (v, size) => Math.round(Math.min(1, Math.max(0, v)) * size)
  const x = pixel((event.clientX - left) / width, current.size[0])
  const y = pixel((event.clientY - top) / height, current.size[1])
  if (!marking) return update({ point: [x, y] })
  if (!marking.origin) {
    marking.origin = [x, y]
    label('prompt', '대각선 반대쪽 모서리를 누르세요.')
    preview()
    return
  }
  const [fromX, fromY] = marking.origin
  if (x === fromX || y === fromY) return label('prompt', '너비와 높이가 있도록 두 번째 점을 옮겨 주세요.')
  setRegion([Math.min(fromX, x), Math.min(fromY, y), Math.max(fromX, x), Math.max(fromY, y)])
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && marking && !$('method-title').closest('dialog').open) {
    stopMarking()
    preview()
  }
})
$('settings').addEventListener('toggle', () => {
  if (!$('settings').open) {
    stopMarking()
    preview()
  }
})
$('back-to-view').onclick = () => {
  $('smaller').focus({preventScroll:true})
  document.querySelector('.tools').scrollIntoView({block:'start'})
}
$('about').onclick = () => document.querySelector('dialog').showModal()
$('dismiss').onclick = () => document.querySelector('dialog').close()
let painting = false
const observer = new ResizeObserver(() => {
  if (painting) return
  painting = true
  requestAnimationFrame(() => {
    painting = false
    preview()
  })
})
observer.observe($('desk'))
observer.observe(document.querySelector('.controls'))
window.addEventListener('pageshow', event => {
  if (event.persisted && active) present(active, samples[active])
})
loadPhoto('guard')
