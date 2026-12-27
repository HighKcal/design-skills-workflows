// Keep reading exercises and pixel probes on the same set of designs.
const forms=[
  ['SVG',false,false,'ok'],['Canvas',true,true,'ok'],['HTML',false,true,'ok'],
  ['SVG',false,false,'alternate'],['SVG',false,false,'miskey'],['SVG',false,false,'swap'],
  ['HTML',false,true,'bias'],['SVG',false,false,'cover'],['Canvas',true,true,'stale']
]

export function variants(task){
  return forms.map(([renderer,upright,reversed,kind])=>
    [renderer,upright,reversed,task==='path'&&kind==='bias'?'fork':kind])
}
