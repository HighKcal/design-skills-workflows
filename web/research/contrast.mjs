// Opaque, 8-bit sRGB only. Decide which colors are really present before using.
// Definitions at https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
export function luminance(rgb) {
  if(!Array.isArray(rgb)||rgb.length!==3||![...rgb].every(n=>Number.isInteger(n)&&n>=0&&n<=255))
    throw TypeError('Expected three opaque sRGB bytes')
  const [r,g,b]=rgb.map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4)
  return .2126*r+.7152*g+.0722*b
}

export function contrast(a,b) {
  const x=luminance(a),y=luminance(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}

export function opaqueRGB(css) {
  const match=/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(css)
  if(!match)throw TypeError('Inspect the composited colors in this CSS format')
  const rgb=match.slice(1).map(Number)
  luminance(rgb)
  return rgb
}
