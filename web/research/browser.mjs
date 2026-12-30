// A temporary origin per site gives each run its own storage and a working Back button.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdir, readFile, realpath, stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'

const root = fileURLToPath(new URL('../', import.meta.url))
const engines = { chromium, firefox, webkit }
const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2'
}

export const screens = [
  {width: 1440, height: 900}, {width: 390, height: 844},
  {width: 768, height: 900}, {width: 320, height: 640}
]

// Walk one component at a time so a link cannot redirect even directory creation.
export async function outputFolder(dir) {
  const dest = resolve(dir)
  if (!dest.startsWith(root)) throw new Error('Use a dedicated output folder in web/')
  let cursor = root.slice(0,-1)
  for (const part of dest.slice(root.length).split(sep)) {
    cursor += sep + part
    try { await mkdir(cursor) } catch (error) { if (error.code !== 'EEXIST') throw error }
    if (await realpath(cursor) !== cursor || !(await stat(cursor)).isDirectory())
      throw new Error('Unexpected output path')
  }
  return dest
}

async function serve(dir) {
  const folder = resolve(dir)
  if (!folder.startsWith(root) || await realpath(folder) !== folder)
    throw new Error('Use a real, dedicated site folder in web/')
  if (!(await stat(folder + '/index.html')).isFile()) throw new Error('Missing index.html')
  const server = createServer(async (req, res) => {
    try {
      const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      const file = resolve(folder, name === '/' ? 'index.html' : '.' + name)
      const mime = types[extname(file)]
      if (!mime || !file.startsWith(folder + sep) || await realpath(file) !== file) throw Error()
      const body = await readFile(file)
      res.writeHead(200, {'content-type': mime, 'cache-control': 'no-store'}).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return { origin: 'http://127.0.0.1:' + server.address().port, server }
}

export async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].filter(el => el.loading !== 'lazy')
      .map(el => el.decode().catch(() => {})))
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))
  })
}

export async function withBrowser(name, use) {
  if (!Object.hasOwn(engines, name)) throw new Error('Unknown browser ' + name)
  const browser = await engines[name].launch()
  try { return await use(browser) }
  finally { await browser.close() }
}

export async function visit(browser, dir, viewport, use, options = {}, prepare) {
  // Select a variant on the first navigation, before any script from this site has run.
  const { entryQuery, ...contextOptions } = options
  const search = new URLSearchParams(entryQuery).toString()
  const { server, origin } = await serve(dir)
  let context
  try {
    context = await browser.newContext({
      viewport, deviceScaleFactor: 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul',
      colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: 'block',
      ...contextOptions
    })
    const problems = []
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === origin) return route.continue()
      problems.push('External request ' + url.hostname)
      return route.abort()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(4000)
    page.on('pageerror', error => problems.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400 && !response.url().endsWith('/favicon.ico'))
        problems.push(response.status() + ' ' + new URL(response.url()).pathname)
    })
    if(prepare)await prepare(page)
    await page.goto(origin + '/' + (search ? '?' + search : ''))
    await settle(page)
    return await use(page, problems)
  } finally {
    try { await context?.close() } finally { server.closeAllConnections(); server.close() }
  }
}
