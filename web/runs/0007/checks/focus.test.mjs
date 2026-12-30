import test from 'node:test'
import assert from 'node:assert/strict'
import { rm } from 'node:fs/promises'
import { withBrowser } from '../../../research/browser.mjs'
import { steps, focused } from './focus.mjs'
import { scratch, readJSON } from './records.mjs'

test('a reported name can outlive the only visible word and the actual focus ring', async () => {
  const out = await scratch('test-focus')
  try {
    await withBrowser('chromium', async (b) => {
      const p = await b.newPage({ viewport: { width: 390, height: 844 } })
      await p.setContent(`<!doctype html><meta charset="utf-8"><style>
      label{display:block;padding:10px}
      button{position:fixed;bottom:0;left:0;width:170px;height:44px;outline:none}
      aside{position:fixed;bottom:0;left:0;background:black;height:46px;width:180px}
    </style><body><label><input type="radio" name="which" checked>민들레</label>
    <label><input type="radio" name="which">강아지풀</label>
    <button>시작</button><aside></aside>`)
      const path = steps(p, out)
      const one = await path.press('Tab', 'origin')
      assert.equal(one.target.name, '민들레')
      const row = await path.press('ArrowDown', 'edit')
      assert.equal(row.target.name, '강아지풀')
      assert.equal(row.target.role, 'radio')
      assert.deepEqual(row.target.clips, [])
      assert.ok(await focused(p.locator('label').last()))
      assert.equal(await focused(p.locator('input').first()), false)
      await path.tabTo(p.locator('button'), 'go')
      const last = path.trail.at(-1)
      assert.equal(last.target.name, '시작')
      assert.equal(last.target.control.outline[2], 'none')
      assert.equal(last.target.visible, true)
      assert.equal(last.target.clips.length, 1)
      assert.equal(last.target.clips[0].off, false)
      assert.equal(last.target.clips[0].covered, true)
      await path.finish()
      assert.equal((await readJSON(out + '/stops.json')).length, 3)
    })
  } finally {
    await rm(out, { recursive: true })
  }
})
