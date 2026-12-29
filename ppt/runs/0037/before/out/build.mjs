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

const source = [
  'Source: Chime purchase brief, a fictional order. Final prices are in US dollars. Both offers deliver the same approved part on the same date. Sufficient lots are available in either size.',
  'Chime needs at least 10,500 good dies. Only whole lots of one wafer size may be ordered. Extra dies have no resale value.'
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
const tests=rows.map(r=>r.mm+' mm: '+r.w+' wafers × '+r.d+' dies × '+r.y+'% measured pass rate = '+num(r.usable)+' good dies per lot at '+usd(r.price)+'.');
const costs=rows.map(r=>r.mm+' mm: '+r.lots+' lots × '+num(r.usable)+' = '+num(r.total)+' good dies. Surplus = '+num(r.total)+' − '+num(target)+' = '+num(r.total-target)+'. Total = '+r.lots+' × '+usd(r.price)+' = '+usd(r.spend)+'.');
const art='Source: disc.png, the AI illustration supplied by Chime. The colors, wafer diameter and pattern carry no test data.';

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
  Q(s,'Wafer detail','An iridescent wafer with light crossing its surface diagonally.',[559,0,721,720],[0,0,892]);
  T(s,'Need','Chime needs at least '+num(target)+' good dies',[59,30,665,82],26,white);
  T(s,'Decision','Approve two\n300 mm lots',[53,126,602,246],78,white,true);
  T(s,'Price',usd(b.spend),[50,383,536,203],122,lemon,true);
  T(s,'Outcome',num(b.total)+' tested good dies at the lowest cost',[59,598,589,69],25,white);
  notes(s,['The lowest-cost qualifying order is two 300 mm lots. One lot of either size falls short.'],[
    ...source,...tests,...costs,art,'The cover enlarges the upper left of the supplied illustration. Its right and lower edges extend beyond the crop.'
  ]);
}
{
  const s=page(paper,{});
  T(s,'Lot yield','A 300 mm lot yields '+num(b.usable-a.usable)+' more good dies',[53,22,1178,110],53,ink,true);
  T(s,'Tests','Every lot was tested. Both offers supply the same approved part on the same date.',[58,132,1170,66],26,ink);
  const series=(title,field,format=num)=>[title,...rows.map(r=>format(r[field]))];
  table(s,'Chime quotes and tested counts',[
    series('Wafer diameter','mm',n=>n+' mm'),
    series('Price per lot','price',usd),
    series('Wafers per lot','w'),
    series('Dies per wafer','d'),
    series('Measured test yield','y',n=>n+'%'),
    series('Good dies per lot','usable')
  ],[510,327,327],58,226,[67,70,70,70,70,94],
    (r,c)=>[r===5?35:26,r===5?blue:ink,r===0||r===5,r<5]);
  notes(s,['Every lot of a given wafer size has the same confirmed count. The yield is the fraction that passed testing.'],[
    ...source,...tests,'The 300 mm lot delivers 5,508 − 5,184 = 324 additional good dies.'
  ]);
}
{
  const s=page(black,{});
  T(s,'Short count',num(short),[54,21,264,210],164,lemon,true);
  T(s,'Unit','good dies\nshort',[330,36,354,177],54,lemon,true);
  T(s,'Comparison','Two 200 mm lots cost '+usd(a.price*2)+' and',[706,43,542,55],29,white);
  T(s,'Goal','supply '+num(a.usable*2)+' of the '+num(target)+' required.',[706,97,543,55],29,white);
  T(s,'Consequence','Chime would need a third '+usd(a.price)+' lot.',[706,151,543,56],29,white,true);
  const cuts=[213,289,365,441,517,592,668,743,819,895,971];
  assert.equal(cuts.length*2*6,short);
  for(const [i,x] of cuts.entries()){
    Q(s,'Shortfall strip '+(i+1),'Twelve squares stand for twelve additional good dies needed.',
      [57+i*107,267,96,96*224/73],[x,495,73]);
  }
  T(s,'Key','11 strips × 12 squares = '+num(short)+' good dies',[57,596,600,69],28,white,true);
  T(s,'Meaning','Each square stands for one more good die needed.',[623,596,603,69],22,light,false,'right');
  notes(s,['The strips count the shortfall across both lots. They do not locate defective dies on a wafer.'],[
    ...source,tests[0],
    'Two 200 mm lots cost 2 × $13,000 = $26,000. They supply 2 × 5,184 = 10,368 good dies. The shortfall is 10,500 − 10,368 = 132. One more whole lot adds $13,000.',
    art,'Eleven adjacent native crops from the middle of the illustration are spaced apart. Each shows two columns of six squares. Each square represents one additional good die required. The count is symbolic, independent of color.'
  ]);
}
{
  const s=page(paper,{});
  T(s,'Savings','Two 300 mm lots save '+usd(a.spend-b.spend),[53,22,1174,117],62,blue,true);
  T(s,'Rules','Chime must buy whole lots of one size. Extra dies have no resale value.',[58,143,1170,70],26,ink);
  const values=[['Wafer size','Lots','Good dies','Surplus','Price per lot','Order cost'],
    ...rows.map(r=>[r.mm+' mm',num(r.lots),num(r.total),num(r.total-target),usd(r.price),usd(r.spend)])];
  table(s,'Minimum orders for 10,500 good dies',values,[195,120,213,185,216,235],58,264,[65,92,92],
    (r,c)=>[r?c===5?42:32:23,r===2?blue:ink,r===2||c===5,r<2]);
  T(s,'Action','Approve '+usd(b.spend)+' for '+num(b.total)+' good dies. That covers the '+num(target)+' required with '+num(b.total-target)+' to spare.',
    [58,564,1170,87],25,ink);
  notes(s,['The table shows the smallest whole order that meets the requirement for each wafer size.'],[
    ...source,...tests,...costs,'Ordering 300 mm lots saves $39,000 − $30,000 = $9,000.'
  ]);
}
await D.save(4,{tables:[2,4],shareMedia:true});

