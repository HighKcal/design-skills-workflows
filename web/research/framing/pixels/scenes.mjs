// Rows are independent of coverPlan. Positions use percentages of the available travel.
// [id, PNG size, CSS size, target edges, object-position, fractional origin, extra CSS]
import { crc32, deflateSync } from 'node:zlib'

const base = [
  ['same',     [180,120], [180,120], [16,18,164,105],    [13,94]],
  ['center',   [320,120], [180,120], [82,16,238,104],    [50,50]],
  ['left',     [320,120], [180,120], [0,0,88,120],       [0,0]],
  ['right',    [320,120], [180,120], [228,12,320,108],   [100,100]],
  ['top',      [180,300], [180,120], [14,0,168,76],      [0,0]],
  ['bottom',   [180,300], [180,120], [14,225,168,300],   [100,100]],
  ['cut',      [320,120], [180,120], [22,10,130,110],    [50,50]],
  ['rescued',  [320,120], [180,120], [22,10,130,110],    [8,50]],
  ['too-wide', [350,120], [180,120], [72,10,280,112],    [50,50]],
  ['unique',   [300,120], [180,120], [40,10,220,110],    [100/3,50]],
  ['fraction', [360,240], [178.375,105.625], [28,26,324,204], [91.9,66.67], [.25,.625]],
  ['upscale',  [71,33], [173.5,114.25], [16,5,64,28], [65,16.6], [.875,.75]],
  ['long-x',   [4096,96], [180,118], [3940,10,4090,84],  [100,100]],
  ['long-y',   [120,4096],[181,117], [16,11,111,80],     [70,.3125]],
  ['one-px',   [362,120], [180,120], [90,12,92,108],     [50,50]],
  ['half-cut', [271,120], [180,120], [45,12,225,108],    [50,50]],
  ['touch',    [320,120], [180,120], [32,12,70,108],     [50,50]],
  ['decimal',  [337,119], [175.123,117.456], [128,15,302,97], [78.123,2.34], [.123,.456]],
  ['small',    [31,17], [177.25,123.75], [10,3,24,15], [37.125,75.1], [.125,.25]],
  ['hairline', [720,540], [180,120], [54,250,668,251],   [50,50]]
]

const stops = [22.5,25,37.5,50,52.5]
const sweep = [
  ['x', [340,120], [80,12,220,108], stops],
  ['y', [180,280], [12,80,168,160], stops],
  ['third', [300,120], [40,10,220,110], [30,100/3,33.3333,34,110/3]],
  ['pano', [4096,120], [3699,12,3875,108], [94,3695/3916*100,3697/3916*100,3699/3916*100,95]]
].flatMap(([name,source,keep,positions]) =>
  positions.map((p,i) => [name+i,source,[180,120],keep,name==='y'?[50,p]:[p,50]]))

const limits = [
  ...['','box-sizing:border-box;padding-inline:12px','border-radius:30px','clip-path:inset(0 20px 0 0)']
    .map((css,i) => ['edge'+i,[320,120],[180,120],[70,0,250,120],[50,50],[0,0],css]),
  ...['','image-rendering:pixelated','',''].map((css,i) => ['big'+i,[31,17],
    i<2?[177.25,123.75]:i===2?[177,124]:[168,119],[10,3,24,15],
    [i===3?1800/49:37.125,75.1],i<2?[.125,.25]:[0,0],css]),
  ...[1,1,4,8].map((h,i) => ['line'+i,[720,540],[180,120],[54,250,668,250+h],
    [50,50],[0,0],i===1?'image-rendering:pixelated':''])
]

function sheet(name, rows, columns) {
  const width=208, height=148
  const tests=rows.map(([id,source,box,keep,pos,shift=[0,0],css=''],i) => {
    const x=i%columns*width, y=Math.floor(i/columns)*height
    return {id,source,box,keep,pos,css,cell:[x,y,x+width,y+height],origin:[x+14+shift[0],y+14+shift[1]]}
  })
  return {name, tests, viewport:{width:columns*width,height:Math.ceil(rows.length/columns)*height}}
}
export const sheets=[sheet('base',base,4),sheet('sweep',sweep,5),sheet('limits',limits,4)]

function u32(n) {
  const b=Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(name, bytes=Buffer.alloc(0)) {
  const body=Buffer.concat([Buffer.from(name),bytes])
  return Buffer.concat([u32(bytes.length),body,u32(crc32(body))])
}

// Static RGB PNG with unfiltered rows. Blue is 48 inside and 240 outside the target.
export function marker({source:[w,h],keep:[l,t,r,b]}) {
  const pixels=Buffer.alloc((w*3+1)*h)
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const inside=x>=l && x<r && y>=t && y<b
    const color=inside ?
      (x-l<3?[246,59,48]:r-x<=3?[26,184,48]:y-t<3?[255,130,48]:b-y<=3?[164,93,48]:[255,209,48]) :
      ((x%24<2 || y%24<2)?[95,122,240]:[145,180,240])
    pixels.set(color,y*(3*w+1)+1+x*3)
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([u32(w),u32(h),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(pixels)),chunk('IEND')])
}

export function html({tests}) {
  return '<!doctype html><meta charset=utf-8><style>body{margin:0;background:#edf1f0}img{display:block;position:absolute;object-fit:cover}</style>\n'+
    tests.map(({id,box:[w,h],pos:[x,y],origin:[l,t],css}) =>
      `<img id="${id}" src="${id}.png" alt="" style="width:${w}px;height:${h}px;left:${l}px;top:${t}px;object-position:${x}% ${y}%;${css}">`).join('\n')
}
