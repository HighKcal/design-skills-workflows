// Experiments use fresh disposable copies. The closed run has no write mode.
import assert from 'node:assert/strict'
import {mkdtemp, readdir, readFile, realpath, writeFile} from 'node:fs/promises'
import {join, relative, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {outputFolder} from '../../../research/browser.mjs'
import {sides, pairs} from '../checks/facts.mjs'
import {digest} from '../checks/receipts.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
export const sites = sides.flatMap(side => pairs.map(pair => side[0]+pair))
const files = ['index.html','main.js','style.css']

export function original(site) {
  assert.ok(sites.includes(site))
  return join(root,site[0]==='a' ? 'after' : 'before','out',site.slice(1))
}

async function read(dir,names=files) {
  const data = {}
  for (const name of names) {
    const path = join(dir, name)
    assert.equal(await realpath(path), path)
    data[name] = await readFile(path,'utf8')
  }
  return data
}

export async function confirmCopy(folder,site,variant,edit) {
  const expected = await read(original(site))
  edit(expected,site)
  const path = join(folder,'copies',site,variant)
  assert.deepEqual((await readdir(path)).sort(),Object.keys(expected).sort())
  assert.deepEqual(await read(path,Object.keys(expected)),expected)
}

export async function inventory() {
  const hashes = {}
  for (const site of sites) {
    const dir = original(site)
    assert.deepEqual((await readdir(dir)).sort(),files)
    for (const [name,body] of Object.entries(await read(dir))) hashes[site+'/'+name] = digest(body)
  }
  return hashes
}

export async function workspace(name) {
  assert.equal(resolve('runs/0005'),resolve(root))
  assert.match(name, /^[a-z]+$/)
  const folder = await mkdtemp(join(await outputFolder('work/0005'),name+'-'))
  console.log('Results',relative(process.cwd(),folder))
  const baseline = await inventory()
  async function make(site, variant, edit) {
    const data = await read(original(site))
    assert.match(variant,/^[a-z]+$/)
    const target = await outputFolder(join(folder,'copies',site,variant))
    edit(data,site)
    for (const [name,body] of Object.entries(data)) {
      assert.match(name,/^[a-z]+\.(?:js|html|css)$/)
      await writeFile(join(target,name),body,{flag:'wx'})
    }
    return target
  }
  async function finish(result) {
    assert.deepEqual(await inventory(), baseline)
    await writeFile(join(folder,'results.json'), JSON.stringify({baseline,...result},null,2)+'\n',{flag:'wx'})
  }
  return {folder,make,finish}
}
