import assert from 'node:assert/strict'
import test from 'node:test'
import { cases } from './facts.mjs'
import { validateReceipt } from './receipts.mjs'

function example({key: [name,cm], fish, counts:[teal,red,short,long]}) {
  return [
    '무늬 ' + name, '봉 길이 ' + cm + 'cm (고리 ' + fish.length + '개)',
    '청록 ' + teal + '마리 / 주홍 ' + red + '마리',
    '10cm ' + short + '개 / 20cm ' + long + '개',
    '길에서 창을 바라볼 때 맨 왼쪽부터 오른쪽 끝까지',
    ...fish.map(([colour,head,length],i) => (i+1) + '번 ' + colour + ' / 머리 ' + head + ' / 끈 ' + length + 'cm')
  ].join('\n')
}

test('check identifiers, order and every meaning, even when byte lengths and totals match', () => {
  for (const obj of cases.x) {
    const run = bytes => validateReceipt('x1', obj.key, { name: '가상.txt', bytes: Buffer.from(bytes) })
    const good = example(obj)
    assert.equal(run(good).bytes, Buffer.byteLength(good))
    assert.deepEqual(run(good.replace('맨 왼쪽', '왼쪽')).key, obj.key)
    const wrong = good.replace(/머리 (왼쪽|오른쪽)/g, (_, side) =>
      side === '왼쪽' ? '머리 오른쪽' : '머리 왼쪽')
    for (const other of [
      good.replace('1번','2번'), good.replace('맨 왼쪽','맨 오른쪽'),
      good.replace(/청록 \d+마리/, '청록 0마리'), good.replace(/10cm \d+개/, '10cm 0개'),
      good.replace('머리 왼쪽', '머리 오른쪽'), good.replace('끈 10cm', '끈 20cm'),
      good.replace('1번','1번 ?'), good + '\n' + good, good.slice(0,good.lastIndexOf('\n')), wrong
    ]) assert.throws(() => run(other), obj.key.join(' '))
    assert.throws(() => run([0xff,0xfe]))
  }
  const a = cases.x[1], b = cases.x[4]
  assert.deepEqual(a.counts,b.counts)
  const changed = example({...a,fish:b.fish})
  assert.equal(Buffer.byteLength(changed),Buffer.byteLength(example(a)))
  assert.throws(() => validateReceipt('x1',a.key,{name:'same.txt',bytes:Buffer.from(changed)}))
})

test('match the physical edge to leaf 1, not the ruler readings alone', () => {
  for (const {key,first,checks} of cases.y) {
    const [name,edge] = key
    const [d,k,b] = checks
    const text = [
      'Sleeve '+name, 'Finished size: 200 mm wide x 140 mm high.',
      'Hinge at the top. Catch at the bottom.',
      'Leaf 1: On the '+first+', face up as traced.',
      'Join the '+edge+' long edge of leaf 1 at the centre seam.',
      'Leaf 2: On the '+edge+', reflected across that seam.',
      'Hinge to knot centres: '+d+' mm down.',
      'Between knot centres: '+k+' mm.',
      'Between band centres at mid-height (70 mm down): '+b+' mm.'
    ].join('\n')
    const receive = value => validateReceipt('y1',key,{name:'note.txt',bytes:Buffer.from(value)})
    assert.deepEqual(receive(text).key,key)
    const down = text.replace('centres: '+d+' mm down.', 'centres, measured down   '+d+' mm')
    assert.deepEqual(receive(down).key,key)
    for (const bad of [
      down.replace('measured down','measured up'), down.replace(d+' mm',d+' cm'),
      down.replace('measured down   '+d,'measured down   '+k),
      text.replace('the '+edge+' long','the '+first+' long'),
      text.replace('the '+edge+', reflected','the '+first+', reflected'),
      text.replace('reflected','rotated'), text.replace('wide','high'), text.replace('at the top','at bottom'),
      text.replace('70 mm','35 mm'), text.replace(''+d+' mm',k+' mm'), text.replace(''+b+' mm',k+' mm'),
      text.replace(''+k+' mm',b+' mm'), text.replace(''+k+' mm',k+' cm'), text+' '+text
    ]) assert.throws(() => receive(bad))
  }
})
