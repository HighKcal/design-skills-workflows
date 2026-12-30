import { join } from 'node:path'
import { settle, visit } from '../../browser.mjs'

const routes = {
  width: [
    [320, 900],
    [320, 240],
    [1440, 240],
    [1440, 900]
  ],
  height: [
    [1440, 240],
    [320, 240],
    [320, 900],
    [1440, 900]
  ],
  phone: [
    [390, 900],
    [390, 420],
    [390, 844],
    [320, 844],
    [320, 240],
    [390, 240],
    [390, 844],
    [1440, 844],
    [1440, 900]
  ],
  reverse: [
    [1440, 420],
    [390, 420],
    [390, 900],
    [1440, 900]
  ],
  boundary: [
    [721, 900],
    [721, 497],
    [720, 497],
    [720, 496],
    [721, 496],
    [1000, 496],
    [1001, 496],
    [1440, 496],
    [1440, 900]
  ]
}
const direct = [
  [320, 240],
  [390, 420],
  [390, 844],
  [640, 360],
  [720, 496],
  [720, 497],
  [721, 320],
  [1000, 332],
  [1001, 306],
  [1440, 280],
  [1440, 900]
]
const next = [
  ['Tab', 'pocket-ledger'],
  ['ArrowDown', 'cloth-journal'],
  ['ArrowDown', 'atlas-case'],
  ['Tab', '09:20'],
  ['ArrowRight', '11:40'],
  ['Tab', 'download'],
  ['Shift+Tab', '11:40'],
  ['Shift+Tab', 'atlas-case']
]
const changes = [
  [next.slice(0, 2), 'cloth-journal'],
  [next.slice(3, 5), '11:40'],
  [next.slice(5, 6), 'download']
]
const asViewport = ([width, height]) => ({ width, height })
const start = [1440, 900]

function survey() {
  const key = document.activeElement
  const el = key.matches('input') ? key.nextElementSibling : key
  const real = key.matches('input') ? key.parentElement : key
  const id = key.value || key.id || key.nodeName
  const layout = el.getBoundingClientRect()
  const zone = document.querySelector('.export')
  const pin = getComputedStyle(zone).position === 'fixed'
  const cap = pin && !zone.contains(key) ? zone.getBoundingClientRect().top : innerHeight
  const css = getComputedStyle(el)
  const pad = Number.parseFloat(css.outlineWidth) + Number.parseFloat(css.outlineOffset)
  const view = Math.min(layout.top, layout.left, cap - layout.bottom, innerWidth - layout.right)
  const outline = css.outlineStyle !== 'none' && pad > 0
  const hits = (x, y) => real.contains(document.elementFromPoint(x, y))
  const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  let readable = true,
    content = []
  for (let node = text.nextNode(); node; node = text.nextNode()) {
    if (!node.data.trim() || node.parentElement.closest('svg')) continue
    const r = document.createRange()
    r.selectNodeContents(node)
    content.push(node.data.trim())
    for (const b of r.getClientRects()) {
      if (b.top < 0 || b.bottom > cap || b.left < 0 || b.right > innerWidth) readable = false
      if (![0.07, 0.5, 0.93].every((f) => hits(b.x + f * b.width, b.y + b.height / 2))) readable = false
    }
  }
  const inside = [0.1, 0.5, 0.9].every((a) =>
    [0.1, 0.5, 0.9].every((b) => hits(layout.x + layout.width * a, layout.y + layout.height * b))
  )
  const chosen = [...document.querySelectorAll('input:checked')].map((e) => e.value)
  return {
    id,
    content,
    chosen,
    pin,
    cap,
    pad,
    outline,
    readable,
    inside,
    view,
    y: scrollY,
    top: layout.top,
    bottom: layout.bottom,
    overflow: document.documentElement.scrollWidth - innerWidth,
    ok:
      view >= pad - 0.05 &&
      outline &&
      readable &&
      inside &&
      content.length > 0 &&
      (id === 'download' || chosen.includes(id))
  }
}

async function point(page, record, rows, out) {
  await settle(page)
  const s = await page.evaluate(survey)
  const fail = s.id !== record.want || !s.ok || s.overflow !== 0
  const row = { ...record, fail, ...s }
  rows.push(row)
  if (
    record.engine === 'chromium' &&
    ((record.route === 'phone' && record.step === 1) ||
      (record.route === '320x240' && [2, 5].includes(record.step)) ||
      (record.route === '1440x900' && record.step === 4) ||
      (record.route === '1001x306' && record.step === 0))
  )
    await page.screenshot({
      path: join(
        out,
        [record.engine, record.site, record.route, record.step, record.want.replace(':', '')].join('-') + '.png'
      )
    })
}

export async function keys(b, engine, site, path, out) {
  const rows = []
  for (const size of direct)
    await visit(b, path, asViewport(size), async (page, issues) => {
      for (const [step, [key, want]] of next.entries()) {
        await page.keyboard.press(key)
        await point(page, { site, engine, route: size.join('x'), size, step, want }, rows, out)
      }
      if (issues.length) throw Error(issues.join(', '))
    })
  await visit(b, path, asViewport(start), async (page, issues) => {
    for (const [keys, want] of changes) {
      for (const [key] of keys) await page.keyboard.press(key)
      for (const [route, sizes] of Object.entries(routes))
        for (const [step, size] of sizes.entries()) {
          await page.setViewportSize(asViewport(size))
          await point(page, { site, engine, route, size, step, want }, rows, out)
        }
    }
    if (issues.length) throw Error(issues.join(', '))
  })
  return rows
}

function inspectPlan() {
  const bar = document.querySelector('.export')
  const bottom = getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().top : innerHeight
  const tokens = (root) => {
    const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    let seen = 0
    for (let text = nodes.nextNode(); text; text = nodes.nextNode()) {
      if (!text.data.trim() || text.parentElement.closest('.visually-hidden')) continue
      const line = document.createRange()
      line.selectNodeContents(text)
      const boxes = [...line.getClientRects()].filter((b) => b.height && b.width)
      if (!boxes.length) return false
      for (const b of boxes) {
        if (b.top < 0 || b.bottom > bottom || b.left < 0 || b.right > innerWidth) return false
        if (
          ![0.06, 0.5, 0.94].every((x) =>
            root.contains(document.elementFromPoint(b.x + b.width * x, b.y + b.height / 2))
          )
        )
          return false
        seen++
      }
    }
    return seen > 0
  }
  const visible = []
  document.querySelectorAll('.tag').forEach((item, i) => {
    if (tokens(item)) visible.push('stock' + i)
  })
  document.querySelectorAll('.bench').forEach((table, i) => {
    if (['h3', '.tutor', '.total'].every((rule) => tokens(table.querySelector(rule)))) visible.push('stop' + i)
    table.querySelectorAll('.stock').forEach((item, j) => {
      if (tokens(item)) visible.push('box' + i + j)
    })
  })
  return {
    visible,
    scrollY,
    bottom,
    end: Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight,
    id: document.activeElement.value,
    choice: [...document.querySelectorAll('input:checked')].map((e) => e.value)
  }
}
async function walk(page, method) {
  const rows = [await page.evaluate(inspectPlan)]
  for (let i = 0; i < 32 && !rows.at(-1).end; i++) {
    const last = rows.at(-1)
    if (method === 'wheel') await page.mouse.wheel(0, Math.round(last.bottom * 0.47))
    else await page.keyboard.press('PageDown')
    await page.evaluate(async (previous) => {
      let consecutive = 0,
        y = previous
      for (let i = 0; i < 70 && consecutive < 5; i++) {
        await new Promise((done) => requestAnimationFrame(done))
        consecutive = scrollY > previous && y === scrollY ? consecutive + 1 : 0
        y = scrollY
      }
    }, last.scrollY)
    const r = await page.evaluate(inspectPlan)
    rows.push(r)
    if (r.scrollY <= last.scrollY) break
  }
  return rows
}
export async function reading(browser, engine, site, path) {
  const data = []
  for (const size of [
    [320, 240],
    [390, 844],
    [1440, 320]
  ])
    await visit(browser, path, asViewport(size), async (page, issues) => {
      const [width, height] = size
      await page.mouse.move(width / 2, height / 2)
      for (const key of ['Tab', 'Tab']) await page.keyboard.press(key)
      await settle(page)
      for (const method of ['page', 'wheel']) {
        const seq = await walk(page, method)
        const same = seq.every((r) => r.id === seq[0].id && r.choice.join() === seq[0].choice.join())
        await page.setViewportSize({ width: width + (width === 320 ? 20 : -20), height })
        await settle(page)
        const resized = await page.evaluate(inspectPlan)
        await page.setViewportSize({ width, height })
        await settle(page)
        const back = await page.evaluate(inspectPlan)
        const held =
          seq.at(-1).visible.includes('box21') && [resized, back].every((item) => item.visible.includes('box21'))
        await page.keyboard.press(method === 'page' ? 'ArrowRight' : 'Space')
        await settle(page)
        const s = await page.evaluate(survey)
        const visible = new Set(seq.flatMap((r) => r.visible)).size
        const ok = seq.at(-1).end && same && s.ok && s.id === '11:40' && held && visible === 12
        const row = { engine, site, size, method, seq, same, resized, back, held, s, visible, ok }
        data.push(row)
      }
      if (issues.length) throw Error(issues.join(', '))
    })
  return data
}
