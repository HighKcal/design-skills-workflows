import fs from 'node:fs/promises';
import path from 'node:path';
const [dest, brief] = process.argv.slice(2);
const {photographicDeck, box} = await import(path.resolve('examples/photographs.mjs'));
const {quiet} = await import(path.resolve('tools/engine.mjs'));
const D = await photographicDeck('Barlow Condensed', dest);
const {layout,photo,text,style,notes,save} = D;
const pops = {blob:await fs.readFile(path.join(brief,'pops.png')), w:1536, h:1024, contentType:'image/png'};
const ink='#123872', cream='#FFF3D4', orange='#C6351B', green='#205336';
const T=(s,n,v,x,y,w,h,pt,color=ink,bold=false,alignment='left')=>
  text(s,n,v,box(x,y,w,h),style(pt,color,{bold,alignment,wrap:'none'}));
const P=(s,n,which,x,y,w,h,srcW,srcY=0,tilt=0)=>{
  const fruit=which==='orange';
  const area=[(fruit?430:1091)-srcW/2,srcY,srcW];
  const desc=fruit?'A Blood Orange ice pop with a slice of fresh citrus.':'A Pistachio ice pop with a crust of chopped nuts.';
  const shot=photo(s,pops,n,desc,box(x,y,w,h),area);
  if(tilt)shot.rotation=tilt;
  return shot;
};

const sun='#FFEA68', sea='#9FECED', peach='#FFBE9C';
const tasting='Source: Riva’s tasting log for last weekend. Each visitor received one offer and could buy one pop at a common price.';
const plan='Source: Riva’s weekend plan. Each flavor is considered separately for the same 50 Pool visitors and 50 Pier visitors, with sufficient stock.';
const art='Product photography: the supplied AI-generated ice pops for Riva, cropped from pops.png.';
const standing=(name,bg,label,fg=ink)=>{
  const make=layout(name,{Title:[box(63,33,885,43),style(20,fg,{bold:true,wrap:'none'})]});
  return make(bg,{Title:'RIVA     /     '+label});
};
{
  const s=standing('Summer special',sun,'WEEKEND SPECIAL');
  T(s,'Pick','PICK',55,68,720,160,111,ink,true);
  T(s,'Flavor','PISTACHIO',53,182,806,188,128,ink,true);
  T(s,'Where','Serve it at the Pool and the Pier.',62,400,740,74,37,ink,true);
  T(s,'Weekend forecast','We expect to sell 60 Pistachio pops or 50 Blood Orange pops.',63,516,755,55,23);
  T(s,'Conditions','That assumes 50 offers per counter and the same purchase',63,565,739,52,23);
  T(s,'Rates','rates for each flavor at each counter as last weekend.',63,605,740,53,23);
  P(s,'Weekend flavor','green',800,55,486,813,500,0,14);
  notes(s,['Choose Pistachio for both counters. Its forecast lead is 10 purchases out of 100 offers.'],
    [plan,tasting,'Forecast: Pistachio gives 50 × 90% + 50 × 30% = 60. Blood Orange gives 50 × 80% + 50 × 20% = 50.',art]);
}
{
  const s=layout('Tasting totals',{})(cream,{});
  const C=(n,v,x,y,w,h,p,c=ink,b=false)=>T(s,n,v,x,y,w,h,p,c,b,'center');
  C('Tasting','RIVA     /     LAST WEEKEND’S TASTING',140,33,1000,39,20,ink,true);
  C('Title','BLOOD ORANGE SOLD MORE',75,62,1130,103,59,ink,true);
  C('Volume','We offered each flavor to 120 visitors.',220,168,840,50,25);
  for(const [id,col,x,total,name,line] of [
    ['Orange',orange,250,84,'Blood Orange','100 Pool offers, 20 Pier offers'],
    ['Pistachio',green,650,48,'Pistachio','20 Pool offers, 100 Pier offers']
  ]){
    C(id+' sales',String(total),x,182,380,225,153,col,true);
    C(id+' label',name+' pops sold',x,413,380,61,27,col,true);
    C(id+' offers',line,x,467,380,49,21);
  }
  C('Mix','Both flavors had higher purchase rates at the Pool.',100,556,1080,59,27,ink,true);
  C('Pool advantage','At that counter, Blood Orange got five times as many offers as Pistachio.',80,619,1120,49,21);
  P(s,'Tasting Blood Orange','orange',-136,107,420,715,530,0,15);
  P(s,'Tasting Pistachio','green',996,107,420,715,530,0,-15);
  notes(s,['The tasting totals combine two different mixes of visitors. Blood Orange had more chances to sell at the counter with higher purchase rates.'],
    [tasting,'Blood Orange: 100 + 20 = 120 offers and 80 + 4 = 84 purchases. Pistachio: 20 + 100 = 120 offers and 18 + 30 = 48 purchases. At the Pool, 100 ÷ 20 = 5.',art]);
}
{
  const s=standing('Counter records',sea,'TASTING LOG');
  T(s,'Finding','PISTACHIO LED ON PURCHASE RATE',60,73,1182,110,64,ink,true);
  T(s,'Difference','Pistachio beat Blood Orange by 10 percentage points at both the Pool and the Pier.',63,184,1165,56,24);
  const values=[
    ['Counter','Flavor','Visitors offered','Pops sold','Purchase rate'],
    ['Pool','Blood Orange','100','80','80%'],
    ['Pool','Pistachio','20','18','90%'],
    ['Pier','Blood Orange','20','4','20%'],
    ['Pier','Pistachio','100','30','30%']
  ];
  const columnWidths=[175,260,242,202,275];
  const heights=[62,67,67,67,67];
  const tbl=s.tables.add({name:'Last weekend’s offers and purchases',left:63,top:253,width:1154,height:330,values,rows:5,columns:5,columnWidths});
  const rule={style:'solid',fill:ink,width:1.6};
  for(let r=0;r<5;r++){
    tbl.rows[r].height=heights[r];
    for(let c=0;c<5;c++){
      const cell=tbl.getCell(r,c);
      cell.fill=sea;
      cell.margins={top:1,bottom:1,left:2,right:5};
      cell.anchor='center';
      cell.borders={left:quiet,right:quiet,top:quiet,bottom:[0,2,4].includes(r)?rule:quiet};
      cell.text.style=style(r===0?20:25,ink,{bold:r===0||r===2||r===4,alignment:c<2?'left':'right',verticalAlignment:'middle',wrap:'none'});
    }
  }
  T(s,'Rate definition','Purchase rate = pops sold ÷ visitors offered. Each visitor got one offer at the same price.',63,620,1162,56,21);
  notes(s,['Compare flavors within the Pool and then within the Pier. The raw counts are distinct visitors.'],
    [tasting,'Pool: 80 ÷ 100 = 80% for Blood Orange and 18 ÷ 20 = 90% for Pistachio. Pier: 4 ÷ 20 = 20% and 30 ÷ 100 = 30%, respectively. Both differences are 10 percentage points.']);
}
{
  const s=layout('Forecast by counter',{})(ink,{});
  const C=(n,v,x,y,w,h,p,c=cream,b=false)=>T(s,n,v,x,y,w,h,p,c,b,'center');
  C('Forecast','RIVA     /     THIS WEEKEND’S FORECAST',140,33,1000,39,20,cream,true);
  C('Title','50 OFFERS AT EACH COUNTER',60,62,1160,110,59,cream,true);
  C('Method','We expect 10 more Pistachio sales if each flavor’s purchase rate holds at each counter.',51,176,1178,55,23);
  for(const [name,c,x,count,byPool,byPier] of [
    ['Blood Orange',cream,250,50,'50 × 80% = 40','50 × 20% = 10'],
    ['Pistachio',sun,650,60,'50 × 90% = 45','50 × 30% = 15']
  ]){
    C(name+' total',String(count),x,193,380,217,149,c,true);
    C(name+' units',name+' pops',x,421,380,61,29,c,true);
    for(const [counter,y,eq] of [['Pool',523,byPool],['Pier',582,byPier]]){
      T(s,name+' at the '+counter,counter,x+49,y,77,54,25,sea,true);
      T(s,name+' '+counter+' calculation',eq,x+133,y,205,54,25,cream);
    }
  }
  P(s,'Projected Blood Orange','orange',35,207,224,459,499,0,12);
  P(s,'Projected Pistachio','green',1021,207,224,459,499,0,-12);
  notes(s,['The two forecasts are alternatives for the same 100 visitors. Add expected Pool and Pier purchases within a flavor.'],
    [plan,tasting,'Blood Orange: 50 × 80% = 40 and 50 × 20% = 10. Total: 40 + 10 = 50. Pistachio: 50 × 90% = 45 at the Pool and 50 × 30% = 15 at the Pier. Total: 45 + 15 = 60. Difference: 60 − 50 = 10.',art]);
}
{
  const s=layout('From Pool to Pier',{})(peach,{});
  T(s,'Riva','RIVA     /     POOL & PIER',578,40,665,46,20,ink,true);
  T(s,'Forecast lead','10 MORE POPS',571,86,690,145,81,ink,true);
  T(s,'Lead by counter','Five more at the Pool. Five more at the Pier.',580,238,678,58,26,ink,true);
  T(s,'Forecast condition','That’s Pistachio’s edge if the tasting rates hold',580,337,677,53,24);
  T(s,'Allocation','for 50 offers at each counter.',580,380,670,53,24);
  T(s,'Limit heading','How much can we trust the tasting?',580,454,683,56,27,ink,true);
  T(s,'Nonrandom','We didn’t assign flavors at random. Only 20 people',580,520,679,49,22);
  T(s,'Small counts','got a Pistachio offer at the Pool, and just 20 got',580,558,676,49,22);
  T(s,'Implication','a Blood Orange offer at the Pier. A different crowd',580,596,676,49,22);
  T(s,'Forecast risk','could change the result.',580,634,676,49,22);
  P(s,'Pier special','green',-144,-6,655,944,500,0,18);
  notes(s,['Stock Pistachio for both counters. Count offers and sales separately at each location to compare the weekend with the forecast.'],
    [plan,tasting,'The projected gains are 45 − 40 = 5 at the Pool and 15 − 10 = 5 at the Pier. The 20-person samples were Pool Pistachio and Pier Blood Orange. Nonrandom allocation makes preference and visitor mix hard to separate.',art]);
}

await save(5,{tables:[3],shareMedia:true});
