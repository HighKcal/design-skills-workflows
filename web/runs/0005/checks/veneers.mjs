import assert from 'node:assert/strict'

async function canvasBox(el) {
  const r = el.getBoundingClientRect()
  const x = Math.round(r.left + scrollX), y = Math.round(r.top + scrollY)
  return [x,y,Math.round(r.right + scrollX) - x,Math.round(r.bottom + scrollY) - y]
}

async function checks(page) {
  const rows = await page.locator('dl > div').evaluateAll(els => els.map(el =>
    [el.querySelector('dt').innerText, el.querySelector('dd').innerText]))
  assert.equal(rows.length,3)
  return [/hinge.+knot/is, /^(?!.*hinge).*knot/is, /band.+(?:mid|half|70\s*mm)/is].map(re => {
    const matched = rows.filter(([text]) => re.test(text))
    assert.equal(matched.length,1,JSON.stringify(rows))
    const amount = /^(\d+)\s*mm$/i.exec(matched[0][1].trim())
    assert.ok(amount,matched[0][1])
    return Number(amount[1])
  })
}

export async function veneer(page) {
  const framed = await page.locator('canvas#lid').count() === 1
  const marked = await page.locator('canvas#match').count() === 1
  assert.notEqual(framed, marked, 'Unknown veneer controls')
  const control = (col,value) => page.locator('input[name="' + ['sleeve','edge'][col] + '"][value="' + value + '" i]')
  const option = (col,value) => page.locator('label').filter({has:control(col,value)})
  const selected = name => page.locator('input[name="' + name + '"]:checked').inputValue()
  const read = async () => {
    const [sleeve,edge] = await Promise.all(['sleeve','edge'].map(selected))
    const key = [sleeve,edge.toLowerCase()]
    for (const [col,v] of key.entries()) {
      const label = option(col,v)
      assert.ok(await label.isVisible())
      assert.ok((await label.innerText()).toLowerCase().includes(v.toLowerCase()))
    }
    return key
  }
  const canvas = page.locator(framed ? 'canvas#lid' : 'canvas#match')
  const single = page.locator('label:has(input[name=sleeve]:checked) canvas')
  async function measure() {
    const labels = await Promise.all(['left','right'].map(side =>
      page.locator('#'+side+'-leaf, .placement.'+side+', figcaption #'+side).innerText()))
    const first = labels.findIndex(s => /leaf\s*1/i.test(s))
    assert.ok(first >= 0 && /leaf\s*2/i.test(labels[1-first]),JSON.stringify(labels))
    const areas = { single: await single.evaluate(canvasBox), lid: await canvas.evaluate(canvasBox) }
    return {checks:await checks(page), first:first===0?'left':'right', areas}
  }
  return {
    initial: ['F17','right'], control, option, read, measure, canvas, single,
    save: page.locator('button#download, a#download, button#save'),
    guides: page.locator('input#guides, input#toggle, input#show')
  }
}
