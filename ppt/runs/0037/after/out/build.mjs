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
const paper='#EFF2F7',white='#FCFCFF',ink='#060615',black='#010109',blue='#3D33EC',lemon='#E8FB52';
const page=layout('Proposal',{});
const fmt=(n,c=ink,bold=false,alignment='left')=>style(n,c,{bold,wrap:'none',alignment,verticalAlignment:'middle'});
const T=(s,k,v,loc,...f)=>text(s,k,v,box(...loc),fmt(...f));
const Q=(s,k,alt,loc,region)=>photo(s,disc,k,alt,box(...loc),region);

const source=[
  'Chime purchase brief. The approved part and delivery date are the same for both offers. Either supplier can fill the order. The final prices are in US dollars. Buy whole lots in a single wafer size. Surplus dies have no resale value.',
  'Chime quotes. Each lot has been tested. Every 200 mm lot supplies 24 × 240 × 90% = 5,184 good dies for $13,000. Every 300 mm lot supplies 12 × 540 × 85% = 5,508 good dies for $15,000.'
];
const art='Chime supplied disc.png, an AI illustration. Its colors, diameter and pattern carry no test data.';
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

const panel=[402,419,454,414];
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
  T(s,'Decision','Approve two\n300 mm lots',[58,130,590,267],78,white,true);
  T(s,'Price',usd(b.spend),[49,417,586,224],125,lemon,true);
  T(s,'Lot rule','Buy whole lots of one wafer size.',[63,641,469,48],24,white);
  notes(s,['The lowest qualifying order supplies 11,016 good dies for $30,000.'],[
    ...source,'2 × 5,508 = 11,016. This exceeds the 10,500 minimum by 516. Two lots cost 2 × $15,000 = $30,000. Three 200 mm lots cost $39,000.',
    art+' A close crop shows the rim and center of the wafer.'
  ]);
}
{
  const s=page(paper,{});
  T(s,'Yield','The 300 mm lot delivers '+(b.usable-a.usable)+' more good dies',[51,18,1179,117],51,ink,true);
  T(s,'Confirmed counts','Every lot has been tested. Good die counts are identical for lots of the same wafer size.',[56,135,1165,69],24,ink);
  const series=(title,field,format=num)=>[title,...rows.map(r=>format(r[field]))];
  table(s,'Chime quotes',[
    series('Wafer diameter','mm',n=>n+' mm'),
    series('Wafers per lot','w'),
    series('Dies per wafer','d'),
    series('Measured yield','y',n=>n+'%'),
    series('Good dies per lot','usable'),
    series('Price per lot (USD)','price',usd)
  ],[498,333,333],58,236,[65,70,70,70,89,74],
     (r,c)=>[r===4?35:26,r===4?blue:ink,r===0||r===4,r<5]);
  notes(s,['Measured yield is the percentage of dies that passed testing.'],[
    ...source,'The difference per lot is 5,508 − 5,184 = 324 good dies.'
  ]);
}
{
  const s=page(black,{});
  Q(s,'Good dies still needed','Twelve columns by eleven rows. Each square represents one more good die needed to fill the order.',[58,54,615,615*414/454],panel);
  T(s,'Count key','12 × 11 squares, one for each good die still needed.',[58,627,640,65],22,white);
  T(s,'Lot choice','Two 200 mm lots',[735,31,525,97],52,white,true);
  T(s,'Supply','2 × '+num(a.usable)+' = '+num(2*a.usable)+' of '+num(target)+' needed',[738,128,525,63],26,white);
  T(s,'Short count',String(short),[735,191,524,260],204,lemon,true);
  T(s,'Shortfall unit','good dies short',[735,451,530,96],57,lemon,true);
  T(s,'Consequence','A third lot would raise the cost\nfrom $26,000 to $39,000.',[737,569,520,116],30,white);
  notes(s,['The shortage is across the whole order. The squares count the additional good dies needed.'],[
    ...source,'2 × 5,184 = 10,368. The order falls short by 10,500 − 10,368 = 132 good dies. Two lots cost $26,000. Buying one more costs another $13,000.',
    art+' The center was cropped to 12 columns and 11 rows. Each square represents one more good die required. No square identifies a defect or a die location.'
  ]);
}
{
  const s=page(paper,{});
  T(s,'Spend','Two 300 mm lots save $9,000',[53,23,1170,127],62,blue,true);
  T(s,'Why','Both offers deliver the same approved part on the same date. We must buy whole lots.',[57,158,1183,70],24,ink);
  const values=[['Wafer size','Lots','Good dies','Surplus','Price per lot','Order cost'],
    ...rows.map(r=>[r.mm+' mm',num(r.lots),num(r.total),num(r.total-target),usd(r.price),usd(r.spend)])];
  table(s,'Orders that meet the target',values,[195,120,213,185,216,235],58,283,[65,90,90],
     (r,c)=>[r?c===5?42:32:23,r===2?blue:ink,r===2||c===5,r<2]);
  T(s,'Action','Approve $30,000 for 11,016 good dies. The 516 extra dies have no resale value.',
    [60,564,1170,108],25,ink);
  notes(s,['All prices are in USD. Extra dies do not reduce the purchase cost.'],[
    ...source,'200 mm requires three lots. 3 × 5,184 = 15,552, leaving 15,552 − 10,500 = 5,052 extra. 3 × $13,000 = $39,000.',
    '300 mm requires two lots. 2 × 5,508 = 11,016, leaving 11,016 − 10,500 = 516 extra. 2 × $15,000 = $30,000. Savings are $39,000 − $30,000 = $9,000.'
  ]);
}
await D.save(4,{tables:[2,4],shareMedia:true});

