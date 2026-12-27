// Diagnostic for a settled, local page. No source or artwork changes.
// Hide replaced content while keeping its border, shadow and background paint.
import assert from 'node:assert/strict'
import { settle } from '../browser.mjs'

function layout() {
  const rect = r => [r.x, r.y, r.width, r.height]
  const box = el => [el.localName, ...rect(el.getBoundingClientRect()),
    el.scrollLeft, el.scrollTop, el.scrollWidth, el.scrollHeight]
  const elements = [...document.querySelectorAll('*')]
  const text = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const range = new Range()
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!node.data.trim()) continue
    range.selectNodeContents(node)
    const lines = [...range.getClientRects()].map(rect)
    if (lines.length) text.push([node.data, lines])
  }
  return {
    page: [innerWidth, innerHeight, devicePixelRatio, scrollX, scrollY],
    boxes: elements.map(box), text,
    copy: document.body.innerText,
    values: [...document.querySelectorAll('input,select,textarea')].map(el =>
      [el.value, el.checked ?? null, el.selectedIndex ?? null]),
    images: [...document.images].map(el =>
      [el.currentSrc, el.naturalWidth, el.naturalHeight, el.complete])
  }
}

// Run inside Playwright. A constructed stylesheet does not insert a new DOM node,
// change a subject's inline style, or trigger a new load of a replacement photo.
function prepare(subject, { files, file }) {
  const resolve = path => new URL(path, document.baseURI).href
  const sources = new Set(files.map(resolve))
  const checkURL = url => {
    if (url && !sources.has(url) &&
        (/\.(?:jpe?g|png|webp|avif|gif|jxl)(?:[?#]|$)/i.test(url) ||
         /^(?:blob:|data:image\/(?!svg\+xml))/i.test(url)))
      throw Error('Unregistered raster image')
  }
  const chosen = resolve(file)
  const entries = []
  const visible = el => {
    const r = el.getBoundingClientRect()
    return r.width && r.height && r.left < innerWidth && r.right > 0 &&
      r.top < innerHeight && r.bottom > 0 && getComputedStyle(el).visibility === 'visible'
  }
  const path = el => el.parentElement
    ? path(el.parentElement) + '>:nth-child(' + ([...el.parentElement.children].indexOf(el) + 1) + ')'
    : ':root'
  const urls = value => [...value.matchAll(/url\("([^"]*)"\)/g)].map(m => m[1])
  function add(el, pseudo, names, property, rule) {
    const selector = path(el) + pseudo
    if (document.querySelector(path(el)) !== el) throw Error('Unstable selector')
    entries.push({ el, pseudo, names, selector, property, rule })
  }
  for (const el of document.querySelectorAll('*')) {
    if (visible(el) && (el.shadowRoot || el.matches('iframe,canvas,video,object,embed')))
      throw Error('Check non-DOM imagery separately')
    if (el.matches('svg image,input[type="image"]') && visible(el))
      throw Error('Unsupported image control or SVG')
    if (el instanceof HTMLImageElement && visible(el)) checkURL(el.currentSrc || el.src)
    if (el instanceof HTMLImageElement && sources.has(el.currentSrc || el.src)) {
      if (visible(el) && (!el.complete || !el.naturalWidth))
        throw Error('Visible image did not decode')
      if (el.naturalWidth >= 100000 || el.naturalHeight >= 100000)
        throw Error('Image too large for this displacement')
      add(el, '', [el.currentSrc || el.src], 'object-position', '-100000px -100000px')
    }
    for (const pseudo of ['', '::before', '::after']) {
      const style = getComputedStyle(el, pseudo || null)
      if (pseudo && (style.content === 'none' || style.content === 'normal')) continue
      if ([style.content, style.maskImage, style.borderImageSource, style.listStyleImage]
        .some(v => v && urls(v).some(url => sources.has(url))))
        throw Error('Unsupported photo layer')
      const value = style.backgroundImage
      urls(value).forEach(checkURL)
      const names = urls(value).filter(url => sources.has(url))
      if (!names.length) continue
      if (/image-set\(|cross-fade\(/.test(value)) throw Error('Unsupported background function')
      // Keep the indices of the other layers and all their own size/position rules.
      const cleared = value.replace(/url\("([^"]*)"\)/g, (token, url) =>
        sources.has(url) ? 'none' : token)
      add(el, pseudo, names, 'background-image', cleared)
    }
  }
  const primary = entries.filter(e => e.el === subject && e.names.includes(chosen))
  if (primary.length !== 1 || !visible(subject)) throw Error('Expected one visible target photo')
  if (primary[0].names.length !== 1) throw Error('Cannot isolate the target photo layer')
  const sheet = new CSSStyleSheet()
  const reset = entries.map(e => e.selector + '{transition:none!important}').join('\n')
  const verify = active => {
    for (const e of active) {
      const style = getComputedStyle(e.el, e.pseudo || null)
      if (!e.el.isConnected || (e.property === 'object-position'
        ? style.objectPosition !== e.rule || style.objectFit !== 'none' || style.overflow !== 'clip'
        : urls(style.backgroundImage).some(url => sources.has(url))))
        throw Error('Photo layer was not cleared for ' + e.property + ' at ' + e.selector + ' (' + style.objectPosition + ')')
    }
  }
  const entriesFor = mode => mode === 'all' ? entries : mode === 'one' ? primary : []
  // A cover fit could otherwise paint a very large object. Explicit clipping also
  // keeps background paint stable when WebKit switches away from an opaque JPEG.
  const apply = mode => {
    const active = entriesFor(mode)
    sheet.replaceSync(reset + '\n' + active.map(e =>
      e.selector + '{' + e.property + ':' + e.rule + '!important;' +
        (e.property === 'object-position' ? 'object-fit:none!important;overflow:clip!important;' : '') + '}').join('\n'))
    verify(active)
  }
  const inventory = entries.map(e => ({
    target: primary.includes(e), property: e.property, pseudo: e.pseudo,
    files: e.names.map(url => new URL(url).pathname.split('/').at(-1)),
    rect: ['x', 'y', 'width', 'height'].map(k => e.el.getBoundingClientRect()[k])
  }))
  return {
    start() { document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet] },
    apply, check(mode) { verify(entriesFor(mode)) },
    stop() { document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== sheet) },
    inventory
  }
}

export async function photoExposures(page, { target, file, files, expected, observe }) {
  assert.ok(Array.isArray(files) && files.length && files.includes(file)
    && files.every(f => typeof f === 'string' && f.trim()) && new Set(files).size === files.length)
  assert.equal(await target.count(), 1, 'Specify the single displayed instance')
  assert.ok(expected && typeof expected === 'object' && Object.keys(expected).length)
  const desired = structuredClone(expected)
  await settle(page)
  const geometry = await page.evaluate(layout)
  const same = async () => {
    assert.deepEqual(await observe(page), desired, 'Different subject or selection')
    assert.deepEqual(await page.evaluate(layout), geometry, 'Layout or text drift')
  }
  const snap = async () => {
    await settle(page)
    await same()
    const png = await page.screenshot({ caret: 'hide' })
    await same()
    return png
  }
  const original = await snap()
  const control = await target.evaluateHandle(prepare, { file, files })
  try {
    const inventory = await control.evaluate(c => c.inventory)
    await control.evaluate(c => c.start())
    let single, masked
    try {
      const capture = async mode => {
        await control.evaluate((c, m) => c.apply(m), mode)
        const png = await snap()
        await control.evaluate((c, m) => c.check(m), mode)
        return png
      }
      single = await capture('one')
      masked = await capture('all')
      assert.ok(!masked.equals(original) && (await snap()).equals(masked),
        'Unstable or unchanged mask')
      await control.evaluate(c => c.apply('reset'))
      await settle(page)
    } finally {
      await control.evaluate(c => c.stop())
    }
    assert.ok((await snap()).equals(original), 'Original scene was not restored')
    assert.ok(!single.equals(original), 'Target does not contribute visible pixels')
    return { original, masked, inventory }
  } finally {
    await control.dispose()
  }
}
