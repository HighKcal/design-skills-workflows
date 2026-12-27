// CSS object-fit: cover. No padding, transform, extra clipping or painted overlay.
// source [width,height] and keep [left,top,right,bottom] use the same coordinates.
// box [width,height] can be a ratio. position is an object-position percentage pair.
function coverPlan(source, box, keep, position=[50,50]) {
  const tuple=(v,n)=>Array.isArray(v)&&v.length===n&&[...v].every(Number.isFinite)
  if(!tuple(source,2)||!tuple(box,2)||[...source,...box].some(n=>n<=0))
    throw TypeError('Use two positive dimensions for source and box')
  if(!tuple(keep,4)||keep.some((n,i)=>n<0||n>source[i%2])||keep[0]>=keep[2]||keep[1]>=keep[3])
    throw TypeError('Mark left, top, right and bottom inside the source')
  if(!tuple(position,2)||position.some(n=>n<0||n>100))
    throw TypeError('Use horizontal and vertical percentages from 0 to 100')
  const scale=Math.max(box[0]/source[0],box[1]/source[1])
  if(!Number.isFinite(scale)||scale===0)throw RangeError('Check dimension scale')
  const axes=source.map((full,i)=>{
    const span=Math.min(full,box[i]/scale)
    const travel=full-span
    const tolerance=full*Number.EPSILON*16
    if(travel<=tolerance)return {start:0,end:full,range:[0,100],inside:true,travel:0}
    const start=travel*(position[i]/100)
    const end=Math.min(full,start+span)
    const low=Math.max(0,keep[i+2]-span), high=Math.min(keep[i],travel)
    if(low>high+tolerance)return {start,end,range:null,inside:false,travel}
    // Treat nearly coincident limits consistently, including the suggested position.
    const first=low<=high?low:(low+high)/2, last=low<=high?high:first
    const inside=start>=first-tolerance&&start<=last+tolerance
    const percent=n=>Math.min(100,Math.max(0,n/travel*100))
    const range=[percent(first),percent(last)]
    return {start,end,range,inside,travel}
  })
  const [x,y]=axes
  const possible=axes.every(a=>a.range)
  return {
    visible:[x.start,y.start,x.end,y.end],
    inside:x.inside&&y.inside,
    possible,
    axis:x.travel?'x':y.travel?'y':null,
    ranges:[x.range,y.range],
    midpoint:possible?axes.map(a=>(a.range[0]+a.range[1])/2):null
  }
}

if(typeof module!=='undefined'&&module.exports)module.exports={coverPlan}
if(typeof process!=='undefined'&&/(^|[/\\])cover\.js$/.test(process.argv?.[1]??'')){
  try{
    const args=process.argv.slice(2)
    if(args.length!==3&&args.length!==4)throw Error('Check argument count')
    const groups=args.map(arg=>arg.split(',').map(token=>{
      if(!token.trim())throw Error('Empty coordinate')
      return Number(token)
    }))
    console.log(JSON.stringify(coverPlan(...groups),null,2))
  }catch(error){
    console.error(error.message+'\nUsage: node cover.js 1500,1000 4,5 100,80,750,800 [50,50]')
    process.exitCode=1
  }
}
