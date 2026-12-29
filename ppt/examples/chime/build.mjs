import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const [dest,mode='area',...extra]=process.argv.slice(2);
assert(dest && ['band','area','expand'].includes(mode) && !extra.length);
const brief='research/series12/orders/brief';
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

const source="Chime purchase request, a fictional example. Quotes and terms from research/series12/orders/brief/request.md. Prices are final in US dollars. Both offers cover the same approved part and delivery date, with sufficient supply.";
const illustration="disc.png is an illustration created in OpenAI ImageGen for the Chime exercise. No die location or color represents an actual test result. The original wafer pattern is decorative.";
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
assert.deepEqual([target,a.usable,a.lots,a.total-target,a.spend,b.usable,b.lots,b.total-target,b.spend],
  [10500,5184,3,5052,39000,5508,2,516,30000]);
const num=n=>n.toLocaleString('en-US');
const usd=n=>'$'+num(n);

const tested=rows.map(r=>r.mm+' mm lots each provide '+num(r.w)+' × '+num(r.d)+' × '+r.y+'% = '+num(r.usable)+' tested good dies for '+usd(r.price)+'.');
const orders=rows.map(r=>r.mm+' mm requires '+r.lots+' lots. '+r.lots+' × '+num(r.usable)+' = '+num(r.total)+' good dies, or '+num(r.total-target)+' above target. '+r.lots+' × '+usd(r.price)+' = '+usd(r.spend)+'.');
const savings=usd(a.spend)+' − '+usd(b.spend)+' = '+usd(a.spend-b.spend)+' saved.';
const gap="Two 200 mm lots give 2 × 5,184 = 10,368 good dies for $26,000. The gap is 10,500 − 10,368 = 132. The extra lot raises the cost to $39,000. 5,184 − 132 = 5,052 surplus.";

function table(s,name,values,widths,x,y,heights,styleCell,center=false){
  const sum=ns=>ns.reduce((a,n)=>a+n);
  const grid=s.tables.add({name,left:x,top:y,width:sum(widths),height:sum(heights),values,
    rows:values.length,columns:widths.length,columnWidths:widths});
  for(let r=0;r<values.length;r++){
    grid.rows[r].height=heights[r];
    for(let c=0;c<widths.length;c++){
      const cell=grid.getCell(r,c);
      const [font,color,weight,edge,bg=paper]=styleCell(r,c);
      const rule={style:'solid',fill:r?'#9299AE':ink,width:r?1:2};
      cell.margins={left:5,right:5,top:1,bottom:1};
      cell.fill=bg;
      cell.anchor='center';
      cell.borders={left:quiet,top:quiet,right:quiet,bottom:edge?rule:quiet};
      cell.text.style=fmt(font,color,weight,c?(center?'center':'right'):'left');
    }
  }
}

const series=(title,field,format=num)=>[title,...rows.map(r=>format(r[field]))];
const offers=[
  series('Wafer diameter','mm',n=>n+' mm'),
  series('Price per lot','price',usd),
  series('Wafers per lot','w'),
  series('Dies per wafer','d'),
  series('Measured test yield','y',n=>n+'%'),
  series('Good dies per lot','usable')
];

const cuts=[212,288,364,440,516,591,667,743,819,894,970,1046];
function band(s,x0,y,width,gutter){
  const k=(width-10*gutter)/(cuts.at(-1)-cuts[0]);
  for(let i=0;i<11;i++){
    const x=cuts[i],w=cuts[i+1]-x;
    Q(s,'Die strip '+(i+1),'Strip '+(i+1)+' of 11. Its twelve squares represent twelve good dies needed to fill the order.',
      [x0+(x-cuts[0])*k+i*gutter,y,w*k,226*k],[x,456,w]);
  }
}

function shadow(s,x,y,size,cols,rows,key){
  assert(cols<=6 && rows<=6 && cols>0 && rows>0);
  Q(s,'Surplus '+key,cols*rows+' of 5,052 surplus good dies in '+cols+' columns and '+rows+' rows.',
    [x,y,cols*size,rows*size],[819+(6-cols)*37.9,795+(6-rows)*37.7,cols*37.9]);
}
function lot(s,X,Y,u,wide){
  const nx=wide?18:12, ny=wide?8:12;
  const w=wide?22:12, h=wide?6:11;
  const n=w*h;
  assert.equal(n,132);
  Q(s,'Needed',n+' good dies needed in the upper left, '+w+' across and '+h+' down.',
    [X,Y,u*w,u*h],wide?[212,456,834]:[402,418,454]);
  let total=n;
  for(let j=0;j<nx;j++)for(let i=0;i<ny;i++){
    const l=j*6,t=i*6;
    const dark=(x,y,c,r,id)=>{
      if(c<=0 || r<=0) return;
      shadow(s,X+x*u,Y+y*u,u,c,r,[j,i,id].join('-'));
      total+=c*r;
    };
    if(l>=w || t>=h) dark(l,t,6,6,'group');
    else{
      dark(w,t,l+6-w,Math.min(h-t,6),'edge');
      dark(l,h,6,t+6-h,'below');
    }
  }
  assert.equal(total,a.usable);
}

{
 const s=page(black,{});
 Q(s,'Rim','An arc of silicon rises from below the page.',[0,295,1280,425],[38,0,1178]);
 T(s,'Order','Approve two 300 mm lots',[53,91,747,134],56,white,true);
 T(s,'Budget',usd(b.spend),[811,75,408,147],88,lemon,true,'right');
 T(s,'Need','Chime needs at least 10,500 good dies.',[56,32,620,66],23,white);
 T(s,'Count',num(b.total)+' tested good dies',[731,225,488,70],26,white,true,'right');
 T(s,'Terms','Buy whole lots of one wafer size.',[55,225,642,70],25,white);
 notes(s,['Approve two lots of 300 mm wafers. The total is $30,000 for 11,016 good dies.'],
  [source,conditions,...orders,savings,illustration+' A crop of the upper part of one wafer introduces the order.']);
}

{
 const s=page(paper,{});
 T(s,'Lead','The 300 mm lot gives us\n324 more good dies',[55,23,558,158],42,ink,true);
 T(s,'Tested','Every lot has been tested. Within each size,\nall lots have the same count of good dies.',[60,187,521,80],21,ink);
 Q(s,'Small','A 200 mm wafer.',[590,142,228,114],[0,0,1254]);
 Q(s,'Large','A 300 mm wafer.',[878,85,342,171],[0,0,1254]);
 table(s,'Tested lots and final quotes',offers,[472,345,345],59,256,[63,64,64,64,64,96],
  (r,c)=>[r===5?32:24,r===5?blue:ink,r===0||r===5,r<5],true);
 notes(s,['Each 300 mm wafer carries more dies. Despite the lower test yield and fewer wafers, that lot delivers 324 more good dies.'],
  [source,...tested,'Yield is the measured share that passed. Lots of the same wafer size have identical confirmed counts. 5,508 − 5,184 = 324.',
   illustration+' The two upper halves scale the outside diameter in a ratio of 2 to 3. The pattern does not show the number of dies.']);
}

if(mode==='area'){
 const s=page(black,{});
 T(s,'Size','Two 200 mm lots fall',[55,19,541,77],34,white,true);
 T(s,'Shortfall','132 dies short',[50,93,552,123],67,lemon,true);
 T(s,'Offer','The two lots cost $26,000.',[57,231,532,58],28,white,true);
 T(s,'Quantity','2 × 5,184 = 10,368 of 10,500 good dies',[57,289,544,56],23,white);
 T(s,'Third lot','A third lot costs $13,000.',[57,387,537,83],34,white,true);
 T(s,'Usage','We need only the 132 good dies\nin the top left. Each square counts\nas one good die.',[58,484,519,150],25,white);
 T(s,'Legend','Third lot of 200 mm wafers',[636,11,352,63],22,white,true);
 T(s,'Total','5,184 good dies',[993,11,229,63],22,white,true,'right');
 lot(s,637,77,8.12,false);
 T(s,'Needed','12 × 11 needed',[637,662,265,52],22,lemon,true);
 T(s,'Waste','5,052 left over',[914,662,308,52],22,white,true,'right');
 notes(s,['We need only 132 good dies from a whole additional lot.'],[source,conditions,tested[0],gap,
   illustration+' A 72 by 72 count of the third lot. The bright 12 by 11 crop in the upper left counts the shortfall. Repeated dark crops of the same image count all 5,052 surplus dies.']);
}else{
 const s=page(black,{});
 T(s,'Shortfall','132 dies short',[49,25,614,135],75,lemon,true);
 T(s,'Offer','Two 200 mm lots cost $26,000.',[694,28,525,59],29,white,true,'right');
 T(s,'Quantity','2 × 5,184 = 10,368 of 10,500 good dies',[629,91,590,58],23,white,false,'right');
 band(s,59,180,1162,14);
 T(s,'Key','Each square stands for one more good die we need.',[60,466,835,55],22,white);
 T(s,'Legend','11 strips × 12 = 132',[853,466,369,55],22,lemon,true,'right');
 if(mode==='band'){
   T(s,'Third lot','A third lot costs $13,000.',[58,549,552,95],37,white,true);
   T(s,'Waste','It adds 5,184 good dies.\nWe would have 5,052 left over.',[613,546,605,111],27,white,true,'right');
 }else{
   T(s,'Third lot','To fill this gap, we have to buy a third lot.',[57,543,1168,122],44,white,true);
 }
 notes(s,['The third lot would add $13,000 to the $26,000 cost of the first two lots.'],
  [source,conditions,tested[0],gap,illustration+' Eleven adjacent crops, each two columns by six rows, represent the 132 good dies still needed.']);
}

if(mode==='expand'){
 const s=page(black,{});
 T(s,'Head','A third 200 mm lot adds 5,184 good dies',[54,11,920,103],42,white,true);
 T(s,'Price','$13,000',[985,9,236,106],46,lemon,true,'right');
 lot(s,58,121,10.78,true);
 T(s,'Legend','We need the 132 in the top left.',[59,651,555,58],24,white,true);
 T(s,'Surplus','The other 5,052 are surplus.',[648,651,574,58],24,white,true,'right');
 notes(s,['The extra lot more than fills the gap. It costs $13,000 even though we need only 132 dies.'],[source,conditions,tested[0],gap,
   illustration+' This view places the previous 22 by 6 group into a 108 by 48 count of all 5,184 good dies from one more lot. Dark areas repeat the same six-by-six sample to count the 5,052 surplus.']);
}

{
 const s=page(paper,{});
 T(s,'Approval','Two 300 mm lots save $9,000',[54,33,1160,137],65,blue,true);
 T(s,'Same parts','Both suppliers deliver the same approved part on the same date.',[59,175,1160,63],25,ink);
 const values=[['Wafer size','Lots','Good dies','Surplus','Price per lot','Order cost'],
    ...rows.map(r=>[r.mm+' mm',num(r.lots),num(r.total),num(r.total-target),usd(r.price),usd(r.spend)])];
 table(s,'Lowest qualifying order in each size',values,[180,115,210,185,222,248],55,277,[60,89,89],
     (r,c)=>[r?c===5?39:32:22,r===2?blue:ink,r===2||c===5,r<2]);
 T(s,'Order','Approve $30,000 for 11,016 tested good dies.',[58,551,1160,74],33,ink,true);
 T(s,'Excess','We need 10,500. The 516 extra dies have no resale value.',[60,623,1160,55],23,ink);
 notes(s,['Buy only one size. The lower lot price does not give Chime the lower qualifying order cost.'],
   [source,conditions,...tested,...orders,savings]);
}

const count=mode==='expand'?5:4;
await D.save(count,{tables:[2,count],shareMedia:true});
