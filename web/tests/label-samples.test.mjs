import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withBrowser } from '../research/browser.mjs'
import { nameSamples } from '../research/focus/names.mjs'
import { measureLabels } from '../research/focus/label-fixture.mjs'

test('a word boundary from a margin and an omitted label can raise the same alert', async () => {
  await withBrowser('chromium', async browser => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    const { labels, violations, incomplete } = await measureLabels(page)
    assert.equal(labels.length, 9)
    assert.ok(labels.every(s => !s.ignored && s.role === 'button'))
    const [gap, space, stack, omitted, prefix, reverse, scale, both, native] = labels
    assert.equal(gap.name, '01 빌린 신발')
    assert.equal(gap.name, space.name)
    assert.equal(gap.name, stack.name)
    assert.equal(gap.innerText, '01빌린 신발')
    assert.equal(space.innerText, gap.name)
    assert.equal(stack.innerText, '01\n빌린 신발')
    assert.equal(gap.textContent, stack.textContent)
    const box = (r, i) => r.fragments[i].rects[0]
    assert.ok(box(gap, 1)[0] - box(gap, 0)[2] >= 7.9)
    assert.ok(box(stack, 1)[1] > box(stack, 0)[3])
    assert.ok(!omitted.name.includes(omitted.innerText))
    assert.ok(prefix.name.startsWith(prefix.innerText))
    assert.equal(reverse.name, '보기 원문')
    assert.equal(scale.innerText, '1×')
    assert.equal(both.name, '1× Reset zoom')
    assert.equal(native.ariaLabel, null)
    assert.equal(native.name, '처음으로')
    assert.deepEqual(incomplete, [])
    assert.deepEqual(violations.toSorted(), ['#omitted', '#reversed', '#scale', '#separated', '#stack'])
  })
})

test('missing, duplicated, hidden and label-by-reference controls stay distinguishable', async () => {
  await withBrowser('chromium', async browser => {
    const page = await browser.newPage()
    await page.setContent('<span id="name">Inspect</span><button id="ok" aria-labelledby="name">Open</button>' +
      '<button hidden id="hidden">Lost</button><button id="empty"></button>')
    await assert.rejects(nameSamples(page, []), /selector/)
    await assert.rejects(nameSamples(page, ['#missing']), /one light DOM/)
    await assert.rejects(nameSamples(page, ['button']), /one light DOM/)
    const [ok, hidden, empty] = await nameSamples(page, ['#ok', '#hidden', '#empty'])
    assert.equal(ok.name, 'Inspect')
    assert.equal(ok.innerText, 'Open')
    assert.equal(ok.ariaLabel, null)
    assert.equal(hidden.fragments.length, 0)
    assert.notEqual(hidden.ignored, false)
    assert.equal(empty.name, '')
    assert.equal(empty.ignored, false)
  })
})
