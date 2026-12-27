// Evidence for diagnosis. None of these observations alone certifies accessibility.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

export async function audit(page) {
  await page.addScriptTag({path: require.resolve('axe-core/axe.min.js')})
  return page.evaluate(async () => {
    const { violations, incomplete, passes, inapplicable, testEngine } = await window.axe.run(document, {
      runOnly: { type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] }
    })
    const summarize = issues => issues.map(({id, impact, nodes}) => ({
      id, impact, targets: nodes.map(node => node.target)
    }))
    return {
      engine:testEngine.version, passedRules:passes.length,
      targetSize:Object.entries({violations,incomplete,passes,inapplicable})
        .find(([,rules]) => rules.some(rule => rule.id === 'target-size'))?.[0] ?? 'not run',
      violations:summarize(violations), incomplete:summarize(incomplete)
    }
  })
}

export async function layout(page) {
  return page.evaluate(() => {
    const root = document.documentElement
    const cut = []
    for (const el of document.querySelectorAll('body *')) {
      if (!(el instanceof HTMLElement) || !el.clientWidth || !el.clientHeight) continue
      const css = getComputedStyle(el)
      if (css.visibility !== 'visible' || !el.innerText?.trim()) continue
      const clips = value => value === 'hidden' || value === 'clip'
      if ((clips(css.overflowX) && el.scrollWidth > el.clientWidth + 1) ||
          (clips(css.overflowY) && el.scrollHeight > el.clientHeight + 1)) {
        cut.push({ tag:el.localName, text:el.innerText.trim().slice(0,50) })
      }
    }
    return { overflow:root.scrollWidth - root.clientWidth, cut }
  })
}

export async function focusSample(page) {
  return page.evaluate(() => {
    const el = document.activeElement
    if (!el || el === document.body) return null
    const rect = el.getBoundingClientRect()
    const hits = []
    for (const x of [.15,.5,.85]) for (const y of [.15,.5,.85]) {
      const node = document.elementFromPoint(rect.left + rect.width*x, rect.top + rect.height*y)
      hits.push(Boolean(node && el.contains(node)))
    }
    return {
      label:el.getAttribute('aria-label') || el.innerText?.slice(0,50) || el.localName,
      visiblePoints:hits.filter(Boolean).length, matchesFocusVisible:el.matches(':focus-visible')
    }
  })
}
