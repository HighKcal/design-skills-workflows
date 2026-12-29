// The first two sites use named radio controls and three list rows.
// Read the checked items, the visible schedule and the lantern independently.
import assert from 'node:assert/strict'

const palettes = {
  mask: ['#ffda54', '#74d292', '#bc95ed'],
  outline: ['#ffda63', '#7bd89e', '#c9a5f5']
}
const colors = ['노란색', '초록색', '보라색']

const header = p => p.departure + ' 출발 · ' + p.route
const meeting = p => p.meeting.time + ' 정문에서 만나요'
const lamp = p => p.meeting.color + ' ' + p.meeting.shape + ' 모양 종이등'
const interval = s => s.start + ' – ' + s.end

export function panelFacts(p, kind) {
  return {
    title: header(p), meeting: meeting(p), light: lamp(p) + ' 아래',
    color: p.meeting.color, shape: p.meeting.shape,
    end: kind === 'mask' ? p.shows[2].end + ' 마지막 공연 자리에서 해산해요.'
      : '한 편에 10분, 다음 자리까지 걸어서 5분이에요. 모래밭에선 두 무리가 함께 보고, 마지막 공연을 본 곳에서 헤어져요.',
    rows: p.shows.map(s => [interval(s), s.title, s.location])
  }
}

export function fileFacts(p, kind) {
  const extra = kind === 'outline'
  assert.ok(extra || kind === 'mask')
  return [
    p.festival + ' · 다래울 마을 그림자 축제', p.date, p.venue,
    ...(extra ? ['예약 없이 무료 입장'] : []),
    '출발 ' + p.departure + ' · ' + p.route,
    '만남 ' + p.meeting.time + (extra ? ' (출발 10분 전)' : '') + ' · 정문 ' + lamp(p) + ' 아래',
    ...p.shows.map((s, i) => (i+1)+'. ' + (extra ? s.start+'–'+s.end : interval(s)) + ' ' + s.title + ' · ' + s.location),
    extra ? '공연 사이에 5분씩 걸어요. 모래밭에서는 두 무리가 같이 봐요.' : '공연 사이 이동은 5분이에요.',
    extra ? '마지막 공연이 끝나면 ' + p.shows[2].location + '에서 헤어져요.' : '마지막 공연이 끝나면 그 자리에서 헤어져요.'
  ]
}

export async function readPanel(page, kind) {
  return page.evaluate(({kind, palette, colors}) => {
    const q = css => {
      const els = document.querySelectorAll(css)
      if (els.length !== 1) throw Error('Expected one ' + css)
      return els[0]
    }
    function text(el) {
      if (el.getBoundingClientRect().width <= 0 || getComputedStyle(el).visibility !== 'visible')
        throw Error('Hidden ' + el.tagName)
      return el.innerText.replace(/\s+/gu, ' ').trim()
    }
    const mask = kind === 'mask'
    const body = q(mask ? '#lamp-form' : '.lamp svg g[fill^="#"]')
    const fill = getComputedStyle(body).fill
    const paletteIndex = palette.findIndex(hex => {
      const rgb = hex.slice(1).match(/../g).map(v => parseInt(v, 16))
      return fill === 'rgb(' + rgb.join(', ') + ')'
    })
    let shape
    if (mask) {
      const href = body.getAttribute('href')
      const whale = getComputedStyle(q('#face-whale')).display !== 'none'
      const crab = getComputedStyle(q('#face-crab')).display !== 'none'
      if (href === q('#mask-form').getAttribute('href') && whale !== crab) {
        if (whale && href === '#whale-lamp') shape = '고래'
        if (crab && href === '#crab-lamp') shape = '꽃게'
      }
    } else {
      const eyes = body.querySelectorAll('circle').length
      if (eyes === 1 && !body.querySelector('ellipse')) shape = '고래'
      if (eyes === 4 && body.querySelector('ellipse')) shape = '꽃게'
    }
    const rows = Array.from(q(mask ? '#shows' : '.stops').children, row => {
      const [time, title, place] = mask ? row.children : row.querySelectorAll('.duration,b,.where')
      return [time, title, place].map(text)
    })
    return {
      title: text(q('.meeting h3')),
      meeting: text(q(mask ? '#gathering' : '.meet-at')),
      light: text(q(mask ? '#marker' : '.lamp-name')),
      end: text(q(mask ? '#finish' : '.tips')),
      color: colors[paletteIndex] ?? null, shape: shape ?? null, rows
    }
  }, {kind, palette: palettes[kind], colors})
}

export async function festival(page) {
  const kind = await page.locator('#mask-form').count() ? 'mask' : 'outline'
  return {
    kind, save: page.locator('#save'), start: page.getByRole('link', {name:'내 일정 고르기'}),
    radio: (_, value) => page.getByRole('radio', {name:new RegExp('^' + value)}),
    groupNames: kind === 'mask' ? ['출발 시각', '어느 길로 갈까요?'] : ['출발 시각', '관람할 길'],
    panel: () => readPanel(page, kind), panelFacts:p => panelFacts(p, kind), fileFacts: p => fileFacts(p, kind)
  }
}
