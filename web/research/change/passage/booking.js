'use strict'

const find = (id) => document.getElementById(id)
const crossings = [
  { id: 'd9', time: '09:20', where: '달포항 1부두', arrives: '10:00' },
  { id: 'm9', time: '09:20', where: '모래항 3부두', arrives: '10:00' },
  { id: 'd2', time: '14:50', where: '달포항 1부두', arrives: '15:30' },
  { id: 'm2', time: '14:50', where: '모래항 3부두', arrives: '15:30' }
]
const describe = (item) => item.time + ' · ' + item.where
const slot = (id) => crossings.find((x) => x.id === id)
const byTime = new URL(location.href).searchParams.get('order') === 'table'
const ledger = 'parang-weekend-20270508' + (byTime ? '-times' : '-ticket')
const main = document.querySelector('main')
const guide = document.querySelector('.map-link')

if (byTime) {
  main.dataset.first = 'table'
  main.prepend(document.querySelector('.schedule'))
}
let issued = crossings[0],
  choice = issued
let savedUrl
let requests = 0
const storageNotice =
  '이 탭에서 기록할 수 없어요. 페이지를 벗어나면 변경한 배편이 사라질 수 있어요. 먼저 승선권을 저장해 주세요.'

function remember() {
  try {
    sessionStorage.setItem(ledger, JSON.stringify([issued.id, choice.id]))
    find('storage-notice').textContent = ''
  } catch {
    find('storage-notice').textContent = storageNotice
  }
}
function restore() {
  try {
    const [last, draft] = JSON.parse(sessionStorage.getItem(ledger) || '[]')
    if (slot(last) && slot(draft)) {
      issued = slot(last)
      choice = slot(draft)
    }
  } catch {
    find('storage-notice').textContent = storageNotice
  }
}

function makeTicket(trip) {
  requests = 0
  find('receipt').replaceChildren()
  const hero = document.querySelector('#panorama svg').cloneNode(true)
  hero.setAttribute('width', '800')
  hero.setAttribute('height', '443')
  const svg = `<svg width="800" height="880" viewBox="0 0 800 880" xmlns="http://www.w3.org/2000/svg"
    font-family="Arial, Apple SD Gothic Neo, Noto Sans CJK KR, Malgun Gothic, sans-serif" fill="#0b243c">
  <title>파랑해운 하늬도행 승선권 · ${describe(trip)} · 체험용</title>
  <path fill="#fffef8" d="M0 0H800V880H0Z"/>
  ${new XMLSerializer().serializeToString(hero)}
  <text x="52" y="121" fill="#053d78" font-weight="900" font-size="76" letter-spacing="-5">하늬도</text>
  <text x="54" y="162" fill="#053d78" font-size="29" font-family="Georgia,serif" font-style="italic">Hanui Island</text>
  <text x="52" y="515" font-size="29" font-weight="700" fill="#004aa2">파랑해운 승선권</text>
  <text x="746" y="515" font-size="27" text-anchor="end">2027년 5월 8일 (토)</text>
  <g font-size="68" font-weight="700">
    <text x="52" y="613">${trip.time}</text>
    <text x="745" y="613" text-anchor="end">${trip.arrives}</text>
  </g>
  <path fill="none" stroke="#536371" stroke-width="3" d="M315 603h169m-12-12 12 12-12 12"/>
  <text x="400" y="587" text-anchor="middle" font-size="22">40분</text>
  <g font-size="33" font-weight="700">
    <text x="52" y="668">${trip.where}</text>
    <text x="746" y="668" text-anchor="end">하늬도</text>
  </g>
  <path stroke-dasharray="12 8" stroke-width="2" stroke="#9da7ae" d="M0 710h800"/>
  <text x="52" y="776" font-size="28">편도 · 성인 1명</text>
  <text x="746" y="776" font-size="30" text-anchor="end" font-weight="700">18,000원</text>
  <text x="400" y="841" text-anchor="middle" font-size="25" fill="#536371">체험용 · 실제 승선 불가</text>
 </svg>`
  const file = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const old = savedUrl
  savedUrl = URL.createObjectURL(file)
  find('save').href = savedUrl
  find('save').setAttribute('aria-label', '승선권 저장 · ' + describe(trip) + ' · SVG')
  find('save').download = `파랑해운-하늬도-${trip.where.replace(' ', '')}-${trip.time.replace(':', '')}.svg`
  if (old) setTimeout(() => URL.revokeObjectURL(old), 60000)
}

function render(action) {
  const pending = issued !== choice
  for (const x of crossings) {
    find(x.id).checked = x === choice
    find(x.id + '-note').hidden = x !== issued
  }
  find('takes-off').textContent = issued.time
  find('gate').textContent = issued.where
  find('arrives').textContent = issued.arrives
  find('plain').hidden = pending
  find('changes').hidden = !pending
  find('from').textContent = describe(issued)
  find('to').textContent = describe(choice)
  find('discard').disabled = !pending
  find('confirm').disabled = !pending
  find('settled').textContent =
    action === 'apply'
      ? '새 승선권이 발급됐어요.'
      : action === 'discard'
        ? '기존 승선권을 유지했어요.'
        : '다른 배편을 선택해 주세요.'
  find('terms').textContent =
    action === 'apply' ? '이전 승선권 대신 새 승선권을 저장해 주세요.' : '추가 운임과 변경 수수료는 없습니다.'
  find('result').textContent =
    action === 'apply' ? describe(issued) + '로 변경됐어요. 이전 승선권은 사용할 수 없어요.' : ''
  guide.href = 'piers.html?pier=' + choice.id[0] + (byTime ? '&order=table' : '') + (pending ? '&edit=1' : '')
  if (action !== 'load') remember()
  if (!savedUrl || action === 'apply') makeTicket(issued)
}

for (const x of crossings) {
  const row = document.createElement('label')
  row.className = 'sailing'
  row.innerHTML = `<input type="radio" name="crossing" id="${x.id}" autocomplete="off">
 <strong><span class="sr">출항 </span>${x.time}</strong>
 <span class="where"><span>${x.where}</span> <em id="${x.id}-note" hidden>현재</em></span>
 <span class="arrival"><span class="sr">도착 </span>${x.arrives}</span>`
  find('crossings').append(row)
  find(x.id).addEventListener('change', () => {
    choice = x
    render('select')
  })
}
find('save').addEventListener('click', (event) => {
  if (event.defaultPrevented) return
  const message = document.createElement('strong')
  const file = document.createElement('span')
  requests++
  message.textContent =
    '저장 요청' + (requests > 1 ? ' ' + requests + '회' : '') + ' · 다운로드 목록을 확인하세요.'
  file.textContent = find('save').download
  const notice = find('receipt')
  notice.replaceChildren(message, file)
  if (!down.size) notice.scrollIntoView({ block: 'nearest', behavior: 'instant' })
})
find('discard').addEventListener('click', () => {
  choice = issued
  render('discard')
  find(choice.id).focus()
})
find('confirm').addEventListener('click', () => {
  issued = choice
  render('apply')
  const title = find('pass-label')
  title.focus({ preventScroll: true })
  document.querySelector('.stub').scrollIntoView({ block: 'nearest' })
})
// Let native radio keys work, even in engines that don't scroll the new row into view.
const root = document.documentElement
const down = new Set()
let followFrame = 0
let followRow
function stopFollowing() {
  cancelAnimationFrame(followFrame)
  followFrame = 0
  followRow = null
}
function keepInSight(target, box = target) {
  stopFollowing()
  if (down.size) return
  if (root.classList.contains('by-key')) followRow = { target, box }
  followFrame = requestAnimationFrame(() => {
    if (down.size || document.activeElement !== target) return
    const r = box.getBoundingClientRect()
    if (r.top < 4 || r.bottom > innerHeight - 4) box.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  })
}
function followResize() {
  if (followRow && !down.size && document.activeElement === followRow.target) {
    keepInSight(followRow.target, followRow.box)
  }
}
if ('ResizeObserver' in window) new ResizeObserver(followResize).observe(main)
addEventListener('resize', followResize)
document.addEventListener(
  'keydown',
  (e) => {
    stopFollowing()
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) root.classList.add('by-key')
  },
  true
)
document.addEventListener('focusin', (e) => {
  const row = e.target.closest('.sailing')
  if (row && root.classList.contains('by-key')) keepInSight(e.target, row)
})
document.addEventListener(
  'pointerdown',
  (e) => {
    stopFollowing()
    down.add(e.pointerId)
    root.classList.remove('by-key')
  },
  true
)
for (const kind of ['pointerup', 'pointercancel']) {
  document.addEventListener(kind, (e) => down.delete(e.pointerId), true)
}
addEventListener('blur', () => {
  stopFollowing()
  down.clear()
})
addEventListener('wheel', stopFollowing, { passive: true })

// Consume a single return from the map. An unrelated visit should not focus a row.
const resume = ledger + '-map'
guide.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return
  try {
    if (choice !== issued)
      sessionStorage.setItem(resume, JSON.stringify([choice.id, root.classList.contains('by-key')]))
    else sessionStorage.removeItem(resume)
  } catch {}
})
function returnToChoice(event) {
  let saved
  try {
    saved = JSON.parse(sessionStorage.getItem(resume) || 'null')
    sessionStorage.removeItem(resume)
  } catch {
    return
  }
  if (!saved || saved[0] !== choice.id || choice === issued) return
  const previous = performance.getEntriesByType('navigation')[0]?.type
  if (
    !event.persisted &&
    previous !== 'back_forward' &&
    new URL(location.href).searchParams.get('from') !== 'piers'
  )
    return
  root.classList.toggle('by-key', saved[1] === true)
  const radio = find(choice.id)
  radio.focus({ preventScroll: true })
  keepInSight(radio, radio.closest('.sailing'))
}
restore()
render('load')
addEventListener('pageshow', (e) => {
  const old = issued
  if (e.persisted) restore()
  if (old !== issued) makeTicket(issued)
  render('load')
  returnToChoice(e)
})
