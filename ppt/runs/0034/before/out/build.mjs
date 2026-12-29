import fs from 'node:fs/promises';
import path from 'node:path';
const [dest,brief] = process.argv.slice(2);
const {photographicDeck,box} = await import(path.resolve('examples/photographs.mjs'));
const {quiet} = await import(path.resolve('tools/engine.mjs'));
const family = 'Instrument Serif';
const D = await photographicDeck(family,dest);
const {layout,photo,text,style,notes,save} = D;
const image=async(name,w,h)=>({blob:await fs.readFile(path.join(brief,name)),w,h,contentType:'image/png'});
const pops=await image('pops.png',1536,1024);
const blue='#093D83', cream='#FFFAED', sea='#BFE8FD', lime='#F0F77F', coral='#FBD4C4', red='#A9250D', green='#2A541E';
const type=(size,color,alignment='left')=>style(size,color,{alignment,verticalAlignment:'middle',wrap:'none'});
const put=(s,key,str,x,y,w,h,pt,ink=blue,align='left')=>text(s,key,str,box(x,y,w,h),type(pt,ink,align));
const flavor=(s,kind,name,cx,cy,h,angle=0)=>{
  const p = kind==='p';
  const width = h/2;
  const desc = p?'Pistachio ice pop coated with chopped pistachios.':'Blood Orange ice pop with a slice of citrus.';
  const item=photo(s,pops,name,desc,box(cx-width/2,cy-h/2,width,h),[p?834:175,0,512]);
  item.rotation=angle;
  return item;
};

const brand='Riva';
const records=[
  {counter:'Pool', flavor:'Pistachio', offers:20, sales:18},
  {counter:'Pool', flavor:'Blood Orange', offers:100, sales:80},
  {counter:'Pier', flavor:'Pistachio', offers:100, sales:30},
  {counter:'Pier', flavor:'Blood Orange', offers:20, sales:4}
];
const plans=['Pistachio','Blood Orange'].map((name)=>{
  const rows=records.filter(r=>r.flavor===name);
  const offers=rows.reduce((v,r)=>v+r.offers,0);
  const units=rows.reduce((v,r)=>v+r.sales,0);
  const rates=rows.map(r=>r.sales/r.offers);
  const each=rates.map(r=>50*r);
  return {name,rows,offers,units,rates,each,total:each[0]+each[1]};
});
const [pistachio,orange]=plans;
const log='Riva, last weekend’s tasting log. Each visitor received one offer. All pops were the same price, and one purchase was one pop.';
const projection='Riva, weekend plan. Offer a single flavor to 50 visitors at the Pool and 50 at the Pier. Stock is sufficient. Retain the observed purchase rate for each flavor at each counter.';
const math='Expected sales equal 50 times the Pool rate plus 50 times the Pier rate. Pistachio yields 50 × 90% + 50 × 30% = 45 + 15 = 60. Blood Orange yields 50 × 80% + 50 × 20% = 40 + 10 = 50.';
const credit='Product photography from Riva’s supplied pops.png. The two ice pops were generated with AI for this fictional resort.';
const line=(s,id,strings,x,y,w,h,pt,color)=>strings.forEach((t,i)=>put(s,id+' '+(i+1),t,x,y+h*i,w,h,pt,color));

{
  const cover=layout('Riva weekend special',{
    Title:[box(51,122,754,247),type(172,blue)]
  });
  const s=cover(lime,{Title:pistachio.name});
  flavor(s,'p','Pistachio at the seaside',1000,358,628,16);
  put(s,'Resort',brand,63,32,212,78,49);
  put(s,'Counters','from Pool to Pier.',61,350,736,123,83);
  put(s,'Decision','Stock Pistachio at both counters this weekend.',65,509,740,63,32);
  line(s,'Forecast',[
    'With 50 offers at each counter and last weekend’s rates,',
    'expect 60 sales for Pistachio and 50 for Blood Orange.'
  ],66,581,730,44,25,blue);
  notes(s,['Choose Pistachio for both counters this weekend. It leads by 10 expected purchases among 100 offers.'],[log,projection,math,credit]);
}

{
  const s=layout('Tasting results',{})(coral,{});
  photo(s,pops,'Blood Orange slice','Close view of the blood orange slice frozen inside the pop.',box(0,0,460,720),[304,27,389]);
  put(s,'Tasting leader','Blood Orange sold more.',441,37,805,110,65,red);
  put(s,'Offer count','At last weekend’s tasting, we offered each flavor to 120 visitors.',446,155,784,56,25,red);
  for(const [plan,cx,ink] of [[orange,614,red],[pistachio,1018,green]]) {
    put(s,plan.name+' sales',String(plan.units),cx-176,215,352,190,130,ink,'center');
    put(s,plan.name,plan.name,cx-185,413,370,71,39,ink,'center');
    const [pool,pier]=plan.rows;
    put(s,plan.name+' by counter',pool.sales+' Pool + '+pier.sales+' Pier',cx-177,483,354,52,25,ink,'center');
  }
  line(s,'Offer mix',[
    'Blood Orange had 100 offers at the Pool to Pistachio’s 20.',
    'Purchase rates there were higher for both flavors than at the Pier.'
  ],446,571,790,48,23,red);
  notes(s,['Blood Orange led by 36 actual purchases. More of its offers went to the counter where visitors bought more often.'],[log,
    'Blood Orange reached 100 + 20 = 120 visitors and sold 80 + 4 = 84 pops. Pistachio reached 20 + 100 = 120 visitors and sold 18 + 30 = 48 pops.',
    'The Pool accounted for 100 of 120 Blood Orange offers and only 20 of 120 Pistachio offers.',credit]);
}
{
  const s=layout('Tasting log',{})(cream,{});
  flavor(s,'b','Orange at the tasting',1117,110,166,27);
  flavor(s,'p','Pistachio at the tasting',1038,103,169,-8);
  put(s,'Tasting comparison','Pistachio had the higher rate.',59,30,945,109,63);
  put(s,'Within counters','It led by 10 percentage points at both the Pool and the Pier.',63,141,886,62,28);
  const values=[
    ['Counter','Flavor','Offers','Sales','Purchase rate'],
    ...records.map(r=>[r.counter,r.flavor,String(r.offers),String(r.sales),r.sales/r.offers*100+'%'])
  ];
  const t=s.tables.add({
    name:'Last weekend’s tasting log',left:64,top:237,width:1152,height:369,values,rows:values.length,columns:5,
    columnWidths:[181,325,163,162,321]
  });
  const rule={style:'solid',fill:blue,width:1.35};
  const subtle={style:'solid',fill:'#CFD3C9',width:0.75};
  for (let r=0;r<5;r++){
    t.rows[r].height=r===0?65:76;
    for (let c=0;c<5;c++){
      const cell=t.getCell(r,c);
      const ink=r===0||c===0||c===2||c===3?blue:r%2===0?red:green;
      cell.fill=cream;
      cell.margins={top:0,bottom:0,left:2,right:2};
      cell.borders={top:quiet,left:quiet,right:quiet,bottom:r%2===0?rule:subtle};
      cell.anchor='center';
      cell.text.style=type(r===0?23:30,ink,c<2?'left':'right');
    }
  }
  put(s,'Definition','Each visitor got one offer at the same price. Purchase rate is sales divided by offers.',63,626,1157,57,23);
  notes(s,['Read the two Pool entries together, then compare the two Pier entries. Pistachio had the higher purchase rate in both places.'],[log,
    'Pool purchase rates were 18 ÷ 20 = 90% for Pistachio and 80 ÷ 100 = 80% for Blood Orange. Pier purchase rates were 30 ÷ 100 = 30% for Pistachio and 4 ÷ 20 = 20% for Blood Orange. Each difference is 10 percentage points.',credit]);
}
{
  const s=layout('Weekend forecast',{})(sea,{});
  put(s,'Prediction','Ten more pops with Pistachio.',40,12,1200,122,78,blue,'center');
  put(s,'Basis','Expected sales with 50 offers per counter at last weekend’s purchase rates',40,139,1200,54,25,blue,'center');
  for(const [letter,plan,cx,imgX,angle,ink] of [
    ['b',orange,1068,745,17,red],['p',pistachio,212,535,-17,green]
  ]){
    flavor(s,letter,plan.name+' on the weekend menu',imgX,442,448,angle);
    put(s,plan.name,plan.name,cx-180,230,360,76,41,ink,'center');
    put(s,plan.name+' expected sales',String(plan.total),cx-171,287,342,215,151,ink,'center');
    plan.rows.forEach(({counter},row)=>{
      const value='50 × '+plan.rates[row]*100+'% = '+plan.each[row];
      put(s,plan.name+' '+counter,counter,cx-142,526+row*58,68,57,28,ink);
      put(s,plan.name+' '+counter+' sales',value,cx-70,526+row*58,214,57,29,ink,'right');
    });
  }
  notes(s,['Use identical offer counts for the two alternatives. Pistachio gains 45 − 40 = 5 expected sales at the Pool and 15 − 10 = 5 at the Pier.'],[log,projection,math,credit]);
}

{
  const s=layout('Weekend choice',{})(blue,{});
  photo(s,pops,'Pistachio topping','Close view of the chopped nuts on the Pistachio pop.',box(711,0,569,720),[810,41,388]);
  put(s,'Order','Stock Pistachio.',61,36,676,91,47,lime);
  line(s,'Sales advantage',[
    'Five more at the Pool.',
    'Five more at the Pier.'
  ],58,148,695,109,70,cream);
  line(s,'Conditions',[
    'We expect 10 more sales than with Blood Orange if each',
    'counter makes 50 offers and last weekend’s rates hold.'
  ],63,391,690,47,26,cream);
  line(s,'Uncertainty',[
    'We didn’t assign flavors at random. We offered Pistachio',
    'to just 20 visitors at the Pool and Blood Orange to just 20',
    'at the Pier. A different crowd could change the result.'
  ],63,518,690,46,25,cream);
  notes(s,['Offer Pistachio at both counters. Actual sales may differ from the forecast. A difference in who received each offer may have contributed to the rates.'],[log,projection,math,
    'Riva reported nonrandom allocation. The two small groups were 20 Pistachio offers at the Pool and 20 Blood Orange offers at the Pier. These observations cannot establish a causal preference.',credit]);
}
await save(5,{tables:[3],shareMedia:true});
