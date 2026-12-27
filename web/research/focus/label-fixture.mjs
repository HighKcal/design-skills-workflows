// A self-contained test without remote assets or machine-specific fonts.
import { pathToFileURL } from 'node:url'
import { withBrowser, settle } from '../browser.mjs'
import { audit } from '../signals.mjs'
import { nameSamples } from './names.mjs'

export const fixtures = [
  ['separated', '<i>01</i><span>빌린 신발</span>', '01 빌린 신발'],
  ['literal', '<i>01</i> <span>빌린 신발</span>', '01 빌린 신발'],
  ['stack', '<i>01</i><span>빌린 신발</span>', '01 빌린 신발'],
  ['omitted', '원문 보기', '촬영자와 출처'],
  ['prefix', '원문 보기', '원문 보기 · 촬영자와 출처'],
  ['reversed', '원문 보기', '보기 원문'],
  ['scale', '1×', 'Reset zoom'],
  ['both', '1×', '1× Reset zoom'],
  ['native', '처음으로', null]
]

export async function measureLabels(page) {
  await page.setContent(`<!doctype html><html lang="ko"><title>이름 확인</title>
    <style>button{display:block;color:#111;background:white;font:20px sans-serif;padding:6px;margin:10px}
    i{font-style:normal} #separated i{margin-right:.4em} #stack i{display:block}</style>
    <main><h1>사진 구경</h1>${fixtures.map(([id, text, name]) =>
      '<button id="' + id + '"' + (name ? ' aria-label="' + name + '"' : '') + '>' + text + '</button>').join('')}</main></html>`)
  await settle(page)
  const labels = await nameSamples(page, fixtures.map(([id]) => '#' + id))
  const { engine, violations, incomplete } = await audit(page)
  const targets = rows => rows.find(v => v.id === 'label-content-name-mismatch')?.targets.flat() ?? []
  return { engine, labels, violations: targets(violations), incomplete: targets(incomplete) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await withBrowser('chromium', async browser => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    const data = await measureLabels(page)
    console.log(JSON.stringify({ browser: browser.version(), ...data }, null, 2))
  })
}
