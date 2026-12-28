import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { kind, lookup } from './facts.mjs'

export const digest = bytes => createHash('sha256').update(bytes).digest('hex')

// Specific readers for the layouts actually found in this experiment. They do not
// prescribe UI copy, filenames or syntax to a future implementation.
export function curtainNote(raw) {
  const lines = raw.split(/\r?\n/).filter(s => s.trim()).map(s => s.replace(/\s+/g, ''))
  const slots = lines.filter(s => /^\d+번/.test(s))
  assert.ok(slots.length && slots.length <= 8)
  const start = lines.indexOf(slots[0])
  assert.deepEqual(lines.slice(start,start+slots.length), slots)
  const tail = lines.slice(start+slots.length)
  const intro = lines.slice(0,start).join('\n')
  if (tail.length === 0) {
    assert.match(intro, /길에서창을바라볼때맨?왼쪽부터오른쪽끝까지/)
  } else if (tail.length === 1) {
    assert.deepEqual(tail,['고리마다끈을하나씩걸고,양면물고기를뒤집어머리방향을맞춘뒤한마리씩달아주세요.'])
    assert.match(intro,/길에서창을바라본모습이기준입니다\./)
    assert.match(intro,/\[왼쪽부터오른쪽끝까지다는순서\]$/)
  } else {
    assert.deepEqual(tail,['고리마다끈하나와물고기한마리를달아요.','물고기는양면이니머리방향에맞춰뒤집어주세요.'])
    assert.match(intro,/보는쪽:길에서창을바라본모습/)
    assert.match(intro,/왼쪽첫자리부터오른쪽끝까지$/)
  }
  const names = raw.match(/물수제비|물장구|윤슬|여울/g)
  assert.equal(names?.length, 1, 'Select one pattern')
  const lengths = new Set(Array.from(intro.matchAll(/(?<!\d)(50|70|90)cm/g), m => Number(m[1])))
  assert.equal(lengths.size, 1, 'Select one rod')
  const [rod] = lengths
  assert.match(intro, new RegExp('봉(?:길이:?)?' + rod + 'cm(?:1개)?\\(고리' + slots.length + '개\\)'))
  const counts = ['청록', '주홍', '10cm', '20cm'].map((field, i) => {
    const exp = new RegExp(field + (i < 2 ? '(?:물고기)?(\\d+)마리' : '(?:끈)?(\\d+)개'), 'g')
    const values = [...intro.matchAll(exp)].map(m => Number(m[1]))
    assert.equal(values.length, 1, 'Count for ' + field)
    return values[0]
  })
  const fish = slots.map((slot, i) => {
    const m = /^(\d+)번(청록|주홍)(?:물고기)?\/머리(왼쪽|오른쪽)\/끈(10|20)cm$/.exec(slot)
    assert.ok(m, slot)
    assert.equal(Number(m[1]), i+1)
    return [m[2], m[3], Number(m[4])]
  })
  return { key: [names[0],rod], counts, fish }
}

export function pressNote(raw) {
  const text = raw.toLowerCase().replace(/\s+/g,' ').trim()
  const extract = re => {
    const matches = [...text.matchAll(re)]
    assert.equal(matches.length,1,String(re))
    return matches[0][1]
  }
  const name = extract(/\b(f\d\d)\b/g).toUpperCase()
  assert.match(text,/finished (?:(?:size:|lid) 200 mm wide x 140 mm high|width 200 mm \| finished height 140 mm)/)
  assert.match(text,/hinge at the top(?: along the 200 mm edge)?\. catch at the bottom/)
  const layup = text.includes('lay-up ')
  const first = extract(layup ? /place leaf 1 face up as traced on the (left|right)\./g :
    /leaf 1:? on the (left|right), face up as traced/g)
  const face = text.includes('layout (viewed from the face)')
  const edge = extract(face ? /join its (left|right) long edge at the centre seam/g :
    /join the (left|right) long edge of leaf 1 at the centre seam/g)
  const second = extract(layup ?
    /lay leaf 2 on the (left|right) as the mirror image of leaf 1 across the seam/g : face ?
    /leaf 2 on the (left|right)\. flip it over the seam to mirror leaf 1 from left to right/g :
    /leaf 2:? on the (left|right)(?:, reflected| as a left-to-right reflection of leaf 1) across that seam/g)
  assert.notEqual(first,second)
  const depth = extract(face ? /down from hinge to each knot centre: (\d+) mm/g :
    /hinge (?:down to both|to) knot centres(?:, measured down|:)? (\d+) mm/g)
  const knots = extract(/between knot centres:? (\d+) mm/g)
  const band = extract(/between band centres(?: at mid-height(?: \(70 mm down\):)?)? (\d+) mm/g)
  assert.match(text,/band centres at (?:mid-height \(70 mm down\)|half-height, 70 mm below the hinge)|band centres at mid-height \d+ mm measure the bands 70 mm down from the hinge/)
  return { key:[name,edge], first, checks:[depth,knots,band].map(Number) }
}

export function validateReceipt(pair, key, packet) {
  const fact = lookup(pair,key)
  assert.match(packet.name, /\.txt$/i)
  const raw = new TextDecoder('utf-8', {fatal:true}).decode(packet.bytes)
  assert.ok(raw.trim().length > 0)
  if (kind(pair) === 'x') {
    const { counts, fish } = fact
    assert.deepEqual(curtainNote(raw), {key, counts, fish})
  } else {
    const { first, checks } = fact
    assert.deepEqual(pressNote(raw), {key,first,checks})
  }
  return { key, bytes: packet.bytes.length, sha256: digest(packet.bytes) }
}

export async function receive(tracker, action) {
  const files = await tracker.during(action)
  assert.equal(files.length, 1, 'Expected a single receipt')
  return files[0]
}
