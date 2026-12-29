import fs from 'node:fs/promises';
import path from 'node:path';
const [dest, brief] = process.argv.slice(2);
const { photographicDeck, box } = await import(path.resolve('examples/photographs.mjs'));
const { quiet } = await import(path.resolve('tools/engine.mjs'));
const family = 'Instrument Serif';
const D = await photographicDeck(family,dest);
const {layout,photo,text,style,notes,save}=D;
const pops={blob:await fs.readFile(path.join(brief,'pops.png')),w:1536,h:1024,contentType:'image/png'};
const sea='#062D3C', pool='#A9E3E7', cream='#FFF6DE', green='#315D22', lime='#E5F28C';
const tx=(slide,id,copy,x,y,w,h,pt,col=sea,alignment='left',italic=false)=>text(slide,id,copy,box(x,y,w,h),style(pt,col,{alignment,italic,wrap:'none'}));
const pop=(slide,id,p,x,y,h,angle=0)=>{let width=510,ox=p?836:177;
  let pic=photo(slide,pops,id,p?'Pistachio ice pop with chopped nuts':'Blood Orange ice pop with a citrus slice',box(x,y,h*width/1024,h),[ox,0,width]);
  if(angle)pic.rotation=angle;
  return pic;
};
const peach='#FFD0B5', terracotta='#9C2813', red='#FF9F7E', deepGreen='#183F22';
const sources = {
  figure:'Product photography supplied by Riva. Both ice pop images were generated with AI for the fictional resort.',
  data:'Riva’s tasting log covers last weekend. Each visitor received one offer and could buy one ice pop at the same price.',
  plan:'Riva’s weekend plan calls for one flavor at both counters, 50 visitors at each counter, enough stock and the same price.'
};
const data = [
  {counter:'Pool',flavor:'Blood Orange',offers:100,sales:80},
  {counter:'Pool',flavor:'Pistachio',offers:20,sales:18},
  {counter:'Pier',flavor:'Blood Orange',offers:20,sales:4},
  {counter:'Pier',flavor:'Pistachio',offers:100,sales:30}
].map(d=>({...d,rate:100*d.sales/d.offers,forecast:50*d.sales/d.offers}));
const results=['Blood Orange','Pistachio'].map(flavor=>{
  const [pool,pier]=data.filter(d=>d.flavor===flavor);
  return {flavor,pool,pier,sold:pool.sales+pier.sales,expected:pool.forecast+pier.forecast};
});
const [blood,pistachio]=results;
const margin=pistachio.expected-blood.expected;
const math=results.map(r=>'For '+r.flavor+', 50 × '+r.pool.rate+'% at the Pool + 50 × '+r.pier.rate+'% at the Pier = '+r.pool.forecast+' + '+r.pier.forecast+' = '+r.expected+' purchases.').join(' ');


{
  const s=layout('Riva weekend special',{})(lime,{});
  photo(s,pops,'Weekend Pistachio','Pistachio ice pop with a crust of chopped pistachios and beads of condensation.',box(743,21,537,699),[839,0,502]);
  const center=(name,copy,y,h,pt,col=deepGreen,italic=false)=>tx(s,name,copy,20,y,741,h,pt,col,'center',italic);
  center('Resort','Riva',31,83,47,deepGreen,true);
  center('Season','THIS WEEKEND’S ICE POP',124,39,17);
  center('Recommendation','Pistachio',162,238,140,deepGreen,true);
  center('Counters','for the Pool and the Pier',394,82,44);
  center('Forecast','We expect to sell '+pistachio.expected+' Pistachio pops or '+blood.expected+' Blood Orange pops.',519,57,24);
  center('Volume plan','That assumes 50 offers per counter and last weekend’s',585,51,21);
  center('Rate condition','purchase rates for each flavor at each counter.',625,58,21);
  notes(s,['Serve Pistachio at both counters for an expected '+margin+' more sales. The two forecasts are alternatives for the same 100 visitors.'],[sources.plan,sources.data,math,sources.figure]);
}

const compare=layout('Two flavors, one weekend',{});
function comparison(projected) {
  const s=compare(projected?sea:peach,{});
  const base=projected?cream:sea,label=projected?pool:sea;
  tx(s,'Headline',projected?'Ten more pops with Pistachio':'Blood Orange sold more last weekend',25,4,1230,104,59,base,'center');
  tx(s,'Offer mix',projected?'Expected sales with 50 offers per counter at last weekend’s rates':'The Pool had higher purchase rates for both flavors. It got 100 of Blood Orange’s 120 offers.',35,110,1210,51,24,label,'center',true);
  for(const [i,r] of results.entries()){
    const name=r.flavor;
    photo(s,pops,(projected?'Forecast for ':'Tasting of ')+name,name+' ice pop, '+(i?'topped with chopped nuts.':'with a slice of citrus inside.'),box(i?617:310,174,353,546),[i?837:177,0,504]);
    const x=i?955:14,w=311,ink=projected?(i?lime:red):(i?deepGreen:terracotta);
    const count=projected?r.expected:r.sold;
    const a=projected?r.pool.forecast:r.pool.sales,b=projected?r.pier.forecast:r.pier.sales;
    tx(s,name+' flavor',name,x,198,w,67,35,ink,'center',true);
    tx(s,name+' total',String(count),x,226,w,230,139,ink,'center');
    tx(s,name+' sales',a+' + '+b+' pops',x,450,w,61,28,base,'center');
    for(const [j,d] of [r.pool,r.pier].entries()){
      const y=552+j*53,delta=projected?46:68;
      tx(s,name+' '+d.counter+' location',d.counter,x+delta,y,71,45,22,label);
      tx(s,name+' '+d.counter+' figures',projected?'50 × '+d.rate+'% = '+d.forecast:d.sales+' of '+d.offers,x+delta+79,y,170,51,22,base);
    }
  }
  if(projected) notes(s,['Under equal offers, the higher purchase rate adds five projected sales at each counter. Only one flavor is served in either scenario.'],[sources.plan,sources.data,math,'The expected gain is '+pistachio.expected+' − '+blood.expected+' = '+margin+' pops.',sources.figure]);
  else notes(s,['The two totals reflect different mixes of counter traffic. Blood Orange had 100 offers at the Pool and 20 at the Pier. Pistachio had 20 at the Pool and 100 at the Pier.'],[sources.data,'Sales out of offers, Pool then Pier. Blood Orange sold 80 + 4 = 84 of 120. Pistachio sold 18 + 30 = 48 of 120. Both sold at higher rates at the Pool.',sources.figure]);
}
comparison(false);

{
  const s=layout('Tasting ledger',{})(cream,{});
  tx(s,'Headline','Pistachio’s edge at each counter',30,14,1220,107,55,sea,'center');
  tx(s,'Denominator','Purchase rate = pops sold ÷ visitors offered that flavor',30,117,1220,59,25,sea,'center',true);
  const values=[['Counter','Flavor','Offered','Sold','Rate'],...data.map(d=>[d.counter,d.flavor,String(d.offers),String(d.sales),d.rate+'%'])];
  const columnWidths=[137,224,128,108,116],height=388;
  const tbl=s.tables.add({name:'Riva tasting log',left:60,top:210,width:713,height,values,rows:values.length,columns:5,columnWidths});
  const rule={style:'solid',fill:'#7B947D',width:1.3};
  for(const [r,row] of values.entries()){
    tbl.rows[r].height=r?81:64;
    for(const [c,val] of row.entries()){
      const cell=tbl.getCell(r,c);
      cell.fill=cream;
      cell.margins={top:0,bottom:0,left:4,right:8};
      cell.borders={left:quiet,top:(r===1||r===3)?rule:quiet,bottom:[0,2,4].includes(r)?rule:quiet,right:quiet};
      cell.anchor='center';
      cell.text.style=style(r?24:21,r&&c===4?(r%2===0?green:terracotta):sea,{italic:r===0,alignment:c<2?'left':'right',verticalAlignment:'middle',wrap:'none'});
    }
  }
  tx(s,'Tasting details','Each visitor got one offer at the same price.',60,627,732,59,21,sea,'left',true);
  tx(s,'Rate gap','+10',788,174,465,185,105,green,'center');
  tx(s,'Rate units','percentage points',788,343,465,66,31,green,'center',true);
  tx(s,'Where it held','at both counters',788,401,465,60,26,green,'center');
  photo(s,pops,'Pistachio close-up','Chopped pistachios on the top of the green ice pop.',box(823,481,400,239),[840,0,500]);
  notes(s,['Both purchase rates were ten percentage points higher for Pistachio. More of the offers went to Blood Orange at the Pool, where both flavors were more likely to sell.'],[sources.data,'At the Pool, 80/100 = 80% for Blood Orange and 18/20 = 90% for Pistachio. At the Pier, 4/20 = 20% and 30/100 = 30%, respectively. 90% − 80% = 30% − 20% = 10 percentage points.',sources.figure]);
}
comparison(true);

{
  const s=layout('The weekend order',{})(pool,{});
  pop(s,'Pistachio by the Pool',1,45,83,548,-8);
  pop(s,'Pistachio on the Pier',1,962,83,548,8);
  const line=(id,copy,y,h,pt,italic=false)=>tx(s,id,copy,310,y,660,h,pt,sea,'center',italic);
  line('Resort','Riva',32,76,44,true);
  line('Choice','Pistachio, please.',133,135,70,true);
  line('Pool gain','Five more pops at the Pool.',278,74,38);
  line('Pier gain','Five more at the Pier.',343,74,38);
  line('Comparison','We expect ten more sales than with Blood Orange.',434,47,22,true);
  line('Sampling','We didn’t assign flavors at random. We offered Pistachio',504,44,21);
  line('Small groups','to just 20 visitors at the Pool and Blood Orange to just 20',544,44,21);
  line('Caveat','at the Pier. A different crowd could change the rates.',584,47,21);
  notes(s,['Choose Pistachio at both counters. The expected lift depends on the observed rates holding for this weekend’s guests. The tasting cannot establish that flavor alone caused the differences.'],[sources.data,sources.plan,'At the Pool, 45 − 40 = 5 additional expected purchases. At the Pier, 15 − 10 = 5 more. The tasting was not randomized. Two groups had only 20 visitors each.',sources.figure]);
}
await save(5,{tables:[3],shareMedia:true});
