// Strict comparison for equal scenes. The general feedback page permits unequal galleries.
import { readdir, readFile, realpath } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkRegistered } from './review-screens.mjs'
import { withBrowser } from './browser.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const imageFile = /\.(?:png|jpe?g|webp)$/i

async function names(dir) {
  if (!resolve(dir).startsWith(root) || await realpath(dir) !== resolve(dir))
    throw new Error('Use actual view folders inside web/')
  const result = []
  async function walk(path) {
    for (const file of await readdir(join(dir,path), {withFileTypes:true})) {
      const name = join(path,file.name)
      if (file.isDirectory()) await walk(name)
      else if (file.isFile() && imageFile.test(name)) result.push(name)
      else throw new Error('Unexpected file in views: ' + name)
    }
  }
  await walk('')
  return result.sort()
}

async function dimensions(page, dir, name) {
  const bytes = await readFile(join(dir,name))
  const type = name.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg')
  return page.evaluate(async src => {
    const img = new Image()
    img.src = src
    await img.decode()
    return [img.naturalWidth, img.naturalHeight]
  }, 'data:image/' + type + ';base64,' + bytes.toString('base64'))
    .catch(() => { throw new Error('Cannot decode ' + name) })
}

export async function checkViews(browser, left, right) {
  const a = await names(left)
  const b = await names(right)
  if (!a.length || JSON.stringify(a) !== JSON.stringify(b))
    throw new Error('Scene names must match. Left ' + a.join(', ') + ' / Right ' + b.join(', '))
  const page = await browser.newPage()
  const scenes = []
  try {
    for (const name of a) {
      const first = await dimensions(page,left,name)
      const second = await dimensions(page,right,name)
      if (first.join() !== second.join())
        throw new Error(name + ' viewport mismatch ' + first.join('×') + ' / ' + second.join('×'))
      scenes.push([name, ...first])
    }
    return scenes
  } finally { await page.close() }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [run] = process.argv.slice(2)
  if (!/^(?:runs\/\d+|work\/replays\/\d{4,}-[a-z0-9_-]{8})$/.test(run)) throw new Error('Usage: check-views.mjs runs/NNNN')
  await withBrowser('chromium', async browser => {
    const pairs = await checkViews(browser,join(run,'before/views'),join(run,'after/views'))
    await checkRegistered(run,pairs)
    for (const [name,w,h] of pairs) console.log(name,w+'×'+h)
  })
}
