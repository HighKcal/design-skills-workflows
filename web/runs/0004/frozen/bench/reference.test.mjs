import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { chromium } from 'playwright'

const load = (section, name, encoding) =>
  readFileSync(new URL('../brief/' + section + '/assets/' + name, import.meta.url), encoding)
function supplied(section, key) {
  const window = {}
  // Only the two reviewed data files included with this input.
  runInNewContext(load(section, 'data.js', 'utf8'), { window }, { timeout: 2000 })
  return structuredClone(window[key])
}
const story = supplied('story', 'story')
const lesson = supplied('objects', 'paperCuts')
const inventory = {
  '36.120.187': '24627.jpg', '46.122.14': '24780.jpg', '46.122.18': '24781.jpg',
  '91.1.752': '25672.jpg', '91.1.755': '25675.jpg', '91.1.804': '25723.jpg'
}

test('distinct invitations and individual credits are keyed to five pictures in order', () => {
  const scenes = story.scenes
  assert.deepEqual(scenes.map(s => [s.id, s.src, s.title, s.credit]), [
    ['sand', 'assets/01.jpg', '빌린 신발', 'Michael Lusk/USFWS'],
    ['gravel', 'assets/02.jpg', '길을 잘못 들다', 'Chelsi Burns/USFWS'],
    ['snow', 'assets/03.jpg', '손을 펴는 자리', 'Craig Hansen/USFWS'],
    ['mink', 'assets/04.jpg', '두 손끝 사이', 'Sandra Uecker/USFWS'],
    ['loon', 'assets/05.jpg', '조금만 더', 'Mike Budd/USFWS']
  ])
  for (const key of ['firstWords', 'walk', 'source', 'body', 'alt']) {
    assert.equal(new Set(scenes.map(s => s[key])).size, 5)
    assert.ok(scenes.every(s => s[key].trim()))
  }
  assert.ok(scenes[1].walk.includes('구불구불한 금') && scenes[3].walk.includes('유리창'))
})
test('same titles are not a stable identifier', () => {
  assert.equal(lesson.photos.length, 6)
  assert.equal(lesson.photos.filter(p => p.title === 'Sword Guard (Tsuba)').length, 4)
  assert.deepEqual(Object.fromEntries(lesson.photos.map(p =>
    [p.number, p.image.replace(/^assets\//, '')])), inventory)
  assert.equal(lesson.source, 'The Metropolitan Museum of Art')
  assert.equal(lesson.license, 'CC0')
})
test('exact supplied JPEG, credited record, source and byte length match', () => {
  for (const task of ['objects', 'story']) {
    const parts = load(task, 'CREDITS.md', 'utf8').split(/^## /m).slice(1)
    const shots = task === 'objects' ? lesson.photos : story.scenes
    assert.equal(parts.length, shots.length)
    for (const p of shots) {
      const name = (p.src || p.image).split('/')[1]
      const record = parts.find(part => part.startsWith(p.number || name))
      assert.ok(record.includes(name))
      assert.ok(record.includes(p.source || '/search/' + name.split('.')[0] + ')'))
      const bytes = load(task, name)
      const match = record.match(/([0-9,]+) bytes\s+(?:- )?SHA-256 .([a-f0-9]{64})/)
      assert.ok(match, name)
      assert.equal(Number(match[1].replaceAll(',', '')), bytes.length)
      assert.equal(match[2], createHash('sha256').update(bytes).digest('hex'))
    }
  }
})

test('decode the actual files and check the raw locations cited in the answer key', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    for (const p of [...story.scenes, ...lesson.photos]) {
      const name = (p.src || p.image).split('/')[1]
      const bytes = load(p.src ? 'story' : 'objects', name)
      const { size, detail } = await page.evaluate(async ({ name, src }) => {
        const im = new Image()
        im.src = src
        await im.decode()
        const canvas = document.createElement('canvas')
        const size = [canvas.width = im.naturalWidth, canvas.height = im.naturalHeight]
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(im, 0, 0)
        const light = (x, y) => ctx.getImageData(x, y, 1, 1).data.slice(0, 3)
          .reduce((sum, v) => sum + v, 0) / 3
        let detail
        if (name === '05.jpg') {
          const span = (x, y, end) => {
            const xs = []
            for (let n = x; n <= end; n++) if (light(n, y) >= 120) xs.push(n)
            return xs.length ? xs.at(-1) - xs[0] + 1 : 0
          }
          detail = [465, 474, 489].map(y => span(751, y, 777))
        }
        if (name === '24781.jpg') {
          detail = [[797, 602], [842, 568], [843, 634], [820, 601]].map(([x, y]) => light(x, y))
        }
        return { size, detail }
      }, { name, src: 'data:image/jpeg;base64,' + bytes.toString('base64') })
      assert.deepEqual(size, [p.width ?? 1200, p.height ?? 1200])
      if (name === '05.jpg') {
        const [short, gap, wide] = detail
        assert.ok(short > 0 && gap === 0 && wide > short * 2)
      }
      if (name === '24781.jpg') {
        assert.ok(detail.slice(0, 3).every(v => v > 140) && detail[3] < 110)
      }
    }
  } finally {
    await browser.close()
  }
})
