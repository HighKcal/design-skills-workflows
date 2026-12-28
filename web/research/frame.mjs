import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'

// Observe a held viewport without awaiting load. Document and URL can identify
// the new destination while the first JPEG still shows the previous document.
// Keep both endpoints. Check visible landmarks independently before use.
export async function heldFrames(page,span=500,timeout=3000) {
  const size=page.viewportSize()
  assert.ok(size && await page.evaluate(()=>devicePixelRatio===1))
  assert.ok(Number.isFinite(span) && span>0 && span<timeout && timeout<=10000)
  const ready=Promise.withResolvers()
  const url=page.url()
  let timer,first,last,count=0,elapsed
  await page.screencast.start({size,quality:95,onFrame:frame=>{
    first??=frame
    last=frame
    count++
    ready.resolve()
  }})
  try {
    timer=setTimeout(()=>ready.reject(Error('No frame while the page was held')),timeout)
    await ready.promise
    const start=performance.now()
    await wait(span)
    elapsed=performance.now()-start
  } finally {
    clearTimeout(timer)
    await page.screencast.stop()
  }
  assert.equal(page.url(),url)
  for (const {data,viewportWidth,viewportHeight} of [first,last]) {
    assert.deepEqual({width:viewportWidth,height:viewportHeight},size)
    assert.equal(data.subarray(0,3).toString('hex'),'ffd8ff')
    assert.equal(data.subarray(-2).toString('hex'),'ffd9')
  }
  return {first:first.data,last:last.data,count,elapsed}
}
