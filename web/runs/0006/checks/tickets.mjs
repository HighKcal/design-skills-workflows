// The second festival pair has a data link in one site and a dialog with the plays in the other.
import assert from 'node:assert/strict'

const lamps = {
  ticket: ['rgb(255, 212, 82)', 'rgb(105, 217, 162)', 'rgb(197, 160, 255)'],
  stage: ['rgb(249, 189, 48)', 'rgb(66, 182, 130)', 'rgb(184, 147, 239)']
}
const colors = ['노란색','초록색','보라색']
const header = p => p.departure + ' 출발 · ' + p.route
const light = p => p.meeting.color + ' ' + p.meeting.shape + ' 모양 종이등'
const promise = p => p.meeting.time + ' 정문 ' + light(p) + ' 아래에서 만나요.'
const interval = show => show.start + '–' + show.end
const finish = p => p.shows[2].end + ' ' + p.shows[2].location + '에서 헤어져요.'

export function fileFacts(p, kind) {
  const ticket = kind === 'ticket'
  assert.ok(ticket || kind === 'stage')
  return [
    p.festival + (ticket ? ' · 다래울 그림자 축제' : ' · 다래울 마을 그림자 축제'),
    p.date, p.venue + (ticket ? '' : ' | 무료 입장 · 예약 없음'),
    ticket ? '출발 ' + p.departure + ' · ' + p.route : header(p),
    ticket ? '약속 ' + p.meeting.time + ' · 정문 ' + light(p) + ' 아래' : promise(p),
    ...p.shows.map((s,i) => (i+1) + '. ' + interval(s) + ' ' + s.title +
      (ticket ? ' · ' : ' | ') + s.location + (!ticket && i === 1 ? ' (두 길 함께 관람)' : '')),
    ...ticket ? [finish(p)] : ['공연 사이에는 5분씩 이동해요.', '마지막 공연이 끝나면 ' + p.shows[2].location + '에서 헤어져요.']
  ]
}

export function panelFacts(p, kind) {
  const ticket = kind === 'ticket'
  return {
    title:header(p), color:p.meeting.color, shape:p.meeting.shape,
    meeting:ticket ? [p.meeting.time+' 정문에서 만나요', light(p)+' 아래'] : [promise(p)],
    rows:p.shows.map(s => [interval(s),s.title,s.location]),
    finish:ticket ? finish(p) : null
  }
}

export async function readPanel(page, kind) {
  return page.evaluate(({ticket, colors, lamps}) => {
    function elem(selector) {
      const items = document.querySelectorAll(selector)
      if (items.length !== 1) throw Error('Expected one '+selector)
      return items[0]
    }
    function value(el) {
      const box = el.getBoundingClientRect()
      if (!box.width || !box.height || getComputedStyle(el).visibility !== 'visible') throw Error('Hidden plan element')
      return el.textContent.trim().replace(/\s+/gu,' ')
    }
    let paint, shape
    if (ticket) {
      const use = elem('.lantern use')
      paint = getComputedStyle(use).color
      shape = {'#whale-small':'고래','#crab-small':'꽃게'}[use.getAttribute('href')]
    } else {
      const body = elem('.lantern svg > path[stroke-width="2.3"]')
      paint = getComputedStyle(body).fill
      const path = body.getAttribute('d')
      const eyes = document.querySelectorAll('.lantern circle').length
      if (path && path === elem('#lantern-shape path').getAttribute('d')) {
        if (eyes === 1 && path.startsWith('M33 55')) shape = '고래'
        if (eyes === 2 && path.startsWith('M27 49')) shape = '꽃게'
      }
    }
    value(elem('.lantern svg'))
    const rows = Array.from(elem(ticket ? '#summary ol' : '#schedule').children, (el,i) => {
      const [time, name, place] = [...el.children].map(value)
      return [time, name, !ticket && i === 1 ? place.replace(/\s*함께 관람$/,'') : place]
    })
    return {
      title:value(elem(ticket ? '#summary h3' : '#trip-title')),
      color:colors[lamps.indexOf(paint)] ?? null, shape:shape ?? null,
      meeting:ticket ? [value(elem('.meet strong')),value(elem('.meet p'))] : [value(elem('#meet'))],
      rows, finish:ticket ? value(elem('#summary .finish')) : null
    }
  }, {ticket:kind === 'ticket', colors, lamps:lamps[kind]})
}

export async function tickets(page) {
  const ticket = Boolean(await page.locator('#summary').count())
  const kind = ticket ? 'ticket' : 'stage'
  return {
    kind, save:ticket ? page.getByRole('link',{name:/내 일정 내려받기/}) : page.getByRole('button',{name:/일정 받기/}),
    start:ticket ? page.getByRole('link',{name:'내 일정 만들기',exact:true}) : null,
    radio:(_, value) => page.getByRole('radio', {name:new RegExp('^' + value)}),
    groupNames:['출발 시각', ticket ? '걷고 싶은 길' : '관람길'],
    panel:() => readPanel(page, kind),
    panelFacts:p => panelFacts(p, kind), fileFacts:p => fileFacts(p, kind)
  }
}
