'use strict'
const el = id => document.getElementById(id)
const people = Array.from(document.querySelectorAll('.who'))
const buttons = Array.from(document.querySelectorAll('input[name=art]'))
const lines = Array.from(el('proof').querySelectorAll('li'))
const artwork = {
  rally: ['랠리', '줄에 닿기 직전의 연두색 테니스공'],
  spin: ['스핀', '주황 탁구채와 궤적을 그리는 하얀 공'],
  strike: ['스트라이크', '볼링공 양옆으로 흩어지는 핀']
}
const names = ['민서', '하준']
const picks = ['rally', 'spin']
let active = 0
let reverse = false

const comparison = el('compare')
const pairs = comparison && people.map(() => {
  const tile = el('pair').content.firstElementChild.cloneNode(true)
  comparison.querySelector('.pairs').append(tile)
  return tile
})

// The two views already choose a position. Do not overwrite that choice
// with the previous view's scroll distance after the popstate handler runs.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

// Keep the keyboard cue on arrow movement as well as Tab entry.
addEventListener('keydown', () => document.documentElement.classList.add('keys'), true)
addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'), true)

function update(announce = true) {
  const key = picks[active]
  const [title, description] = artwork[key]
  const person = names[active]
  const art = el('art')
  if (art.getAttribute('src') !== key + '.svg') art.src = key + '.svg'
  art.alt = person + ' · ' + title + ', ' + description
  if (comparison) {
    const other = picks[1-active] + '.svg'
    if (el('other').getAttribute('src') !== other) el('other').src = other
    document.querySelector('.court').dataset.design = key
  } else {
    art.hidden = reverse
    el('back').hidden = !reverse
    el('to').textContent = person
    el('face').textContent = reverse ? '앞면 보기' : '뒷면 보기'
    document.querySelector('.desk').dataset.design = key
  }
  el('caption').textContent = person + ' · ' + title
  el('whose').textContent = person

  for (const radio of buttons) radio.checked = radio.value === key
  for (const [i, button] of people.entries()) {
    const id = picks[i]
    const label = artwork[id][0]
    button.querySelector('img').src = id + '.svg'
    button.querySelector('b').textContent = names[i]
    button.querySelector('small').textContent = label
    button.setAttribute('aria-pressed', i === active)
    button.setAttribute('aria-label', names[i] + ', ' + label + ' 엽서 수정')
    if (pairs) {
      const pair = pairs[i]
      pair.dataset.design = id
      pair.querySelector('img').src = id + '.svg'
      pair.querySelector('img').alt = artwork[id][1]
      pair.querySelector('.front b').textContent = label
      pair.querySelector('.front small').textContent = names[i]
      pair.querySelector('.sheet b').textContent = names[i]
      pair.querySelector('.back').id = i === active ? 'back' : 'other-back'
      pair.querySelector('.sheet b').id = i === active ? 'to' : 'other-to'
    }
    const line = lines[i]
    line.querySelector('img').src = id + '.svg'
    line.querySelector('b').textContent = names[i]
    line.querySelector('p').textContent = label
  }
  el('exchange').disabled = picks[0] === picks[1]
  const summary = names.map((n,i) => n + ' ' + artwork[picks[i]][0]).join(', ')
  if (comparison) el('assignments').textContent = summary
  if (announce) {
    el('news').textContent = summary + '. ' + person + '의 ' + (reverse ? '뒷면' : '앞면') + ' 표시 중.'
  }
}
function showFront() {
  reverse = false
  update()
}

people.forEach((button,i) => button.addEventListener('click', () => {
  active = i
  showFront()
}))
buttons.forEach(radio => radio.addEventListener('change', () => {
  picks[active] = radio.value
  showFront()
}))
if (!comparison) el('turn').onclick = () => {
  reverse = !reverse
  update()
}
el('exchange').onclick = () => {
  picks.reverse()
  showFront()
}

const form = el('person-form')
const fields = Array.from(form.querySelectorAll('input'))
const warning = el('warning')
function clearWarning() {
  warning.textContent = ''
  for (const field of fields) {
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-describedby')
  }
}
form.addEventListener('input', clearWarning)
el('about').onclick = () => el('details').showModal()
el('rename').onclick = () => {
  clearWarning()
  fields.forEach((f,i) => { f.value = names[i] })
  el('names').showModal()
  fields[0].select()
}
el('names').querySelector('.close').onclick = () => el('names').close()

// A request for text or emoji presentation can leave exactly the same mark
// on paper. Compare without those two selectors. Keep them in accepted names.
function nickname(value) {
  return value.normalize('NFC').trim().replace(/\s+/gu,' ')
}
function withoutStyle(name) {
  return name.replace(/[\ufe0e\ufe0f]/gu,'')
}
function nameError(name, first) {
  if (!/[\p{Letter}\p{Number}]/u.test(name) || /\p{Control}|\p{Format}/u.test(name))
    return '이름에 글자나 숫자를 넣고 보이지 않는 제어 문자는 지워 주세요.'
  if (Array.from(withoutStyle(name)).length > 8)
    return '이름을 여덟 글자 이내로 줄여 주세요.'
  if (!first) return
  if (name === first) return '두 사람의 이름을 다르게 적어 주세요.'
  if (nickname(withoutStyle(name)) === nickname(withoutStyle(first)))
    return '같은 이름으로 보일 수 있어요. 글자나 숫자를 바꿔 주세요.'
}

form.onsubmit = event => {
  event.preventDefault()
  clearWarning()
  const values = fields.map(f => nickname(f.value))
  for (const [i, name] of values.entries()) {
    const problem = nameError(name, i === 1 ? values[0] : null)
    if (problem) {
      const field = fields[i]
      warning.textContent = problem
      field.setAttribute('aria-invalid','true')
      field.setAttribute('aria-describedby',warning.id)
      field.focus()
      warning.scrollIntoView({block:'nearest'})
      return
    }
  }
  values.forEach((value,i) => { names[i] = value })
  el('names').close()
  update()
}

// There is only one live set. A history entry chooses a view. Neither names
// nor the selected drawings are copied into the address or browser history.
const instance = Date.now().toString(36)
let pending = false

function scene(review, focus = true) {
  pending = false
  el('studio').hidden = review
  el('proof').hidden = !review
  document.title = (review ? '엽서 선택표' : '일요일의 운동장') + ' — 일요인쇄소'
  if (focus) {
    const item = review ? el('receipt') : people[active]
    item.focus({preventScroll:true})
    if (review) scrollTo(0,0)
    else item.scrollIntoView({block:'nearest'})
  }
}

function remember(proof) {
  try {
    history[proof ? 'pushState' : 'replaceState']({instance,proof},'')
    return true
  } catch {
    return false
  }
}

el('view').onclick = () => {
  if (remember(false)) remember(true)
  scene(true)
}
el('return').onclick = () => {
  if (pending) return
  if (history.state?.instance === instance && history.state.proof) {
    pending = true
    history.back()
  } else scene(false)
}
el('printing').onclick = () => window.print()
addEventListener('popstate', event => {
  if (event.state?.instance !== instance) return
  // A modal belongs to the editor. Release its focus before moving
  // to the proof and focusing the receipt heading.
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close()
  update(false)
  scene(event.state.proof)
})
addEventListener('pageshow', () => update(false))
remember(false)
update(false)
scene(false,false)
