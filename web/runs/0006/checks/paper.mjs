// Bench identities and individual quantities are necessary even when totals are unchanged.
import assert from 'node:assert/strict'

function item(row) {
  return [row.drawer, row.pattern, String(row.sheets), row.pattern]
}

export function panelFacts(p, kind) {
  const data = {size:p.cut_size, total:String(p.grand_total), pulls:p.pull.map(item),
    drops:p.drops.map((d, i) => ({
      n:String(i+1), bench:d.bench, tutor:d.tutor, items:d.items.map(item), subtotal:String(d.subtotal)
    }))}
  if (kind === 'detail') {
    data.route = p.drops.map(d => d.tutor).join(' → ')
    data.active = p.project + ' · ' + p.session
  }
  return data
}

export function fileFacts(p, kind) {
  const list = kind === 'list'
  assert.ok(list || kind === 'detail')
  const line = t => t.drawer + ' ' + t.pattern + ' — ' + t.sheets + ' sheets'
  return [
    p.studio, 'Open studio · ' + p.date, 'Session: ' + p.session, 'Project: ' + p.project,
    'Cut size: ' + p.cut_size, list ? 'PULL LIST BY DRAWER' : 'PULL BY DRAWER',
    ...p.pull.map(line), 'Grand total: ' + p.grand_total + ' sheets',
    list ? 'BENCH DROPS · Walking order from the stairs' : 'BENCH DROPS — walking order from the stairs',
    ...p.drops.flatMap((d,i) => [
      (i+1) + '. ' + d.bench + ' — ' + (list ? 'Tutor: ' : '') + d.tutor,
      ...d.items.map(line), 'Subtotal: ' + d.subtotal + ' sheets'
    ])
  ]
}

export async function readPanel(page, kind) {
  return page.evaluate(async kind => {
    const list = kind === 'list'
    const q = (el, selector) => {
      const items = el.querySelectorAll(selector)
      if (items.length !== 1) throw Error('Expected one ' + selector)
      return items[0]
    }
    const visible = el => {
      const box = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      if (!box.width || !box.height || style.visibility !== 'visible' || !Number(style.opacity))
        throw Error('Hidden ' + el.localName + ' ' + el.className)
      return el
    }
    const text = (el, selector) => visible(q(el, selector)).textContent.trim()
    const own = (el, selector) => [...visible(q(el, selector)).childNodes]
      .filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.nodeValue).join('').trim()
    // In these two sites, the three patterns are green, red and blue. Inspect the
    // actual bitmap behind each swatch. Do not infer it from text or class names.
    const colors = new Map()
    async function swatch(row) {
      const el = visible(q(row, '.sample,.chip,.paper'))
      const image = getComputedStyle(el).backgroundImage
      if (!colors.has(image)) {
        const src = image.match(/^url\(["']?(data:image\/(?:png|jpeg);base64,[a-zA-Z\d+/=]+)["']?\)$/)?.[1]
        if (!src) throw Error('No local pattern')
        const img = new Image()
        img.src = src
        await img.decode()
        const c = document.createElement('canvas')
        const width = c.width = 60, height = c.height = 40
        const ctx = c.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        const pixels = ctx.getImageData(0, 0, width, height).data
        const sums = [0,0,0]
        for (let i=0; i<pixels.length; i+=4) {
          for (let k=0; k<3; k++) sums[k] += pixels[i+k]
        }
        const [r,g,b] = sums.map(v => v / width / height)
        const tag = r > Math.max(g,b)+4 ? 'Stone' : g > Math.max(r,b)+4 ? 'Peacock'
          : b > Math.max(r,g)+4 ? 'French curl' : null
        colors.set(image, tag)
      }
      return colors.get(image)
    }
    const pulls = [], drops = []
    for (const row of q(document, '#pulls').children) {
      pulls.push([text(row,'.code'), text(row,'h3'), text(row, list ? '.stock-count b' : 'strong'), await swatch(row)])
    }
    for (const row of q(document, '#drops').children) {
      const items = []
      for (const line of q(row, 'ul').children) {
        items.push([text(line,'.code'), text(line,'.code + span'),
          own(line,'.amount').replace(/ sheets$/,''), await swatch(line)])
      }
      drops.push({
        n:text(row, list ? '.step' : '.number'), bench:own(row,'h3'), tutor:own(row,'.tutor'),
        subtotal:text(row,list ? '.subtotal b' : '.drop-heading strong').replace(/ sheets$/,''),
        items
      })
    }
    const size = text(document, list ? '#size' : '#projects :checked + .option small')
    const total = text(document, '#total').replace(/ sheets total$/,'')
    const data = {size, total, pulls, drops}
    if (!list) {
      // These shortcuts are only shown at some widths. This checks their content, not visibility.
      data.route = q(document,'#route').textContent
      data.active = q(document,'#active').textContent
    }
    return data
  }, kind)
}

export async function paper(page) {
  const combo = page.getByRole('combobox', {name:/^Binding project$/i})
  const list = Boolean(await combo.count())
  const kind = list ? 'list' : 'detail'
  return {
    kind, save:page.getByRole('button', {name:'Download plan as TXT'}),
    combo:list ? [combo] : [], groupNames:['Binding project','Session'],
    radio:(_, value) => page.getByRole('radio', {name:new RegExp('^' + value)}),
    panel:() => readPanel(page, kind),
    panelFacts:p => panelFacts(p, kind), fileFacts:p => fileFacts(p, kind)
  }
}
