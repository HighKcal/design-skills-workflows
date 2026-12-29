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

const terms='Chime purchase brief and supplier quotes in USD. The minimum is 10,500 good dies. Only whole lots of one size may be ordered. Both offers supply the same approved part on the same date, with enough lots available. Additional dies have no resale value.';
const counts='Chime test results. Every lot has been tested. Counts are identical across lots of the same size. The 200 mm lots yield 24 × 240 × 90% = 5,184 good dies each. The 300 mm lots yield 12 × 540 × 85% = 5,508 each.';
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
  Q(s,'Close view','Detail of the iridescent wafer illustration.',[530,0,750,720],[0,0,922]);
  T(s,'Need','Chime needs at least '+num(target)+' good dies',[61,39,468,89],25,white);
  T(s,'Decision','Order two\n300 mm lots',[56,128,473,266],76,white,true);
  T(s,'Price',usd(b.spend),[53,401,476,199],121,lemon,true);
  T(s,'Lot rule','Whole lots only. Choose one wafer size.',[61,602,468,74],24,white);
  notes(s,['Approve two 300 mm lots for $30,000. This is the lowest total price that meets the minimum.'],[
    terms,counts,'Two 300 mm lots supply 2 × 5,508 = 11,016 good dies for 2 × $15,000 = $30,000. Three 200 mm lots would cost 3 × $13,000 = $39,000.',
    'The supplied AI illustration is cropped to show the edge and center of the wafer. Color, diameter and pattern convey no test data.'
  ]);
}
{
  const s=page(paper,{});
  T(s,'Yield','The 300 mm lot delivers '+(b.usable-a.usable)+' more good dies',[51,18,1179,117],51,ink,true);
  T(s,'Lot rule','Every lot has been tested. All lots of the same size have the same good die count.',[56,135,1165,69],27,ink);
  const series=(title,field,format=num)=>[title,...rows.map(r=>format(r[field]))];
  table(s,'Chime quotes',[
    series('Wafer diameter','mm',n=>n+' mm'),
    series('Wafers per lot','w'),
    series('Dies per wafer','d'),
    series('Measured test yield','y',n=>n+'%'),
    series('Good dies per lot','usable'),
    series('Price per lot','price',usd)
  ],[498,326,326],58,236,[65,70,70,70,89,74],
     (r,c)=>[r===4?35:26,r===4?blue:ink,r===0||r===4,r<5]);
  notes(s,['Yield is the fraction of dies that passed testing.'],[terms,counts,'Chime quotes are final at $13,000 per 200 mm lot and $15,000 per 300 mm lot. The difference in output is 5,508 − 5,184 = 324 good dies per lot.']);
}

{
  const s=page(black,{});
  T(s,'Size','Two 200 mm lots',[58,34,552,95],59,white,true);
  T(s,'Output','2 × '+num(a.usable)+' = '+num(2*a.usable)+' good dies',[61,140,530,58],31,white);
  T(s,'Target','Chime needs '+num(target)+'.',[61,195,530,55],31,white);
  T(s,'Short count',String(short),[59,251,540,244],200,lemon,true);
  T(s,'Shortfall unit','good dies short',[59,495,540,80],58,lemon,true);
  T(s,'Third lot','A third lot costs another $13,000.',[61,594,549,74],27,white);
  const regions=[402,554,705,856];
  const scale=568/454;
  for(let i=0;i<3;i++){
    const x=regions[i];
    Q(s,'Shortfall columns '+(4*i+1)+' to '+(4*i+4),
      'Four columns of eleven squares. Each square represents one more good die needed for the order.',
      [627+(x-402)*scale+13*i,59,(regions[i+1]-x)*scale,414*scale],
      [x,419,regions[i+1]-x]);
  }
  T(s,'Key','12 × 11 squares, one for each good die still needed.',[624,594,603,74],23,white,false,'center');
  notes(s,['The 132 squares count the extra good dies Chime would need after buying two 200 mm lots.'],[
    'Chime order and quotes. Two 200 mm lots supply 2 × 5,184 = 10,368 good dies. The shortfall is 10,500 − 10,368 = 132. Only a whole third lot at $13,000 can close it at this size.',
    'The supplied AI illustration is cropped to 12 columns by 11 rows and divided into three strips of four columns. Each square stands for one good die still needed across the order. Color, diameter and pattern convey no test data or defect locations.'
  ]);
}
{
  const s=page(paper,{});
  T(s,'Spend','Two 300 mm lots save $9,000',[53,23,1170,127],62,blue,true);
  T(s,'Why','Both suppliers can deliver the same approved part on the same date.',[57,158,1183,70],26,ink);
  const values=[['Wafer size','Lots','Good dies','Surplus','Price per lot','Order cost'],
    ...rows.map(r=>[r.mm+' mm',num(r.lots),num(r.total),num(r.total-target),usd(r.price),usd(r.spend)])];
  table(s,'Orders that meet the target',values,[195,120,213,185,216,235],58,283,[65,90,90],
     (r,c)=>[r?c===5?42:32:23,r===2?blue:ink,r===2||c===5,r<2]);
  T(s,'Action','Approve $30,000 for 11,016 good dies. The 516 extra dies have no resale value.',
    [60,564,1170,108],25,ink);
  notes(s,['All prices are in USD. Extra dies do not reduce the purchase cost.'],[
    terms,counts,
    '200 mm. Two lots cost $26,000 but fall short by 132 good dies. Three lots give 3 × 5,184 = 15,552 good dies, leaving 15,552 − 10,500 = 5,052 extra. Cost is 3 × $13,000 = $39,000.',
    '300 mm. One lot supplies only 5,508. Two lots give 2 × 5,508 = 11,016 good dies, leaving 11,016 − 10,500 = 516 extra. Cost is 2 × $15,000 = $30,000. Savings are $39,000 − $30,000 = $9,000.'
  ]);
}
await D.save(4,{tables:[2,4],shareMedia:true});

