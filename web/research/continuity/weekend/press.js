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
  art.hidden = reverse
  el('back').hidden = !reverse
  el('to').textContent = person
  el('turn').querySelector('span').textContent = reverse ? '앞면 보기' : '뒷면 보기'
  document.querySelector('.desk').dataset.design = key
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
    const line = lines[i]
    line.querySelector('img').src = id + '.svg'
    line.querySelector('b').textContent = names[i]
    line.querySelector('p').textContent = label
  }
  el('exchange').disabled = picks[0] === picks[1]
  if (announce) {
    const pairs = names.map((n,i) => n + ' ' + artwork[picks[i]][0])
    el('news').textContent = pairs.join(', ') + '. ' + person + '의 ' + (reverse ? '뒷면' : '앞면') + ' 표시 중.'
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
el('turn').onclick = () => {
  reverse = !reverse
  update()
}
el('exchange').onclick = () => {
  picks.reverse()
  showFront()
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
