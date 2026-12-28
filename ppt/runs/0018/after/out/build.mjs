import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const [dest, input, resources] = process.argv.slice(2);
if (!dest || !input || !resources) throw Error('Pass an output folder, input folder and resource folder.');
const {createDeck, finish, box, quiet} = await import(path.resolve('tools/engine.mjs'));
const read = file => fs.readFile(path.join(input,file),'utf8');
const picture = await fs.readFile(path.join(input,'stems.png'));
const order = await read('order.md');
const needed = Number(order.match(/(\d+) paid orders/)[1]);
assert(order.includes('two orange poppy stems and one blue globe thistle stem'));
const offers = (await read('offers.csv')).trim().split(/\r?\n/).slice(1).map(row => {
  const [name,orange,blue]=row.split(',');
  const poppies=Number(orange), thistles=Number(blue);
  const pairs=Math.floor(poppies/2), bunches=Math.min(pairs,thistles);
  return {name, poppies, thistles, total:poppies+thistles, pairs, bunches,
    sparesP:poppies-2*bunches, sparesT:thistles-bunches};
});
const pick=name=>offers.find(o=>o.name===name);
const pier=pick('Pier'), orchard=pick('Orchard');
assert.equal(orchard.bunches,needed);
assert.equal(pier.bunches,needed-2);
assert.deepEqual([orchard.sparesP,orchard.sparesT],[1,9]);
assert.equal(pier.sparesT,0);
assert.equal(pier.total-orchard.total,6);
const family='Noto Serif Display';
const d=createDeck(family);
const {style, text, notes, layout}=d;
const white='#FFF8DD', yellow='#FFF0A3', berry='#421734', blue='#1B2793', pink='#FFD4DB';
const fmt=(pt,col,options={})=>style(pt,col,{wrap:'none',...options});
const label=(s,name,str,x,y,w,h,pt,col,opt={})=>text(s,name,str,box(x,y,w,h),fmt(pt,col,opt));
const mid={alignment:'center'};
const descriptions=new Map();
const curl={italic:true};
const titleCenter={...mid,...curl};
const sourceOrder='Friday order sheet (order.md), paid orders and signature recipe.';
const sourceOffers='offers.csv, A1:C3. Each offer stands alone and all stems count as usable at booking.';
const sourceArt='stems.png, the supplied illustration of an orange poppy and a blue globe thistle.';

// Each visible flower is a separate native picture with a non-destructive source crop.
function art(s, kind, name, left, top, height, rotation=0, bottom=1254, flip=false) {
  const [a,b]=kind==='p'?[0,668]:[738,1237];
  const width=height*(b-a)/bottom;
  const pic=s.images.add({
    blob:picture,contentType:'image/png',alt:name,position:box(left,top,width,height),
    crop:{left:a/1254,top:0,right:(1254-b)/1254,bottom:(1254-bottom)/1254}
  });
  const key=(kind==='p'?'Orange poppy ':'Blue globe thistle ')+(descriptions.size+1);
  descriptions.set(key,name);
  pic.name=key;
  pic.rotation=rotation;
  pic.flipHorizontal=flip;
  pic.lockAspectRatio=true;
  return pic;
}

// The three stems intentionally cross at one tying point, below the separate blooms.
function tied(s,kind,name,tx,ty,h,r,mirror=false) {
  const [a,b,x]=kind==='p'?[0,668,294]:[738,1237,972];
  const w=(b-a)/1254*h, u=(x-(a+b)/2)/1254*h*(mirror?-1:1), v=.29*h, angle=r*Math.PI/180;
  const cx=tx-Math.cos(angle)*u+Math.sin(angle)*v, cy=ty-Math.sin(angle)*u-Math.cos(angle)*v;
  art(s,kind,name,cx-w/2,cy-h/2,h,r,1254,mirror);
}

const counter=layout('Flower counter',{
  Title:[box(55,103,610,262),fmt(130,blue,{bold:true,italic:true})],
  Subtitle:[box(76,386,600,80),fmt(39,blue,curl)]
});
const stillLife=layout('Signature recipe',{
  Title:[box(40,28,1200,103),fmt(47,yellow,titleCenter)]
});
const thistle=layout('Thistle count',{
  Title:[box(75,68,630,108),fmt(44,berry,curl)]
});
const ledger=layout('Order book',{
  Title:[box(559,39,671,91),fmt(36,berry,curl)],
  Subtitle:[box(563,130,665,66),fmt(19,berry)]
});
const inspection=layout('Friday delivery',{
  Title:[box(40,28,1200,103),fmt(47,blue,titleCenter)],
  Subtitle:[box(60,132,1160,56),fmt(21,blue,mid)]
});
{
  const s=counter(yellow,{Title:'Parcel',Subtitle:'Book Orchard'});
  label(s,'Shop window','FRIDAY’S FLOWER COUNTER',76,80,580,52,18,blue);
  label(s,'Paid orders',`It’s the only offer that fills all ${needed} paid orders.`,76,475,660,70,20,blue);
  label(s,'Disclosure','A fictional flower shop exercise',77,644,580,46,14,blue,curl);
  tied(s,'t','The blue globe thistle stands behind both poppies.',963,527,628,2);
  tied(s,'p','The first orange poppy opens to the left.',963,527,591,-27);
  tied(s,'p','The second orange poppy opens to the right.',963,527,491,30,true);
  notes(s,[],[sourceOrder,sourceOffers,sourceArt,'Parcel, Friday’s flower counter (request.md), shop name and Friday proposal.']);
}
{
  const s=stillLife(berry,{Title:'A bunch for the last train'});
  label(s,'Orange stems','2 orange poppies',95,149,500,65,27,pink,mid);
  label(s,'Blue stem','1 blue globe thistle',701,149,500,65,27,pink,mid);
  art(s,'p','First orange poppy stem in the signature bunch.',131,229,358,-7,1000);
  art(s,'p','Second orange poppy stem in the signature bunch.',351,262,334,7,1000,true);
  art(s,'t','One blue globe thistle stem completes the bunch.',841,227,365,0,831);
  label(s,'Plus','+',658,298,100,128,65,white,mid);
  label(s,'Stems for the order',`For ${needed} signature bunches, set aside ${2*needed} poppies and ${needed} thistles.`,28,626,1224,68,23,white,mid);
  notes(s,[],[sourceOrder,`Each bunch takes three whole stems. For ${needed} orders, double the order count for poppies and count one thistle per order.`,sourceArt]);
}
{
  const s=thistle(pink,{Title:'Pier runs out of blue'});
  art(s,'t','Close-up of the blue globe thistle, the flower Pier runs out of first.',663,63,657,0,555);
  const count=label(s,'Thistles in the Pier offer',`${pier.thistles} thistles`,69,153,578,278,46,blue);
  const number=count.text.get(String(pier.thistles));
  number.fontSize=166*4/3;
  number.italic=true;
  label(s,'Total stems',`Pier offers ${pier.total} stems, six more than Orchard.`,78,459,614,58,20.5,berry);
  label(s,'Unfilled orders',`After ${pier.bunches} bunches, we’d have ${pier.sparesP} poppies left\nand no thistles for the last two orders.`,78,531,630,126,20.5,berry);
  notes(s,[],[sourceOrder,sourceOffers,
    `Pier offers ${pier.poppies} poppies and ${pier.thistles} thistles. Orchard offers ${orchard.total} stems. Pier’s ${pier.bunches} bunches use ${2*pier.bunches} poppies and every thistle. We cannot substitute poppies, buy extras or use other stock.`,sourceArt]);
}
{
  const s=ledger(white,{Title:'Orchard has one spare poppy',Subtitle:'Both offers cost the same and arrive on time'});
  art(s,'p','Close-up of the single poppy left after filling all 51 orders with Orchard.',32,153,567,0,782);
  const rows=[
    ['One delivery','Pier','Orchard'],
    ['Orange poppies',pier.poppies,orchard.poppies],
    ['Blue globe thistles',pier.thistles,orchard.thistles],
    ['Total stems',pier.total,orchard.total],
    ['Whole poppy pairs',pier.pairs,orchard.pairs],
    ['Complete bunches',pier.bunches,orchard.bunches],
    ['Poppies left',pier.sparesP,orchard.sparesP],
    ['Thistles left',pier.sparesT,orchard.sparesT]
  ].map(row=>row.map(String));
  const heights=[50,47,47,47,47,60,47,47];
  const table=s.tables.add({rows:rows.length,columns:3,left:549,top:195,width:673,
    height:heights.reduce((a,b)=>a+b,0),columnWidths:[345,126,202],values:rows});
  table.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false,totalRow:false};
  const rule={style:'solid',fill:'#D2B698',width:1};
  table.borders.assign(quiet);
  for (let r=0;r<rows.length;r++) {
    table.rows[r].height=heights[r];
    for(let c=0;c<3;c++) {
      const cell=table.getCell(r,c);
      const focus=r===5, headline=r===0;
      cell.fill=focus?blue:white;
      cell.anchor='center';
      cell.margins={left:14,right:14,top:0,bottom:0};
      cell.borders={left:quiet,right:quiet,top:quiet,bottom:headline||r===3?rule:quiet};
      cell.text.style=fmt(focus?21:18.5,focus?white:berry,{
        alignment:c?'right':'left',verticalAlignment:'middle',bold:focus||headline,italic:headline
      });
    }
  }
  label(s,'Matching stems','Match one thistle to each pair of poppies.\nThe smaller count sets the limit.',563,614,658,92,17.5,berry,curl);
  notes(s,[],[sourceOrder,sourceOffers,'Friday order sheet (order.md), delivery terms. Choose one consignment and do not mix stock.',
    'Count only whole poppy pairs. At the maximum number of bunches, subtract two poppies and one thistle for every bunch to find the leftovers.',sourceArt]);
}
{
  const s=inspection(yellow,{Title:'Jo, count before you tie',Subtitle:'With Orchard, we can lose this many stems at once and still fill all 51 orders'});
  label(s,'Spare poppy','1 poppy',39,221,224,76,33,blue,titleCenter);
  label(s,'Together','+',253,316,105,120,58,blue,mid);
  label(s,'Spare thistles','9 thistles',407,221,780,76,33,blue,titleCenter);
  art(s,'p','One poppy is the most we can lose.',69,304,179,0,731);
  for (let i=0;i<9;i++) {
    const x=366+i*89+Math.floor(i/3)*27;
    const phase=i%3;
    art(s,'t',`Spare blue globe thistle ${i+1} of 9.`,x,phase===1?286:305,phase===1?196:177,[-4,0,4][phase],phase===1?1080:976,phase===2);
  }
  const minimum=label(s,'Minimum count',`On arrival, check for at least ${2*needed} usable poppies and ${needed} usable thistles.`,35,535,1210,72,22,blue,mid);
  minimum.text.get(`${2*needed} usable poppies`).bold=true;
  minimum.text.get(`${needed} usable thistles`).bold=true;
  const action=label(s,'Stop rule','If either count falls short, stop and call the owner before tying anything.',29,605,1222,73,22,blue,mid);
  action.text.get('stop and call the owner').bold=true;
  notes(s,[],[sourceOrder,sourceOffers,'Friday order sheet (order.md), Jo’s delivery check and instruction to call the owner.',
    `Orchard starts with ${orchard.poppies} poppies and ${orchard.thistles} thistles. Losing a second poppy or a tenth thistle would leave at most 50 complete bunches, regardless of the other count.`,sourceArt]);
}
await finish(d,dest,{explicitTotalSlideCount:5,requestedSlideCount:5,requiredNativeTableOwnerSlides:[4],requiredNativeChartOwnerSlides:[]});

// Preserve every picture's crop, object identity and source bytes. PowerPoint stores
// its Selection Pane label and screen reader description in different attributes.
const file=(...parts)=>path.join(dest,...parts);
const packed=file('private','delivery');
await fs.mkdir(packed);
const original=file('out','deck.pptx');
const shared=file('private','shared.pptx');
const candidate=path.join(packed,'candidate.pptx');
const review=file('private','descriptions.json');
const describe=path.join(resources,'scripts','picture_text.py');
const command=(exe,args)=>execFileSync(exe,args,{encoding:'utf8'});
command('python3',['tools/compact_media.py',original,shared]);
const inventory=JSON.parse(command('python3',[describe,shared]));
assert.equal(inventory.pictures.length,descriptions.size);
for(const item of inventory.pictures) {
  assert(descriptions.has(item.name));
  item.description=descriptions.get(item.name);
}
await fs.writeFile(review,JSON.stringify(inventory,null,2));
command('python3',[describe,shared,'--descriptions',review,'--save-as',candidate]);
command(process.execPath,['tools/refinalize.mjs',packed,original,family,'12192000,6858000','5','4','-']);
await fs.rename(original, file('private','original.pptx'));
await fs.rename(file('private','checks.json'),file('private','original.json'));
await fs.rename(path.join(packed,'out','deck.pptx'),original);
await fs.rename(path.join(packed,'checks.json'),file('private','checks.json'));
