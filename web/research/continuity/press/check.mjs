import { join, relative } from 'node:path'
import { writeFile } from 'node:fs/promises'
import { withBrowser } from '../../browser.mjs'
import { build } from './build.mjs'
import { keys, reading } from './keys.mjs'
import { hands } from './hands.mjs'

const { root, sites } = await build()
console.log(relative(process.cwd(), root))
const engines = process.argv.slice(2)
if (!engines.length) engines.push('chromium', 'firefox', 'webkit')
if (new Set(engines).size !== engines.length) throw Error('Repeated browser')
for (const engine of engines)
  await withBrowser(engine, async (b) => {
    console.log(engine, b.version())
    for (const [site, dir] of Object.entries(sites)) {
      const save = async (name, rows) => {
        const misses = rows.filter((r) => r.fail ?? !r.ok)
        await writeFile(
          join(root, [site, engine, name].join('-') + '.json'),
          JSON.stringify(rows, null, 1) + '\n',
          { flag: 'wx' }
        )
        console.log(site, name, misses.length, 'flags in', rows.length)
        if (['steady', 'end'].includes(site) && misses.length) process.exitCode = 1
      }
      if (site !== 'original') await save('hands', await hands(b, engine, site, dir))
      if (site !== 'keys') {
        await save('keys', await keys(b, engine, site, dir, root))
        await save('reading', await reading(b, engine, site, dir))
      }
    }
  })
