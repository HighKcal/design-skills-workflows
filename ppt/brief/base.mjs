import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const [dest,brief]=process.argv.slice(2);
const {photographicDeck,box}=await import(path.resolve('examples/photographs.mjs'));
const {quiet}=await import(path.resolve('tools/engine.mjs'));
const disc={blob:await fs.readFile(path.join(brief,'disc.png')),w:1254,h:1254,contentType:'image/png'};
assert.equal(createHash('sha256').update(disc.blob).digest('hex'),'975c2f053293a701f787dc1bb32c9d3bae71c6bf23a5e140ddf7d50c6dfe0fa0');
const D=await photographicDeck('Barlow Condensed',dest);
const {style,layout,text,photo,notes}=D;
const paper='#EFF2F7',white='#FCFCFF',ink='#060615',black='#010109',blue='#3D33EC',lemon='#E8FB52',light='#C6C8E1';
const page=layout('Proposal',{});
const fmt=(n,c=ink,bold=false,alignment='left')=>style(n,c,{bold,wrap:'none',alignment,verticalAlignment:'middle'});
const T=(s,k,v,loc,...f)=>text(s,k,v,box(...loc),fmt(...f));
const Q=(s,k,alt,loc,region)=>photo(s,disc,k,alt,box(...loc),region);

const source=[
  'Chime, a fictional procurement exercise. Quotes in USD per whole lot. Both sources supply the same approved part. Choose one size. Excess has no resale value.',
  'Order at least 10,500 tested good dies at minimum cost. 200 mm: 24 wafers × 240 dies × 90% = 5,184 good dies for $13,000. 300 mm: 12 × 540 × 85% = 5,508 for $15,000. Counts and pass rates are fixed for these lots.',
  'AI-generated product illustration, cropped for the page. The colors and die pattern do not represent measured yield.'
];
const data=[[200,24,240,90,13000],[300,12,540,85,15000]];
const target=10500;
const rows=data.map(([mm,w,d,y,price])=>{
  const usable=w*d*y/100, lots=Math.ceil(target/usable);
  return {mm,w,d,y,price,usable,lots,total:usable*lots,spend:price*lots};
});
const [a,b]=rows,short=target-2*a.usable;
assert.equal(short,12*11);
assert.equal(a.spend-b.spend,9000);
const num=n=>n.toLocaleString('en-US');
const usd=n=>'$'+num(n);

// Open an 11-row, 12-column window in the center of the illustrated wafer.
// The four native crops tile its original area with a single opening.
const panel=[402,419,454,414];
function gap(s,dx,dy,w){
  const k=w/1254;
  const [x,y,m,n]=panel;
  const tiles=[[0,0,1254,y],[0,y,x,n],[x+m,y,1254-x-m,n],[0,y+n,1254,1254-y-n]];
  for(const [i,[l,t,b,h]] of tiles.entries())Q(s,'Rim '+(i+1),
    'Part of an illustrated wafer. Its rectangular opening stands for 132 missing dies across two lots.',
    [dx+l*k,dy+t*k,b*k,h*k],[l,t,b]);
  return [dx+x*k,dy+y*k,m*k,n*k];
}
function table(s,name,values,widths,x,y,heights,styleCell){
  const sum=ns=>ns.reduce((a,n)=>a+n);
  const grid=s.tables.add({name,left:x,top:y,width:sum(widths),height:sum(heights),values,
    rows:values.length,columns:widths.length,columnWidths:widths});
  for(let r=0;r<values.length;r++){
    grid.rows[r].height=heights[r];
    for(let c=0;c<widths.length;c++){
      const cell=grid.getCell(r,c);
      const [font,color,weight,edge,bg=paper]=styleCell(r,c);
      const rule={style:'solid',fill:color,width:r?1:1.8};
      cell.margins={left:5,right:5,top:1,bottom:1};
      cell.fill=bg;
      cell.anchor='center';
      cell.borders={left:quiet,top:quiet,right:quiet,bottom:edge?rule:quiet};
      cell.text.style=fmt(font,color,weight,c?'right':'left');
    }
  }
}
{
  const s=page(black,{});
  Q(s,'Close view','Arc of an iridescent wafer.',[530,0,750,720],[0,0,922]);
  T(s,'Need','Chime needs at least '+num(target)+' good dies',[65,46,730,88],26,white);
  T(s,'Decision','Order two\n300 mm lots',[58,130,590,267],78,white,true);
  T(s,'Price',usd(b.spend),[49,417,586,224],125,lemon,true);
  notes(s,['Choose the least expensive whole-lot order that meets the requirement.'],source);
}
{
  const s=page(paper,{});
  T(s,'Yield','The 300 mm lot delivers '+(b.usable-a.usable)+' more good dies',[51,18,1179,117],51,ink,true);
  T(s,'Lot rule','Buy whole lots of one wafer size. Both offers supply the same part.',[56,135,1165,69],27,ink);
  const series=(title,field,format=num)=>[title,...rows.map(r=>format(r[field]))];
  table(s,'Chime quotes',[
    series('Wafer diameter','mm',n=>n+' mm'),
    series('Wafers per lot','w'),
    series('Dies per wafer','d'),
    series('Test yield','y',n=>n+'%'),
    series('Good dies per lot','usable'),
    series('Price per lot','price',usd)
  ],[498,326,326],58,236,[65,70,70,70,89,74],
     (r,c)=>[r===4?35:26,r===4?blue:ink,r===0||r===4,r<5]);
  notes(s,['Each lot is available at the stated tested count. Yield is the share that passed.'],source);
}
{
  const s=page(black,{});
  const frame=gap(s,0,10,696);
  T(s,'Short count',String(short),frame,100,lemon,true,'center');
  T(s,'Title','Two 200 mm lots\nfall short',[739,31,531,201],58,white,true);
  T(s,'Comparison','10,500 needed. Two lots supply 10,368.',[741,244,512,74],23,white);
  Q(s,'Shortfall','A twelve by eleven sample from the illustration represents the shortfall.',[742,365,252,252*414/454],panel);
  T(s,'Rows','12 across\n11 down',[1024,379,225,154],31,white);
  T(s,'Conclusion','We need 132 more good dies.',[741,605,518,86],28,lemon,true);
  notes(s,['The opening illustrates a shortage across two lots. It is not a defect map.'],[
    ...source,'Two × 5,184 = 10,368. The illustration has an opening 12 columns by 11 rows.'
  ]);
}
{
  const s=page(paper,{});
  T(s,'Spend','Two 300 mm lots save $9,000',[53,23,1170,127],62,blue,true);
  T(s,'Why','The 200 mm offer would require a third lot. We cannot buy part of it.',[57,158,1183,70],26,ink);
  const values=[['Wafer size','Lots','Good dies','Surplus','Price per lot','Order cost'],
    ...rows.map(r=>[r.mm+' mm',num(r.lots),num(r.total),num(r.total-target),usd(r.price),usd(r.spend)])];
  table(s,'Orders that meet the target',values,[195,120,213,185,216,235],58,283,[65,90,90],
     (r,c)=>[r?c===5?42:32:23,r===2?blue:ink,r===2||c===5,r<2]);
  T(s,'Action','Approve $30,000 for 11,016 good dies. The 516 extra dies have no resale value.',
    [60,564,1170,108],25,ink);
  notes(s,['All prices are in USD. Extra dies do not reduce the purchase cost.'],[
    ...source,'200 mm: three lots × $13,000 = $39,000. 300 mm: two × $15,000 = $30,000.'
  ]);
}
await D.save(4,{tables:[2,4],shareMedia:true});
