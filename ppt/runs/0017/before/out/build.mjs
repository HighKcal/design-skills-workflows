import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const [dest, inputs, resources] = process.argv.slice(2);
assert(dest && inputs && resources);
const {createDeck, box, finish, quiet} = await import(path.resolve('tools/engine.mjs'));
const art = await fs.readFile(path.join(inputs, 'stems.png'));
const order = await fs.readFile(path.join(inputs, 'order.md'), 'utf8');
const demand = Number(order.match(/(\d+) paid orders/)[1]);
assert(/two orange poppy stems and one blue globe thistle stem/.test(order));
const needed = {p: demand*2, t: demand};
const offers = (await fs.readFile(path.join(inputs, 'offers.csv'), 'utf8')).trim().split(/\r?\n/).slice(1)
  .map(row => {
    const [name,p,t] = row.split(',').map((x,i)=> i ? Number(x) : x);
    const pairs = Math.floor(p/2);
    const capacity = Math.min(pairs,t);
    return {name,p,t,pairs,capacity,stems:p+t,leftP:p-2*capacity,leftT:t-capacity};
  });
const [pier,orchard] = offers;
assert.deepEqual([pier.name, orchard.name], ['Pier','Orchard']);
assert.equal(orchard.capacity,demand);
assert.equal(pier.capacity,demand-2);
assert.deepEqual([orchard.leftP,orchard.leftT],[1,9]);
assert.equal(pier.stems-orchard.stems,6);

const family = 'Noto Serif Display';
const deck = createDeck(family);
const {layout, style, text, notes} = deck;
const pink = '#FFD2CF', yellow='#FFF0C7', lilac='#DBDBFB', paper='#FFF7E9';
const wine = '#461126', blue='#232252', orange='#AE2F13';
const it={italic:true}, center={alignment:'center'}, ci={...it,...center};
const write=(s,n,v,x,y,w,h,pt,c,opt={})=>text(s,n,v,box(x,y,w,h),style(pt,c,opt));
const slot=(x,y,w,h,pt,c,opt={})=>[box(x,y,w,h), style(pt,c,opt)];
const display=(x,y,w,h,pt,c,opt={})=>slot(x,y,w,h,pt,c,{...it,...opt});
const sourceOrder='Friday order sheet (order.md), paragraphs 1–3. Each complete order uses two orange poppies and one blue globe thistle.';
const sourceOffers='Friday consignments (offers.csv), A1:C3. Pier offers 120 poppies and 49 thistles. Orchard offers 103 poppies and 60 thistles.';
const sourceArt='Parcel, stems.png, original illustration supplied with the Friday order sheet.';

// Each bloom is a separate editable picture. Crop the original, unmodified
// illustration within the picture frame. Stage overlapping petals deliberately.
// x and y locate the bloom, independently of the angle of the stem below it.
function flower(slide,kind,x,y,scale,angle=0,mirror=false,description='') {
  const poppy=kind==='p', cx=poppy?325:988, cy=250;
  let l=poppy?0:740, r=poppy?669:1233, t=poppy?0:26, b=1254;
  if (angle===0) {
    l=Math.max(l,cx-(mirror?1280-x:x)/scale);
    r=Math.min(r,cx+(mirror?x:1280-x)/scale);
    t=Math.max(t,cy-y/scale);
    b=Math.min(b,cy+(720-y)/scale);
  }
  const theta=angle*Math.PI/180;
  const u=((r+l)/2-cx)*scale*(mirror?-1:1), v=((t+b)/2-cy)*scale;
  const w=(r-l)*scale,h=(b-t)*scale;
  const position=box(x+u*Math.cos(theta)-v*Math.sin(theta)-w/2,
                     y+v*Math.cos(theta)+u*Math.sin(theta)-h/2,w,h);
  const crop={left:l/1254,top:t/1254,right:1-r/1254,bottom:1-b/1254};
  const label=(poppy?'Orange poppy':'Blue globe thistle')+description;
  const image=slide.images.add({blob:art,contentType:'image/png',alt:label,position,crop});
  image.name=label;
  if (angle) image.rotation=angle;
  if (mirror) image.flipHorizontal=true;
  return image;
}

// The shop sign and three tightly cropped blooms share the opening spread.
{
  const cover=layout('Flower counter',{
    Title:display(56,79,661,301,156,wine),
    Subtitle:slot(65,379,554,96,47,wine),
  });
  const s=cover(pink,{Title:'Parcel',Subtitle:'Book Orchard'});
  write(s,'Shop sign','FRIDAY’S FLOWER COUNTER',70,63,559,40,16,wine);
  write(s,'Paid orders',`If every stem is usable, Orchard can fill\nall ${demand} paid orders. Pier can fill only ${pier.capacity}.`,69,475,548,93,18.5,wine);
  write(s,'Disclosure','A fictional order for an independent florist',70,645,500,40,13,wine,it);
  flower(s,'p',979,128,.835,0,true,', upper bloom');
  flower(s,'t',1175,434,.838,0,false,', right edge');
  flower(s,'p',864,570,.795,0,false,', lower bloom');
  notes(s,[],[sourceOrder,sourceOffers,'Both delivery offers assume all stems are usable when booked. The smaller of whole poppy pairs and thistle stems determines capacity.',sourceArt]);
}

// The eye can now follow each count to an individually replaceable stem.
// The three stems meet intentionally, as they would in the florist's hand.
{
  const recipe=layout('Signature bunch',{
    Title:display(86,16,1108,92,45,wine,center),
    Subtitle:slot(155,108,970,49,18,wine,center),
  });
  const s=recipe(yellow,{Title:'The signature bunch',Subtitle:'Use whole stems, one bloom each. No substitutions'});
  flower(s,'t',640,253,.43,-1,false,', one stem at the centre');
  flower(s,'p',779,338,.385,34,true,', right stem of the pair');
  flower(s,'p',503,363,.397,-34,false,', left stem of the pair');
  for (const [cx,count,flowerName,total,col] of [[184,'2','orange poppies',needed.p,orange],[1096,'1','blue globe thistle',needed.t,blue]]) {
    write(s,'Stems per bunch',count,cx-149,213,298,179,105,col,ci);
    write(s,'Flower',flowerName,cx-176,392,352,64,25,wine,center);
    write(s,'Stems for all orders',`${total} stems for Friday`,cx-169,460,338,55,17.5,wine,ci);
  }
  notes(s,[],[sourceOrder,`${demand} complete bunches require ${demand} × 2 = ${needed.p} poppies and ${demand} × 1 = ${needed.t} thistles.`,sourceArt]);
}

// A single thistle fills the right edge to isolate Pier's limiting ingredient.
{
  const detail=layout('Pier',{
    Title:display(56,50,655,95,36.5,blue),
    Subtitle:slot(60,148,621,57,19,blue),
  });
  const s=detail(lilac,{Title:'Pier falls two orders short',Subtitle:`Pier offers ${pier.stems} stems, six more than Orchard`});
  flower(s,'t',1095,344,1.761,0,false,', detail of the bloom');
  write(s,'Available thistles',`${pier.t} of ${demand}`,53,211,644,230,123,blue,it);
  write(s,'Demand',`thistles needed`,61,428,605,88,37,blue);
  write(s,'Why the poppies cannot help',`Pier’s ${pier.p} poppies make ${pier.pairs} pairs.\nEach pair needs a thistle to complete a bunch.`,62,573,613,104,19.5,blue);
  notes(s,[],[sourceOffers,sourceOrder,`${pier.stems} − ${orchard.stems} = 6 additional stems. With only ${pier.t} thistles, Pier would leave ${demand-pier.capacity} orders unfilled.`,sourceArt]);
}

// Keep each result in the same column as its two inputs and remainders.
{
  const ledger=layout('Order book',{
    Title:display(58,34,1174,98,43,wine),
    Subtitle:slot(62,134,1155,50,18,wine),
  });
  const s=ledger(paper,{Title:`Only Orchard makes all ${demand} bunches`,
    Subtitle:'Choose one offer only. Both cost the same and can arrive on time. No extra stock is available'});
  const values=[['Friday’s order','Pier','Orchard'], ...[
    ['Orange poppies','p'],['Blue globe thistles','t'],['Total stems','stems'],['Whole poppy pairs','pairs'],
    ['Complete bunches','capacity'],['Poppies left','leftP'],['Thistles left','leftT']
  ].map(([name,key])=>[name,...offers.map(item=>String(item[key]))])];
  const rows=[56,55,55,55,55,66,55,55];
  const table=s.tables.add({rows:values.length,columns:3,left:62,top:211,width:711,height:rows.reduce((a,b)=>a+b,0),columnWidths:[347,157,207],values});
  table.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
  const rule={style:'solid',width:.8,fill:'#BA9895'};
  for (let r=0;r<rows.length;r++){
    table.rows[r].height=rows[r];
    for(let c=0;c<3;c++){
      const cell=table.getCell(r,c);
      const boundary = p=>p===0 || p===5 || p===6 ? quiet : rule;
      cell.fill = r===5 ? wine : paper;
      cell.borders = {left:quiet,right:quiet,top:boundary(r),bottom:boundary(r+1)};
      cell.margins={left:13,right:17,top:1,bottom:1};
      cell.anchor='center';
      cell.text.style=style(r===5 ? 21 : r===0 ? 20 : 18,r===5?yellow:wine,{
        alignment:c===0?'left':'right',verticalAlignment:'middle',italic:r===0,bold:r===5,
      });
    }
  }
  write(s,'Panel heading','How to count',835,219,383,72,32,wine,it);
  write(s,'Method','Count whole poppy pairs,\nthen count thistles. The\nlower number tells you how\nmany bunches you can tie.',837,303,400,169,19,wine);
  write(s,'Panel heading','The last poppy',835,480,395,73,32,wine,it);
  write(s,'Leftovers',`With ${orchard.leftT} thistles left, Orchard\nstill needs one more poppy\nto make a 52nd bunch.`,837,565,391,123,19,wine);
  notes(s,[],[sourceOrder,sourceOffers,'The shop can book one offer only. Whole poppy pairs equal the poppy count divided by two, rounded down.',
      ...offers.map(o=>`${o.name} makes at most ${o.capacity} bunches. Poppies left equal ${o.p} − 2 × ${o.capacity} = ${o.leftP}. Thistles left equal ${o.t} − ${o.capacity} = ${o.leftT}.`)]);
}

// The closing bloom echoes the cover at a new scale, beside the stop rule.
{
  const check=layout('Delivery',{
    Title:display(529,37,704,102,44,yellow),
    Subtitle:slot(534,147,688,53,18,pink),
  });
  const s=check(wine,{Title:'Jo’s Friday count',Subtitle:'When Orchard arrives, count usable stems by type'});
  flower(s,'p',16,358,1.479,0,false,', detail of the bloom');
  write(s,'Poppy minimum',`At least ${needed.p} poppies`,531,210,701,83,37,yellow);
  write(s,'Poppy allowance',`You can lose ${orchard.leftP} of the ${orchard.p} poppies.`,535,287,662,55,19,pink);
  write(s,'Thistle minimum',`At least ${needed.t} thistles`,531,345,701,83,37,yellow);
  write(s,'Thistle allowance',`You can lose up to ${orchard.leftT} of the ${orchard.t} thistles.`,535,422,662,55,19,pink);
  write(s,'Full run',`If both counts meet the minimums, tie all ${demand} bunches.`,535,521,704,53,18.5,pink);
  write(s,'Stop rule','If either count falls short, stop and call\nthe owner before tying anything.',535,578,680,112,22,yellow,{bold:true});
  notes(s,[],[sourceOrder,sourceOffers,`Jo may lose up to ${orchard.leftP} poppy and ${orchard.leftT} thistles at the same time. If ${orchard.leftP+1} or more poppies or ${orchard.leftT+1} or more thistles are unusable, call the owner before tying. No other stock is available.`,sourceArt]);
}
await finish(deck,dest,{explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[4],requiredNativeChartOwnerSlides:[],
  tableArithmeticContracts:[{slide:4,table:1,label_column:0,total_row:3,value_columns:[1,2],component_rows:[1,2]}],
});
