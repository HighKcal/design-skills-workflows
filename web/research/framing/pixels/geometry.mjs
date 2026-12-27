import assert from 'node:assert/strict'

// No screenshots or browser tolerances participate in the logical regression checks.
export function regression(coverPlan) {
  function consistent(args,position) {
    const p=coverPlan(...args,position)
    assert(!p.inside || p.possible)
    if (!p.possible) assert.equal(p.midpoint,null)
    else for (const next of [p.midpoint,...[0,1].map(j=>p.ranges.map(v=>v[j]))])
      assert(coverPlan(...args,next).inside,JSON.stringify({args,next}))
    return p
  }
  const a=consistent([[320,120],[179.999999999998,120],[70,12,250,108]])
  const b=consistent([[320,120],[137.99999999999886,120],[118,10,256,90]])
  assert(!a.possible && !a.inside && b.possible)
  const panorama=[[4096,120],[180,120],[3699,12,3875,108]]
  assert(!consistent(panorama,[94,50]).inside && consistent(panorama,[94.40756,50]).inside)

  let seed=709133, insideN=0, possibleN=0, maxDiff=0
  function draw(n) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed/2**32*n)
  }
  // Cross-products stay below 2^53. Box unit = 1/64 CSS px, position unit = 1/10000.
  for (let i=0;i<20000;i++) {
    const s=[draw(4096)+1,draw(4096)+1]
    const box=i%20?[draw(131072)+1,draw(131072)+1]:s.map(n=>n*32)
    const q=[draw(10001),draw(10001)]
    const lo=s.map(draw),hi=lo.map((x,j)=>x+draw(s[j]-x)+1)
    const cross=box[0]*s[1]-box[1]*s[0], fit=Number(cross<0)
    const num=box[fit],den=s[fit]
    const p=consistent([s,box.map(n=>n/64),[...lo,...hi]],q.map(x=>x/100))
    assert.equal(p.axis,cross===0?null:cross>0?'y':'x')
    let inside=true, possible=true
    for (let j=0;j<2;j++) {
      const size=box[j]*den,over=s[j]*num-size
      const left=over*q[j],right=left+size*10000
      const low=lo[j]*num,high=hi[j]*num
      inside=inside && low*10000>=left && high*10000<=right
      possible=possible && high-low<=size
      const range=over===0?[0,100]:[Math.max(0,(high-size)*100/over),Math.min(100,low*100/over)]
      if (high-low>size) assert.equal(p.ranges[j],null)
      else for (const k of [0,1]) maxDiff=Math.max(maxDiff,Math.abs(p.ranges[j][k]-range[k]))
      maxDiff=Math.max(maxDiff,Math.abs(p.visible[j]-left/(num*10000)),Math.abs(p.visible[j+2]-right/(num*10000)))
    }
    assert.equal(p.inside,inside)
    assert.equal(p.possible,possible)
    insideN+=Number(inside)
    possibleN+=Number(possible)
  }
  assert(maxDiff<1e-8)
  for (let i=0;i<10000;i++) {
    const w=20+draw(4077),width=1+draw(w-1),start=draw(w-width+1)
    const box=width-w*Number.EPSILON*(13+draw(2300)/100)
    const pos=100*(start+(width-box)/2)/(w-box)
    consistent([[w,120],[box,120],[start,10,start+width,100]],[Math.max(0,Math.min(100,pos)),50])
  }
  return {crossProducts:20000,nearCoincident:10000,insideN,possibleN,maxDiff}
}
