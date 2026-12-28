import assert from 'node:assert/strict'
import { choices } from './facts.mjs'

const names = choices('x1')[0]
const rods = choices('x1')[1]
const label = (column, value) => column ? new RegExp(value + '\\s*cm') : value
const inText = (col, text) => {
  const options = col === 0 ? names : rods
  const found = options.filter(v => col ? label(col,v).test(text) : text.includes(v))
  assert.equal(found.length, 1, text)
  return found[0]
}

async function countRows(rows, grouped) {
  const fields = await rows.evaluateAll((nodes, pair) => {
    const text = el => el.innerText.replace(/\s+/g,'')
    return nodes.map(el => (pair ? Array.from(el.children) :
      [el.querySelector('dt'),el.querySelector('dd')]).map(text))
  }, grouped)
  assert.equal(fields.length, 4)
  return ['청록', '주홍', '10cm', '20cm'].map((key, i) => {
    const found = fields.filter(([k]) => k.includes(key))
    assert.equal(found.length, 1, JSON.stringify(fields))
    const value = found[0][1]
    assert.match(value, i < 2 ? /^\d+마리$/ : /^\d+개$/)
    return Number.parseInt(value)
  })
}

// Reference markers are specific to the actual illustrations. Check the eye side
// from the displayed transform, not the order specified by the assembly text.
const drawings = [
  { container:'#patterns', groups:['patterns','sizes'], save:'a.save', counts:'#supplies > div',
    fish:'.school .floating use[href$="-sewn"]', eye:'#14232c', x:80,
    colours:{'#teal-sewn':'청록','#red-sewn':'주홍'}, field:'href', cm:50 },
  { container:'#motifs', groups:['pattern','rod'], save:'a.save', counts:'#tally > div',
    fish:'#hanging use[href="#fish"]', eye:'#1a2627', x:64,
    colours:{'rgb(0, 131, 125)':'청록','rgb(236, 84, 47)':'주홍'}, field:'color', cm:70 },
  { container:'#patterns', groups:['pattern','rod'], save:'button.download', counts:'dl > div',
    fish:'#piece use[href="#fish"]', eye:'#122b40', x:0,
    colours:{'rgb(0, 134, 120)':'청록','rgb(245, 91, 52)':'주홍'},field:'color', cm:70 },
  { container:'#designs', groups:['design','rail'], save:'button.save', counts:'#materials .qty',
    fish:'#hanging use[href="#fish"]', eye:'#163330', x:0, grouped:true,
    colours:{'#078b85':'청록','#ef5c3c':'주홍'},field:'--fabric', cm:70 }
]

function sewnRows(page,spec) {
  return page.locator(spec.fish).evaluateAll((nodes, style) => nodes.map(el => {
    const href = el.getAttribute('href')
    const ref = document.getElementById(href.slice(1))
    const eye = ref.querySelector('circle[fill="' + style.eye + '"]')
    if (!eye) throw Error('Check the visible eye of ' + href)
    const marker = style.field === 'href' ? href : getComputedStyle(el).getPropertyValue(style.field).trim()
    const rgb = style.colours[marker]
    if (!rgb) throw Error('Unknown colour ' + marker)
    const matrix = el.getScreenCTM()
    const point = (x, y) => {
      const position = new DOMPoint(x,y).matrixTransform(matrix)
      return {x:position.x+scrollX,y:position.y+scrollY}
    }
    const centre = point(style.x, eye.cy.baseVal.value)
    const pupil = point(eye.cx.baseVal.value, eye.cy.baseVal.value)
    const r = el.getBoundingClientRect()
    return { colour: rgb, x: centre.x, y: centre.y,
      head: pupil.x < centre.x ? '왼쪽' : pupil.x > centre.x ? '오른쪽' : null,
      box: [r.left+scrollX, r.top+scrollY, r.right+scrollX, r.bottom+scrollY],
      pupil: [pupil.x, pupil.y], radius: eye.r.baseVal.value * Math.hypot(matrix.a,matrix.b) }
  }), spec)
}

export function readFish(rows) {
  assert.ok(rows.length >= 4)
  const fish = rows.toSorted((a,b) => a.x - b.x)
  const y = fish.map(r => r.y)
  const mid = (Math.max(...y) + Math.min(...y)) / 2
  return fish.map((r,i) => {
    const [l,t,right,bottom] = r.box
    assert.ok(l < r.x && r.x < right && t < r.y && r.y < bottom)
    if (i) assert.ok(fish[i-1].x < r.x, 'Two fish in one position')
    assert.ok(r.colour && r.head && r.y !== mid)
    return [r.colour, r.head, r.y < mid ? 10 : 20]
  })
}

export async function curtain(page) {
  const found = []
  for (const item of drawings) {
    const selector = item.container+' input[name="'+item.groups[0]+'"]'
    if (await page.locator(selector).count() === 4) found.push(item)
  }
  assert.equal(found.length,1,'Unknown curtain controls')
  const [spec] = found
  const {groups} = spec
  function labels(col, active = '') {
    const inputs = page.locator('input[name="' + groups[col] + '"]' + active)
    return page.locator('label').filter({has: inputs})
  }
  return {
    initial: ['물수제비', spec.cm],
    option: (col, value) => labels(col).filter({hasText: label(col, value)}),
    control: (col, value) => labels(col).filter({hasText: label(col, value)}).locator('input'),
    read: async () => Promise.all([0,1].map(async col => {
      const selected = labels(col, ':checked')
      assert.equal(await selected.count(), 1)
      assert.ok(await selected.isVisible())
      return inText(col, await selected.innerText())
    })),
    save: page.locator(spec.save+':visible').first(),
    counts: () => countRows(page.locator(spec.counts),!!spec.grouped),
    rows: () => sewnRows(page, spec)
  }
}
