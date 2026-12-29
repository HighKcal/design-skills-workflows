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

const source="Chime’s fictional purchase brief and supplier quotes. Prices are final in US dollars. Both offers cover the same approved part and delivery date, with sufficient supply.";
const illustration="Chime supplied disc.png, an AI illustration. Its colors, pattern and apparent diameter convey no test results or dimensions.";
const conditions="Chime needs at least 10,500 tested good dies. Buy whole lots of one size at minimum total cost. Surplus dies have no resale value.";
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


const tested=rows.map(r=>r.mm+' mm lots each provide '+num(r.w)+' × '+num(r.d)+' × '+r.y+'% = '+num(r.usable)+' tested good dies for '+usd(r.price)+'.');
const orders=rows.map(r=>r.mm+' mm requires '+r.lots+' lots. '+r.lots+' × '+num(r.usable)+' = '+num(r.total)+' good dies, or '+num(r.total-target)+' above target. '+r.lots+' × '+usd(r.price)+' = '+usd(r.spend)+'.');
const savings=usd(a.spend)+' − '+usd(b.spend)+' = '+usd(a.spend-b.spend)+' saved.';
const detail=layout('Purchase comparison',{
  Title:[box(55,19,1170,120),fmt(51,ink,true),'title'],
  OrderConditions:[box(60,137,1160,65),fmt(24,ink),'body']
});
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
  Q(s,'Wafer detail','Iridescent surface of an illustrated wafer.',[530,0,750,720],[0,0,922]);
  T(s,'Minimum','Chime needs at least '+num(target)+' good dies',[61,46,545,76],26,white);
  T(s,'Approval','Approve two\n300 mm lots',[55,129,490,257],77,white,true);
  T(s,'Total price',usd(b.spend),[51,404,496,208],121,lemon,true);
  T(s,'Delivery',num(b.total)+' tested good dies at the lowest cost',[61,598,495,72],23,white);
  notes(s,['Approve the two 300 mm lots.'],[source,conditions,...orders,savings,illustration+' The cover enlarges the upper left of the wafer.']);
}
{
  const s=detail(paper,{
    Title:'Each 300 mm lot delivers '+num(b.usable-a.usable)+' more good dies',
    OrderConditions:'Every lot has been tested. Both offers deliver the same approved part on the same date.'
  });
  const series=(title,field,format=num)=>[title,...rows.map(r=>format(r[field]))];
  table(s,'Tested lots and final quotes',[
    series('Wafer diameter','mm',n=>n+' mm'),
    series('Wafers per lot','w'),
    series('Dies per wafer','d'),
    series('Actual test yield','y',n=>n+'%'),
    series('Price per lot','price',usd),
    series('Good dies per lot','usable')
  ],[455,345,360],60,229,[70,70,70,70,70,96],
     (r,c)=>[r===5?38:26,r===5?blue:ink,r===0||r===5,r<5]);
  notes(s,['Yield is the fraction that passed testing. All lots of the same size have the same confirmed count.'],
    [source,...tested,num(b.usable)+' − '+num(a.usable)+' = '+num(b.usable-a.usable)+' additional good dies per 300 mm lot.']);
}
{
  const s=page(black,{});
  T(s,'Shortfall',num(short)+' dies short',[53,11,650,145],88,lemon,true);
  T(s,'Quote','Two 200 mm lots cost '+usd(a.price*2)+'.',[732,23,500,60],29,white,true);
  T(s,'Tested count','2 × '+num(a.usable)+' = '+num(a.usable*2)+' of '+num(target)+' good dies',[733,87,496,58],25,white);
  // Each native crop spans two columns by six rows of the supplied image.
  const cuts=[212,288,364,440,516,591,667,743,819,894,970,1046];
  const gutter=16;
  const k=(1160-10*gutter)/(cuts.at(-1)-cuts[0]);
  const h=226*k;
  for(let i=0;i<11;i++){
    const x=cuts[i],w=cuts[i+1]-x;
    Q(s,'Die strip '+(i+1),'Strip '+(i+1)+' of 11. Its twelve squares stand for twelve more good dies needed.',
      [60+(x-cuts[0])*k+i*gutter,177,w*k,h],[x,456,w]);
  }
  T(s,'Key','Each square represents one more good die Chime needs.',[60,461,728,64],23,white);
  T(s,'Count','11 strips × 12 squares = '+num(short),[812,461,408,64],23,lemon,true,'right');
  T(s,'Impact','Chime would need a third 200 mm lot for '+usd(a.price)+'.',[57,550,1173,126],47,white,true);
  notes(s,['The two 200 mm lots fall short even though they cost less than the proposed order. Chime cannot split a lot or mix sizes.'],[
    source,conditions,tested[0],
    'Two lots cost 2 × $13,000 = $26,000 and supply 2 × 5,184 = 10,368 good dies. The shortfall is 10,500 − 10,368 = 132. A third lot adds $13,000.',
    illustration+' Eleven adjacent crops of two columns and six rows form a count of 132. Each square represents an additional good die needed across the order. The strips show no defect locations.'
  ]);
}
{
  const s=detail(paper,{
    Title:'Two 300 mm lots save '+usd(a.spend-b.spend),
    OrderConditions:'Chime needs at least '+num(target)+' good dies and must buy whole lots of one wafer size.'
  });
  const values=[['Wafer size','Lots','Good dies','Surplus','Price per lot','Order cost'],
    ...rows.map(r=>[r.mm+' mm',num(r.lots),num(r.total),num(r.total-target),usd(r.price),usd(r.spend)])];
  table(s,'Lowest qualifying order in each size',values,[180,115,210,185,222,248],60,238,[70,99,99],
     (r,c)=>[r?c===5?43:32:23,r===2?blue:ink,r===2||c===5,r<2]);
  T(s,'Decision','Approve '+usd(b.spend)+' for '+num(b.total)+' tested good dies.',[60,538,1160,79],34,ink,true);
  T(s,'Surplus','The '+num(b.total-target)+' extra dies have no resale value.',[61,615,1160,56],24,ink);
  notes(s,['Compare the minimum whole-lot orders meeting the target.'],[source,conditions,...tested,...orders,savings]);
}
await D.save(4,{tables:[2,4],shareMedia:true});

