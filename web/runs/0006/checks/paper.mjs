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
  if (kind === 'tag') data.recap = [p.project,p.session+' · '+p.cut_size]
  return data
}

export function fileFacts(p, kind) {
  const list = kind === 'list' || kind === 'strip'
  assert.ok(list || kind === 'detail' || kind === 'tag')
  if (kind === 'tag') {
    const row = t => t.drawer + ' ' + t.pattern + ' ' + t.sheets + ' sheets'
    return [
      p.studio,'Open studio ' + p.date, 'Session ' + p.session,'Project ' + p.project,
      'Cut size ' + p.cut_size,'PULL LIST BY DRAWER',...p.pull.map(row),
      'Grand total ' + p.grand_total + ' sheets','BENCH DROPS — Walking order from the stairs',
      ...p.drops.flatMap((d,i) => [
        (i+1) + '. ' + d.bench + ' — Tutor ' + d.tutor,
        ...d.items.map(row),'Bench subtotal ' + d.subtotal + ' sheets'
      ])
    ]
  }
  const heading = kind === 'strip' ? 'DRAWER PULLS' : list ? 'PULL LIST BY DRAWER' : 'PULL BY DRAWER'
  const line = t => t.drawer + ' ' + t.pattern + ' — ' + t.sheets + ' sheets'
  return [
    p.studio, 'Open studio · ' + p.date, 'Session: ' + p.session, 'Project: ' + p.project,
    'Cut size: ' + p.cut_size, heading,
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
    const second = kind === 'strip' || kind === 'tag'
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
    // Inspect the actual bitmap behind each swatch. Do not infer it from text
    // or class names. The second pair has a different palette, including purple.
    const colors = new Map()
    async function swatch(row) {
      const el = visible(row.matches('.paper') ? row : q(row, '.sample,.chip,.paper,.swatch'))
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
        const primary = r > Math.max(g,b)+4 ? 'Stone' : g > Math.max(r,b)+4 ? 'Peacock'
          : b > Math.max(r,g)+4 ? 'French curl' : null
        const alternate = g-r > 25 ? 'Peacock' : r-b > 55 ? 'Stone'
          : b-g > 6 && Math.abs(r-b) < 32 ? 'French curl' : null
        colors.set(image, second ? alternate : primary)
      }
      return colors.get(image)
    }
    const pulls = [], drops = []
    for (const row of q(document, '#pulls,#drawers').children) {
      pulls.push([text(row,'.code,.drawer'), text(row,'h3'),
        text(row,'.stock-count b, .qty b, strong'), await swatch(row)])
    }
    for (const row of q(document, '#drops,#benches').children) {
      const items = []
      for (const line of q(row,'ul').children) {
        const pattern = kind === 'strip' ? own(line,'.item') : text(line,'.code + span')
        items.push([text(line,'.code,.drawer'), pattern,
          own(line,'.amount,.qty').replace(/ sheets$/,''), await swatch(line)])
      }
      drops.push({
        n:text(row,'.step,.number,.stop'), bench:own(row,'h3'), tutor:own(row,'.tutor'),
        subtotal:text(row,'.subtotal b,.drop-heading strong,.subtotal .qty,.total strong').replace(/ sheets$/,''),
        items
      })
    }
    const size = text(document, '#size,#cut-size,#projects :checked + .option small,#projects :checked + .choice .cut')
    const total = text(document,'#total,#grand').replace(/ sheets total$/,'')
    const data = {size, total, pulls, drops}
    if (kind === 'detail') {
      // These shortcuts are only shown at some widths. This checks their content, not visibility.
      data.route = q(document,'#route').textContent
      data.active = q(document,'#active').textContent
    }
    if (kind === 'tag') {
      const recap = q(document,'#recap')
      data.recap = [q(recap,'strong').textContent,recap.lastChild.textContent]
    }
    return data
  }, kind)
}

export async function paper(page, pair) {
  const second = pair === 'y2'
  const project = second && await page.locator('select#project').count() ? 'Project' : 'Binding project'
  const combo = page.getByRole('combobox', {name:new RegExp('^'+project+'$', 'i')})
  const list = Boolean(await combo.count())
  const kind = second ? (list ? 'strip' : 'tag') : (list ? 'list' : 'detail')
  const save = page.getByRole(kind === 'tag' ? 'link' : 'button', {name:second ? 'Download TXT' : 'Download plan as TXT'})
  return {
    kind, save, combo:list ? [combo] : [], groupNames:[project,'Session'],
    groupRoles:[list ? 'combobox' : 'group', kind === 'strip' ? 'radiogroup' : 'group'],
    radio:(_, value) => page.getByRole('radio', {name:new RegExp('^' + value)}),
    panel:() => readPanel(page, kind),
    panelFacts:p => panelFacts(p, kind), fileFacts:p => fileFacts(p, kind)
  }
}
