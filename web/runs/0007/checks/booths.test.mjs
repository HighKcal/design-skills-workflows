import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spec, source, sides } from './records.mjs'
import { boothKey, connectReturn } from './booths.mjs'
import { visit, withBrowser } from '../../../research/browser.mjs'

test('a pair of observed assignments must name both rows, even if counts never move', () => {
  const task = spec('y1')
  const { G3, S3, S1 } = task.values
  for (const [id, pair] of Object.entries(task.values)) {
    const rows = Object.values(pair)
    assert.equal(boothKey(task, rows), id)
    const simpler = rows.map(({ opening_sound, ...rest }) => rest)
    assert.equal(boothKey(task, simpler, false), id)
    assert.throws(() => boothKey(task, simpler))
  }
  for (const bad of [
    [G3.A, S3.B],
    [S3.A, S1.B],
    [G3.A, { ...G3.B, opening_sound: G3.A.opening_sound }],
    [{ ...S3.A, trays: ['H1', 'H3', 'H3'] }, S3.B],
    [G3.A, G3.B, G3.A],
    [G3.A]
  ])
    assert.throws(() => boothKey(task, bad))
})

test('unchanged totals do not hide one wrong picture or a stale printed proposal', async () => {
  await withBrowser('chromium', async (browser) => {
    for (const variant of sides) {
      await visit(browser, source('y2', variant), { width: 390, height: 844 }, async (page, errors) => {
        const board = await connectReturn(page, spec('y2'))
        const expected = { current: 'S2', choice: 'G2', preview: 'G2' }
        await board.control('S2', 'G2').click()
        assert.deepEqual(await board.read(), expected)
        // Change only this live DOM. A different booth's print must fail even if all text still matches.
        const prints = page.locator('.ticket .landscape use,.ticket svg.print use')
        const old = await prints.first().getAttribute('href')
        const set = (href) => prints.first().evaluate((e, s) => e.setAttribute('href', s), href)
        await set(await prints.last().getAttribute('href'))
        await assert.rejects(board.read, { code: 'ERR_ASSERTION' })
        await set(old)
        assert.deepEqual(await board.read(), expected)
        // Mistake in the read-back of B, leaving both radio groups correct.
        const label = page.locator('#other-player,tbody tr:last-child td:last-child strong')
        assert.equal(await label.innerText(), 'Salt Steps')
        await label.evaluate((e) => (e.textContent = 'Glass Yard'))
        await assert.rejects(board.read, { code: 'ERR_ASSERTION' })
        assert.deepEqual(errors, [])
      })
    }
  })
})
