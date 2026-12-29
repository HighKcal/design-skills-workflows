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
const comparison = el('compare')
const pairs = people.map(() => {
  const tile = el('pair').content.firstElementChild.cloneNode(true)
  comparison.querySelector('.pairs').append(tile)
  return tile
})

// Keep the keyboard cue on arrow movement as well as Tab entry.
addEventListener('keydown', () => document.documentElement.classList.add('keys'), true)
addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'), true)

// Firefox can leave the first recipient above a short window when Shift+Tab
// lands on the tall swap control. Keep the surrounding pair in view, too.
let keyboardItem = null
function reveal(item) {
  const group = item.closest('.recipients,fieldset,.buy') || item
  const target = group.offsetHeight + 24 <= innerHeight ? group : item
  const box = target.getBoundingClientRect()
  if (box.top < 8 || box.bottom > innerHeight - 8) target.scrollIntoView({block:'nearest'})
}
function followKeyboard() {
  if (keyboardItem && keyboardItem === document.activeElement) reveal(keyboardItem)
}
document.addEventListener('focusin', ({target}) => {
  keyboardItem = document.documentElement.classList.contains('keys') && target.closest('#studio') ? target : null
  if (keyboardItem) requestAnimationFrame(followKeyboard)
})
addEventListener('resize', followKeyboard)
// If the reader scrolls away, a resize should not take them back to a button.
for (const event of ['pointerdown','wheel','touchstart']) {
  addEventListener(event, () => { keyboardItem = null }, {passive:true})
}
addEventListener('keydown', event => {
  const scrolling = ['PageUp','PageDown','Home','End'].includes(event.key) ||
    (!event.target.matches?.('input') && ['ArrowUp','ArrowDown'].includes(event.key))
  if (scrolling) keyboardItem = null
})

function update(announce = true) {
  const key = picks[active]
  const [title, description] = artwork[key]
  const person = names[active]
  const art = el('art')
  if (art.getAttribute('src') !== key + '.svg') art.src = key + '.svg'
  art.alt = person + ' · ' + title + ', ' + description
  const other = picks[1-active] + '.svg'
  if (el('other').getAttribute('src') !== other) el('other').src = other
  document.querySelector('.court').dataset.design = key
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
    const pair = pairs[i]
    pair.dataset.design = id
    pair.querySelector('img').src = id + '.svg'
    pair.querySelector('img').alt = artwork[id][1]
    pair.querySelector('.front b').textContent = label
    pair.querySelector('.front small').textContent = names[i]
    pair.querySelector('.sheet b').textContent = names[i]
    pair.querySelector('.back').id = i === active ? 'back' : 'other-back'
    pair.querySelector('.sheet b').id = i === active ? 'to' : 'other-to'
    const line = lines[i]
    line.querySelector('img').src = id + '.svg'
    line.querySelector('b').textContent = names[i]
    line.querySelector('p').textContent = label
  }
  el('exchange').disabled = picks[0] === picks[1]
  const summary = names.map((n,i) => n + ' ' + artwork[picks[i]][0])
  el('assignments').textContent = summary.join(', ')
  if (announce) {
    el('news').textContent = summary.join(', ') + '. ' + person + '의 앞면 표시 중.'
  }
}
people.forEach((button,i) => button.addEventListener('click', () => {
  active = i
  update()
}))
buttons.forEach(radio => radio.addEventListener('change', () => {
  picks[active] = radio.value
  update()
}))
// Keep both paths close to the current task. The dialog returns to the
// invoking control, including on browsers where a click does not focus it.
let opener
comparison.addEventListener('close', () => {
  if (opener && document.activeElement === opener) reveal(opener)
})
for (const trigger of [el('turn'), el('verify')]) {
  trigger.onclick = () => {
    opener = trigger
    trigger.focus({preventScroll:true})
    comparison.showModal()
    comparison.scrollTop = 0
  }
}
el('exchange').onclick = () => {
  picks.reverse()
  update()
}

const form = el('person-form')
const fields = Array.from(form.querySelectorAll('input'))
el('about').onclick = () => el('details').showModal()
el('rename').onclick = () => {
  el('warning').textContent = ''
  fields.forEach((f,i) => { f.value = names[i] })
  el('names').showModal()
  fields[0].select()
}
el('names').querySelector('.close').onclick = () => el('names').close()
form.onsubmit = event => {
  event.preventDefault()
  const values = fields.map(f => f.value.normalize('NFC').trim().replace(/\s+/gu,' '))
  for (const [i,name] of values.entries()) {
    let problem
    if (!/[\p{Letter}\p{Number}]/u.test(name) || /\p{Control}|\p{Format}/u.test(name))
      problem = '이름에 글자나 숫자를 넣고 보이지 않는 제어 문자는 지워 주세요.'
    else if (Array.from(name).length > 8) problem = '이름을 여덟 글자 이내로 줄여 주세요.'
    else if (i === 1 && name === values[0]) problem = '두 사람의 이름을 다르게 적어 주세요.'
    if (problem) {
      el('warning').textContent = problem
      fields[i].focus()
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
  if (comparison.open) comparison.close()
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
  update(false)
  scene(event.state.proof)
})
addEventListener('pageshow', () => update(false))
remember(false)
update(false)
scene(false,false)
