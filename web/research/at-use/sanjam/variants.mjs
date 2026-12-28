// Keep the two independent submissions intact. Write controls to a new work/ folder.
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { outputFolder } from '../../browser.mjs'

const legendCSS = `
legend {width:100%}
legend small {
  margin-left:auto;color:#6d3926;font:500 14px/1.4 var(--sans);letter-spacing:-.025em
}
@media (max-width:850px) {legend small {font-size:13px}}
`
const position = `
  document.getElementById('wherePlate').textContent = plate.id + ' · 판 서랍 ' + plate.drawer;
  document.getElementById('whereCord').textContent = cord.id + ' · 실 보관함 ' + cord.side;`

function change(source, from, to) {
  assert.equal(source.split(from).length, 2)
  return source.replace(from, () => to)
}

export const conditions = ['plain', 'label', 'place', 'both']
export async function experiment(dir = 'work') {
  const dst = await mkdtemp(join(await outputFolder(dir), 'sanjam-'))
  const source = f => readFile(new URL('bench/' + f, import.meta.url), 'utf8')
  const [markup, program, style] = await Promise.all(['index.html','main.js','style.css'].map(source))
  for (const version of conditions) {
    const path = join(dst, version)
    await mkdir(path)
    let html = markup, js = program, css = style
    if (version === 'label' || version === 'both') {
      html = change(html, '조합 기록 내려받기', '교대 작업표 내려받기')
    }
    if (version === 'place' || version === 'both') {
      for (const [item, id] of [['판화','Plate'], ['실','Cord']]) {
        const s = item + ' 고르기'
        html = change(html, s + '</legend>', s + '<small id="where' + id + '"></small></legend>')
      }
      js = change(js, 'function update() {\n  const [plate,cord]=selection();',
        'function update() {\n  const [plate,cord]=selection();' + position)
      css += legendCSS
    }
    for (const [file, data] of [['index.html',html], ['main.js',js], ['style.css',css]]) {
      await writeFile(join(path, file), data, { flag: 'wx' })
    }
  }
  return relative(process.cwd(), dst)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(await experiment())
}
