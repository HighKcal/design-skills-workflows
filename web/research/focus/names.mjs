// Inspect labels on static, trusted local pages in Chromium, without changing the DOM.
// Keep visible text, text-node boundaries and the browser's computed name separate.
import assert from 'node:assert/strict'

export async function nameSamples(page, selectors) {
  assert.ok(Array.isArray(selectors) && selectors.length, 'Provide at least one selector')
  const session = await page.context().newCDPSession(page)
  const command = (name, data) => session.send(name, data)
  const rows = []
  try {
    await command('Accessibility.enable')
    const { root } = await command('DOM.getDocument', { depth: 0 })
    for (const css of selectors) {
      assert.ok(typeof css === 'string' && css.trim(), 'Empty selector')
      const { nodeIds } = await command('DOM.querySelectorAll', { nodeId: root.nodeId, selector: css })
      assert.equal(nodeIds.length, 1, 'Expect one light DOM element for ' + css)
      const nodeId = nodeIds[0]
      const { node } = await command('DOM.describeNode', { nodeId, depth: 0 })
      const { nodes } = await command('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false })
      const item = nodes.find(n => n.backendDOMNodeId === node.backendNodeId)
      const parts = await page.evaluate(selector => {
        const target = document.querySelector(selector)
        const fragments = []
        const walk = document.createTreeWalker(target, NodeFilter.SHOW_TEXT)
        for (let text = walk.nextNode(); text; text = walk.nextNode()) {
          if (!text.data.trim()) continue
          const range = document.createRange()
          range.selectNodeContents(text)
          const rects = [...range.getClientRects()].filter(r => r.width && r.height).map(r =>
            [r.left, r.top, r.right, r.bottom].map(n => Math.round(n * 10) / 10))
          if (rects.length) fragments.push({ text: text.data.trim(), rects })
        }
        return {
          innerText: target.innerText?.trim() ?? null, textContent: target.textContent.trim(),
          ariaLabel: target.getAttribute('aria-label'), fragments
        }
      }, css)
      const { nodeId: now } = await command('DOM.querySelector', { nodeId: root.nodeId, selector: css })
      assert.equal(now, nodeId, 'Element replaced while sampling ' + css)
      rows.push({ css, ...parts, ignored: item?.ignored ?? null,
        role: item?.role?.value ?? null, name: item?.name?.value ?? null })
    }
  } finally { await session.detach() }
  return rows
}
