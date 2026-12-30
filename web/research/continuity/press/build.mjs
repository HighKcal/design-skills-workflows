// Rebuild four controlled variants plus the original in work/. The archived site is read only.
import { readFile, writeFile, mkdtemp, mkdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { outputFolder } from '../../browser.mjs'

const source = new URL('../../../runs/0006/after/out/y2/', import.meta.url)
const read = (name, base = import.meta.url) => readFile(new URL(name, base), 'utf8')
const once = (body, marker, value) => {
  if (body.split(marker).length !== 2) throw Error('Unexpected source near ' + marker)
  return body.replace(marker, () => value)
}

export async function build() {
  const root = await mkdtemp(join(await outputFolder('work'), 'press-'))
  const html = await read('index.html', source)
  const app = await read('main.js', source)
  const css = await read('style.css', source)
  const first = await read('pilot.js')
  const script = await read('steady.js')
  const short = await read('short.css')

  // Split this specific stylesheet at its top-level media rules, in cascade order.
  const padded = once(
    once(css, '\nhtml {\n', '\nhtml {\n  scroll-padding-block: 10px;\n'),
    'scroll-padding-block: 10px 110px;',
    'scroll-padding-bottom: calc(110px + env(safe-area-inset-bottom));'
  )
  const [base, sections] = padded.split('\n@media (max-width: 1200px)')
  if (!sections) throw Error('Check layout order')
  const [widths, contrast] = sections.split('@media (forced-colors: active)')
  if (!contrast) throw Error('Check contrast rule')
  const link = '<link rel="stylesheet" href="style.css">'
  const include = '<script src="main.js" defer></script>'

  const sites = {}
  for (const variant of ['original', 'pilot', 'keys', 'steady', 'end']) {
    const dir = join(root, variant)
    await mkdir(dir)
    sites[variant] = dir
    const put = (name, text) => writeFile(join(dir, name), text, { flag: 'wx' })
    if (variant === 'original') {
      await put('index.html', html)
      await put('style.css', css)
      await put('main.js', app)
      continue
    }

    await put('style.css', base)
    const hold = ['steady', 'end'].includes(variant)
    const footer =
      variant === 'end'
        ? once(
            once(short, '"export" "plan"', '"plan" "export"'),
            'margin-top: 20px;',
            'margin-top: 0;\n  border-top: 0;'
          )
        : short
    const layout = `<style${hold ? ' data-layout' : ''}>
@media (max-width: 1200px)${widths}
@media (max-width: 720px) and (max-height: 31rem) {
${footer}}
</style>
<style>
@media (forced-colors: active)${contrast}</style>`
    const page = once(html, link, link + '\n  ' + layout)
    if (variant === 'pilot') {
      const mark = '// Original marbled papers.'
      await put('main.js', once(app, mark, first + '\n' + mark))
      await put('index.html', page)
    } else {
      await put('main.js', app)
      await put('steady.js', script)
      await put('index.html', once(page, include, include + '\n  <script src="steady.js" defer></script>'))
    }
  }
  return { root, sites }
}

if (import.meta.main) {
  const { root } = await build()
  console.log(relative(process.cwd(), root))
}
