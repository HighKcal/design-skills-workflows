// Run from web/. Keep example.html next to this script.
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { relative } from 'node:path'
import { withBrowser, settle, outputFolder } from '../../browser.mjs'
const html = await readFile(new URL('./example.html', import.meta.url), 'utf8')
const options = { viewport: { width: 400, height: 440 }, locale: 'ko-KR', deviceScaleFactor: 1 }
const log = process.argv.includes('--events')
const base = await outputFolder('work/continuity/picker')
const folder = await mkdtemp(base + (log ? '/events-' : '/screens-'))
const playwright = createRequire(import.meta.url)('playwright/package.json').version
console.log(relative(process.cwd(),folder))

function routes(name) {
  // Coordinates read from page screenshots. Only Chromium showed the pop-up.
  const open = [356, 151], second = [62, 225], third = [62, 262], preview = [200, 207]
  return {
    pointer: [open, 'wait', second],
    second: [open, second],
    afterDown: [open, 'ArrowDown', second],
    third: [open, third],
    gapSecond: [open, second],
    gapThird: [open, third],
    direct: [second],
    hover: [open, 'move', 'wait', second],
    silent: [open, 'wait', second],
    list: [[62, name === 'webkit' ? 165 : 187], [200, 290]],
    keys: ['Tab', 'ArrowDown', 'Tab', 'Enter'],
    mixed: [open, 'ArrowDown', 'Enter', preview],
    cancel: [open, 'ArrowDown', 'Escape', preview]
  }
}

function collectEvents() {
  const field = document.querySelector('select')
  const events = []
  for (const type of ['pointerdown', 'click', 'input', 'change', 'keydown']) {
    document.addEventListener(type, event => {
      events.push({
        type, target: event.target.localName, key: event.key,
        x: event.clientX, y: event.clientY, value: field.value
      })
    }, true)
  }
  window.readStep = () => ({
    events: events.splice(0), value: field.value,
    matchesOpen: CSS.supports('selector(:open)') ? field.matches(':open') : null,
    focus: document.activeElement.localName, result: document.querySelector('output').textContent
  })
}

async function trial(browser, name, route, steps) {
  const page = await browser.newPage(options)
  const report = []
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    await page.setContent(html)
    if (route === 'list') await page.evaluate(() => { document.querySelector('select').size = 3 })
    if (route.startsWith('gap')) await page.addStyleTag({ content: 'button { margin-top: 68px }' })
    if (log) await page.evaluate(collectEvents)
    for (const [index, step] of ['start', ...steps].entries()) {
      if (Array.isArray(step)) await page.mouse.click(...step)
      else if (step === 'move') await page.mouse.move(62, 225, { steps: 10 })
      else if (step === 'wait') await page.waitForTimeout(500)
      else if (step !== 'start') await page.keyboard.press(step)
      await settle(page)
      if (route !== 'silent' || index === steps.length)
        await page.screenshot({ path: folder + '/' + name + '-' + route + '-' + index + '.png' })
      if (log) report.push({ step, ...await page.evaluate(() => window.readStep()) })
    }
    if (errors.length) throw new Error(errors.join('\n'))
    return report
  } finally {
    await page.close()
  }
}

for (const name of ['chromium', 'firefox', 'webkit']) {
  await withBrowser(name, async browser => {
    const report = { playwright, name, version: browser.version(), options, routes: {} }
    for (const [route, steps] of Object.entries(routes(name)))
      report.routes[route] = await trial(browser, name, route, steps)
    if (log) await writeFile(folder + '/' + name + '.json', JSON.stringify(report, null, 2) + '\n')
  })
}
