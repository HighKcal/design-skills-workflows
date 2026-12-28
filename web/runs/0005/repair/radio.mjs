import assert from 'node:assert/strict'

// Reuse each site's existing Tab indicator, including checked-state overrides.
// Keep :focus-visible for non-radios that share the same declaration.
const rules = {
  bx1:['input:focus-visible + span'],
  bx2:['input:focus-visible + .choice'],
  by1:['.swatches :focus-visible + canvas','.edges :focus-visible + span'],
  by2:['input:focus-visible + span'],
  ax1:['label input:focus-visible + span'],
  ax2:['input:focus-visible + .choice'],
  ay1:['label:has(:focus-visible)'],
  ay2:['input:focus-visible + span','.sample input:checked:focus-visible + .sample-body']
}

export const variants = ['original','line','space','follow']

export function line(css,site) {
  for (const rule of rules[site]) {
    assert.ok(css.includes(rule))
    const extra = rule.replace(':focus-visible',':where([type="radio"]):focus')
    css = css.replaceAll(rule, rule+', '+extra)
  }
  return css
}

// A narrow test for the eight top-level pages. Never move focus or synthesize keys.
function follow() {
  let tracking = false
  let frame = 0
  function reveal() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const current = document.activeElement
      if (!tracking || !current?.matches('input[type="radio"]')) return
      const label = current.closest('label')
      if (!label) return
      label.scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'})
    })
  }
  document.addEventListener('keydown', event => {
    if (['PageUp','PageDown','Home','End',' '].includes(event.key)) tracking = false
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) {
      tracking = true
      reveal()
    }
  },true)
  for (const action of ['pointerdown','wheel','touchstart']) {
    document.addEventListener(action, () => { tracking = false }, {capture:true,passive:true})
  }
  window.addEventListener('resize', reveal)
}

export function radio(variant) {
  assert.ok(variants.includes(variant))
  return (data, site) => {
    if (variant === 'original') return
    let css = line(data['style.css'],site)
    if (variant==='space') {
      css += '\nlabel input[type=radio]{inset:0;width:100%;height:100%;margin:0;scroll-margin-block:8px}\n'
    }
    if (variant==='follow') {
      css += '\nlabel:has(input[type=radio]){scroll-margin-block:8px}\n'
      data['main.js'] += '\n;('+follow.toString()+')()\n'
    }
    data['style.css'] = css
  }
}
