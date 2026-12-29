import fs from 'node:fs/promises';
import path from 'node:path';
const [dest,brief] = process.argv.slice(2);
const {photographicDeck,box} = await import(path.resolve('examples/photographs.mjs'));
const {quiet} = await import(path.resolve('tools/engine.mjs'));
const D = await photographicDeck('Barlow Condensed',dest);
const {layout,photo,text,style,notes,save}=D;
const sheet = {blob:await fs.readFile(path.join(brief,'pops.png')),w:1536,h:1024,contentType:'image/png'};
const sea='#053CC7',cream='#FFF4D9',mint='#D3FF92',melon='#FFA98B', ink='#082F8E', red='#BD340B', leaf='#315511';
const write=(s,n,value,x,y,w,h,pt,color=cream,bold=true,alignment='left')=>
  text(s,n,value,box(x,y,w,h),style(pt,color,{bold,alignment,wrap:'none'}));
const place=(s,n,green,frame,region,rotation=0)=>{
  const alt=green?'Pistachio ice pop topped with chopped nuts.':'Blood Orange ice pop with a bright citrus slice.';
  const item=photo(s,sheet,n,alt,frame,region);
  if(rotation) item.rotation=rotation;
};
const full=(s,n,green,x,y,h,angle=0)=>place(s,n,green,box(x,y,h*530/1024,h),[green?825:165,0,530],angle);

const poolBlue='#A4EDFC';
const offers=50;
const flavors=[
  {name:'Blood Orange',green:false,accent:red,tint:melon,pool:[100,80],pier:[20,4]},
  {name:'Pistachio',green:true,accent:leaf,tint:mint,pool:[20,18],pier:[100,30]}
];
const rate=([offered,sold])=>sold/offered;
const percent=record=>Math.round(100*rate(record))+'%';
const brand=(s,x,y,c)=>write(s,'Resort','RIVA',x,y,145,64,36,c);
const frameTitle=(name,bounds,pt,c,alignment='left')=>layout(name,{Title:[bounds,style(pt,c,{bold:true,alignment,wrap:'none'})]});
const source='Riva tasting log, last weekend. Each visitor received one offer and could buy one pop at the same price. Visitors appear only once.';
const plan='Riva weekend plan. Offer the same flavor to 50 Pool visitors and 50 Pier visitors, with sufficient stock. Hold each flavor’s purchase rate constant within each counter.';
const arithmetic='Blood Orange: 50 × (80/100) + 50 × (4/20) = 40 + 10 = 50. Pistachio: 50 × (18/20) + 50 × (30/100) = 45 + 15 = 60. Expected difference: 60 − 50 = 10 pops.';
const art='Riva supplied both AI-generated product photographs for this fictional campaign.';
const forecast=(s,role,value,x,y,w,pt=23,color=ink)=>write(s,role,value,x,y,w,49,pt,color,false);
{
  const s=frameTitle('Weekend special',box(42,119,718,208),136,ink)(poolBlue,{Title:'PISTACHIO'});
  place(s,'Pistachio by the pool',true,box(708,36,572,684),[831,0,417]);
  brand(s,52,34,ink);
  write(s,'Route','FROM POOL TO PIER',52,319,676,112,64,ink);
  write(s,'Recommendation','Serve Pistachio at both counters this weekend.',54,484,666,54,25,ink);
  forecast(s,'Offer plan','With 50 offers at each counter, we expect to sell',54,549,665);
  forecast(s,'Expected purchases','60 Pistachio pops or 50 Blood Orange pops. That assumes',54,588,665);
  forecast(s,'Condition','both flavors keep their purchase rates at each counter.',54,627,665);
  notes(s,['Choose Pistachio for both the Pool and the Pier. The two forecasts are alternatives for the same 100 offers.'],[source,plan,arithmetic,art]);
}
{
  const s=frameTitle('Last weekend',box(28,14,1224,106),62,cream,'center')(sea,{Title:'BLOOD ORANGE SOLD MORE'});
  write(s,'Tasting offers','Last weekend, we offered each flavor to 120 visitors, split unevenly between the two counters.',40,122,1200,51,24,cream,false,'center');
  full(s,'Blood Orange tasting',false,396,198,465,20);
  full(s,'Pistachio tasting',true,642,198,465,-20);
  for (const {name,green,tint:accent,pool:[,pool],pier:[,pier]} of flavors){
    const x=green?913:22, total=pool+pier;
    const label=(n,v,y,h,pt,col,b=true)=>write(s,name+' '+n,v,x,y,345,h,pt,col,b,'center');
    label('flavor',name.toUpperCase(),215,54,33,accent);
    label('pops',String(total),264,231,154,cream);
    label('unit','POPS SOLD',497,49,24,cream);
    label('purchases',pool+' at the Pool + '+pier+' at the Pier',570,52,22,cream,false);
  }
  notes(s,['Blood Orange led in total units. The two flavors had equal numbers of offers overall, with very different mixes of Pool and Pier visitors.'],[source,'Blood Orange: 100 + 20 = 120 offers, 80 + 4 = 84 purchases. Pistachio: 20 + 100 = 120 offers, 18 + 30 = 48 purchases.',art]);
}
const compare=frameTitle('Counter comparison',box(45,23,1175,89),48,ink);
{
  const s=compare('#FFE0D3',{Title:'PISTACHIO HAD THE HIGHER RATE'});
  place(s,'Blood Orange at the Pool',false,box(917,0,363,720),[190,115,319]);
  forecast(s,'Rate comparison','Last weekend, Pistachio led by 10 percentage points at both counters.',48,114,868,21);
  const values=[
    ['COUNTER','FLAVOR','OFFERS','SOLD','RATE'],
    ...['Pool','Pier'].flatMap(counter=>flavors.map(flavor=>{
      const record=flavor[counter.toLowerCase()];
      return [counter,flavor.name,...record.map(String),percent(record)];
    }))
  ];
  const columnWidths=[162,245,139,130,155];
  const tbl=s.tables.add({name:'Last weekend’s tasting log',left:48,top:201,width:831,height:330,values,rows:5,columns:5,columnWidths});
  values.forEach((row,r)=>{
    tbl.rows[r].height=r===0?58:68;
    row.forEach((value,c)=>{
      const cell=tbl.getCell(r,c);
      cell.fill=r===0?ink:(r<3?cream:'#FFEDDE');
      cell.borders={left:quiet,right:quiet,bottom:quiet,top:quiet};
      cell.margins={left:15,right:15,top:1,bottom:1};
      cell.anchor='center';
      cell.text.style=style(r===0?19:23,r===0?cream:c===4?(r%2?red:leaf):ink,
        {bold:r===0||c===4,alignment:c<2?'left':'right',wrap:'none',verticalAlignment:'middle'});
    });
  });
  write(s,'Where both sold well','Both flavors had higher purchase rates at the Pool.',48,568,850,50,24,ink);
  forecast(s,'Unequal mix','Blood Orange got 100 of its 120 offers there. Pistachio got just 20.',48,618,859,22);
  notes(s,['Read each pair of rows together. The flavor with the higher purchase rate at each counter had fewer offers at the counter where both sold more often.'],[source,'Purchase rate = pops sold divided by visitors offered that flavor at the counter. Pool: 80/100 = 80% and 18/20 = 90%. Pier: 4/20 = 20% and 30/100 = 30%. The difference is 10 percentage points at each counter.',art]);
}
{
  const s=compare(cream,{Title:'PISTACHIO LEADS BY 10 POPS IN THE FORECAST'});
  forecast(s,'Forecast basis','With 50 offers per counter and last weekend’s rates, we expect five more sales at each.',49,119,1180,24);
  for (const [x,label,w] of [[375,'POOL',225],[653,'PIER',225],[952,'TOTAL POPS',278]]) {
    write(s,'Expected at '+label,label,x,204,w,46,24,ink,true,'center');
  }
  for (const {name,green:pistachio,accent,pool:poolRecord,pier:pierRecord} of flavors){
    const y=pistachio?486:283;
    const pool=offers*rate(poolRecord), pier=offers*rate(pierRecord), total=pool+pier;
    full(s,name+' forecast',pistachio,106,y-89,290,-90);
    write(s,name+' label',name.toUpperCase(),24,y+124,313,43,25,accent,true,'center');
    write(s,name+' pool',String(pool),375,y-17,225,130,85,accent,true,'center');
    write(s,name+' pool rate',offers+' × '+percent(poolRecord),375,y+115,225,53,26,accent,false,'center');
    write(s,name+' plus','+',597,y+3,59,105,63,ink,true,'center');
    write(s,name+' pier',String(pier),653,y-17,225,130,85,accent,true,'center');
    write(s,name+' pier rate',offers+' × '+percent(pierRecord),653,y+115,225,53,26,accent,false,'center');
    write(s,name+' equals','=',891,y+3,70,105,63,ink,true,'center');
    write(s,name+' pops',String(total),973,y-35,236,178,112,accent,true,'center');
  }
  notes(s,['Use one row for the entire weekend. Each row combines expected purchases at the two counters under the same 50/50 offer plan.'],[source,plan,arithmetic,art]);
}
{
  const s=frameTitle('Weekend outlook',box(509,117,755,235),144,mint)(sea,{Title:'60 POPS'});
  full(s,'Weekend Pistachio',true,86,45,632,-18);
  brand(s,515,38,cream);
  write(s,'Weekend choice','PISTACHIO AT BOTH COUNTERS',515,331,744,80,42,cream);
  write(s,'Forecast split','We expect 45 sales at the Pool and 15 at the Pier.',517,440,730,57,25,mint);
  forecast(s,'Allocation','We didn’t assign flavors at random. Who stopped by could',517,511,728,23,cream);
  forecast(s,'Small groups','explain some of the gap. Two groups had only 20 visitors',517,552,728,23,cream);
  forecast(s,'Sensitivity','each. One sale there shifts the rate by five percentage points.',517,593,728,23,cream);
  notes(s,['The forecast is conditional on the same purchase rates within each counter. It cannot establish a causal effect of flavor.'],[source,plan,arithmetic,'The two 20-person groups were Pistachio at the Pool and Blood Orange at the Pier. In either group one purchase changes the measured rate by 1/20, or five percentage points.',art]);
}
await save(5,{tables:[3],shareMedia:true});
