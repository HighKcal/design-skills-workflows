import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withBrowser } from '../../../research/browser.mjs'
import { activate, expose } from './journey.mjs'
import { engines } from './plans.mjs'

for (const engine of engines) test(engine + ' whole button, no click through an overlay', () =>
  withBrowser(engine, async browser => {
    const p = await browser.newPage({viewport:{width:390,height:844}, deviceScaleFactor:1})
    await p.setContent(`<style>
      body{margin:0;height:1800px}
      button{position:absolute;top:1000.34375px;left:30px;width:330px;height:54px}
    </style><button onclick="this.textContent+='!'">저장</button>`)
    const button = p.getByRole('button')
    const result = await expose(button)
    assert.ok(result.visible && result.hit && result.below <= 0)
    assert.ok(result.below >= -1.1)
    await activate(button)
    assert.equal(await button.innerText(), '저장!')
    await p.addStyleTag({content:'body:after{content:"";position:fixed;inset:0}'})
    await assert.rejects(activate(button), /visible button/)
    assert.equal(await button.innerText(), '저장!')
  }))
