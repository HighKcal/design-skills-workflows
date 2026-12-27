// Diagnostic for a static, isolated test page only. Pointer hit-testing is not a paint test.
// Never score readability from PNG equality. Inspect the actual screen before using this.
import { settle } from './browser.mjs'

export async function paintContribution(page, locator) {
  const handle=await locator.elementHandle()
  if (!handle) throw Error('Expected one attached target')
  const pixels=async()=>{
    await settle(page)
    return page.screenshot({caret:'hide'})
  }
  try {
    const visible=await handle.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.width>0 && r.height>0 && r.left<innerWidth && r.right>0 && r.top<innerHeight && r.bottom>0
    })
    if (!visible) return 'outside-viewport'
    const normal=await pixels()
    const previous=await handle.evaluate(el=>el.getAttribute('style'))
    let hidden, applied
    try {
      // Set and restore the attribute through the same API. CSSOM changes can leave
      // an empty style attribute after removeAttribute in Chromium and WebKit.
      await handle.evaluate(el=>el.setAttribute('style',(el.getAttribute('style')??'')+';opacity:0!important'))
      hidden=await pixels()
      applied=await handle.evaluate(el=>el.isConnected && getComputedStyle(el).opacity==='0')
    } finally {
      await handle.evaluate((el,style)=>{
        if (style===null) el.removeAttribute('style')
        else el.setAttribute('style',style)
      },previous)
    }
    const restored=await pixels()
    if (!applied || !normal.equals(restored)) return 'inconclusive'
    return normal.equals(hidden) ? 'no-pixel-change' : 'pixels-changed'
  } finally {
    await handle.dispose()
  }
}
