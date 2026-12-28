import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const [destination, input, resources] = process.argv.slice(2);
assert(destination && input && resources && (await fs.stat(resources)).isDirectory());
const {createDeck, box, finish} = await import(path.resolve('tools/engine.mjs'));
const read = (name, encoding) => fs.readFile(path.join(input, name), encoding);
const [artwork, order, csv] = await Promise.all([
  read('stems.png'), read('order.md', 'utf8'), read('offers.csv', 'utf8')
]);
const quantity = Number(order.match(/(\d+) paid orders/)[1]);
assert.equal(quantity, 51);
assert(order.includes('two orange poppy stems and one blue globe thistle stem'));
assert.equal(artwork.readUInt32BE(16), 1254);
assert.equal(artwork.readUInt32BE(20), 1254);

const [head, ...lines] = csv.trim().split(/\r?\n/);
assert.equal(head, 'consignment,orange_poppies,blue_globe_thistles');
const offers = lines.map(line => {
  const [name, poppy, thistle] = line.split(',');
  const p = Number(poppy), t = Number(thistle);
  const pairs = Math.floor(p / 2), bunches = Math.min(pairs, t);
  return {name, p, t, stems:p+t, pairs, bunches, pLeft:p-2*bunches, tLeft:t-bunches};
});
const [book, other] = offers.sort((a,b) => b.bunches-a.bunches);
assert.deepEqual([book.name,book.p,book.t,other.name,other.p,other.t],
  ['Orchard',103,60,'Pier',120,49]);
const minP = 2*quantity, minT = quantity;
const lossP = book.p-minP, lossT = book.t-minT;
assert.deepEqual([book.bunches, other.bunches, book.pLeft, book.tLeft, other.pLeft, other.tLeft],
  [quantity, quantity-2, 1,9,22,0]);
assert.deepEqual([book.pLeft,book.tLeft],[lossP,lossT]);

const family = 'URW Bookman';
const design = createDeck(family);
const {layout,style,text,notes} = design;
const green = '#153E2E', butter = '#FBF3B8', paper = '#FFF7DF', pink = '#FFE0E6';
const flower = '#BE3416', indigo = '#354798';
const sourceOrder = 'Parcel, Friday order sheet (order.md), paid orders, recipe and delivery rules.';
const sourceOffers = 'Parcel, consignment offers (offers.csv), rows 2 and 3, orange poppy and blue globe thistle counts.';
const sourceArt = 'Parcel, supplied catalogue illustration (stems.png), left poppy and right globe thistle.';
const display = {italic:true, bold:true};
const slot = (rect,pt,ink=green,opts={}) =>
  [box(...rect),style(pt,ink,{alignment:'center',wrap:'none',...opts})];
function copy(slide,name,words,...args) {
  return text(slide,name,words,...slot(...args));
}
function page(name, background, roles) {
  const formats = {}, words = {};
  for(const [key,[content,...format]] of Object.entries(roles)){
    assert(!content.endsWith('.'));
    formats[key] = slot(...format);
    words[key] = content;
  }
  return layout(name,formats)(background,words);
}

// Each picture is an unmodified catalogue image with its own native crop and transform.
// The overlapping transparent areas allow stems to cross as they would in the bunch.
function stem(slide, name, alt, bounds, cx, top, scale, angle=0, mirror=false) {
  const [x0,y0,x1,y1] = bounds;
  assert(x1 <= 700 || x0 >= 700);
  const w = (x1-x0)*scale, h = (y1-y0)*scale;
  const picture = slide.images.add({
    blob:artwork, contentType:'image/png', alt, position:box(cx-w/2,top,w,h),
    crop:{left:x0/1254, right:1-x1/1254, top:y0/1254, bottom:1-y1/1254}
  });
  picture.name = name;
  picture.alt = alt;
  picture.rotation = angle;
  picture.flipHorizontal = mirror;
  picture.lockAspectRatio = true;
}
const poppy = [0,0,650,1254], thistle = [740,24,1236,1254];

{
  const s = page('Shop window',green,{
    Title:['Parcel',[166,136,948,274],153,butter,display],
    Subtitle:[`Book ${book.name} for all ${quantity} paid orders`,[229,377,822,56],25,butter]
  });
  copy(s,'Counter','F R I D A Y ’ S   F L O W E R   C O U N T E R',[285,84,710,48],15,butter);
  copy(s,'Usable stems',`We need at least ${minP} poppies and ${minT} thistles in good condition.`,
    [236,435,808,44],17,butter);
  // The window frames the shop name with the same three blooms as the product.
  const edge = [246,0,650,886], k = .694;
  const offset = (edge[2]-edge[0])*k/2;
  for(const right of [false,true]) stem(s, right?'Window poppy right':'Window poppy left',
    'Orange poppy at the edge of the window.',edge, right?1280-offset:offset,720-886*k,k,0,right);
  stem(s,'Window globe thistle','Blue globe thistle below the shop name.',
    [740,24,1236,504],640,504,.45);
  notes(s,[],[sourceOrder,sourceOffers,sourceArt,
    'Booking assumes usable stock. Orchard has 51 whole poppy pairs and 60 thistles. Pier has only 49 thistles.']);
}

{
  const s = page('Signature bunch',pink,{
    Title:['Parcel’s signature bunch',[35,26,1210,85],44,green,display]
  });
  const size=505, y=114, p=size*.823;
  stem(s,'Blue globe thistle','The single blue globe thistle rises between the two poppies.',
    thistle,644,y,size/1230);
  stem(s,'Orange poppy left','The first of two orange poppies in one bunch.',
    poppy,640-.128*p,y+.178*size,p/1254,-26);
  stem(s,'Orange poppy right','The second orange poppy crosses the first near the bottom of the stems.',
    poppy,640+.128*p,y+.155*size,p/1254,26,true);
  const specs = [
    ['2','orange poppies',209,flower],['1','blue globe thistle',1071,indigo]
  ];
  for(const [n,kind,x,ink] of specs) {
    copy(s,kind+' per bunch',n,[x-177,212,354,172],112,ink,display);
    copy(s,kind,kind,[x-177,392,354,62],21,green);
  }
  copy(s,'Order quantities',`Use three whole stems per order, each with one bloom.`,
    [36,634,1208,61],21,green);
  notes(s,[],[sourceOrder,sourceArt,
    `Each whole stem carries one bloom. ${quantity} orders × 2 poppies = ${minP} poppies. ${quantity} orders × 1 thistle = ${minT} thistles.`]);
}

{
  const s = page('Consignment comparison',paper,{
    Title:['Pier falls two bunches short',[57,32,1170,85],43,green,{...display,alignment:'left'}],
    Subtitle:['Both deliveries cost the same and arrive on time. We must fill all 51 orders with just one',
      [60,120,1160,49],18,green,{alignment:'left'}]
  });
  const row = (label,key) => [label,String(book[key]),String(other[key])];
  const values = [row('Consignment','name'),row('Orange poppies','p'),row('Globe thistles','t'),
    row('Total stems','stems'),row('Whole poppy pairs','pairs'),row('Complete bunches','bunches'),
    row('Poppies left','pLeft'),row('Thistles left','tLeft')];
  const t = s.tables.add({rows:values.length, columns:3, left:60,top:187,width:680,height:464,
    columnWidths:[349,178,153],values});
  t.name = 'Stock, maximum output and remaining stems';
  t.styleOptions = {headerRow:false,bandedRows:false,firstColumn:false,bandedColumns:false};
  const line={style:'solid',fill:'#9FB59C',width:1};
  const none={style:'solid',fill:'none',width:0};
  for(let r=0;r<values.length;r++){
    t.rows[r].height=58;
    for(let c=0;c<3;c++){
      const cell=t.getCell(r,c);
      cell.fill=r===5?green:paper;
      cell.margins={left:13,right:13,top:2,bottom:2};
      cell.anchor='center';
      cell.borders={top:none,bottom:line,left:none,right:none};
      cell.text.style={typeface:family,fontSize:'17pt',bold:r===5||r===0,
        color:r===5?butter:green,alignment:c?'right':'left',verticalAlignment:'middle'};
    }
  }
  for (const right of [false,true]) stem(s, right?'Missing thistle two':'Missing thistle one',
    'One of the two additional globe thistles Pier would need.',thistle,right?1020:970,
    right?180:198,.207,right?24:-24,right);
  copy(s,'Pier shortage',`Pier has six more stems overall\nbut only ${other.t} thistles. The ${other.pLeft}\nleftover poppies can’t replace\nthe two missing thistles.`,
    [770,477,450,151],19,green);
  notes(s,[],[sourceOrder,sourceOffers,sourceArt,
    'Use the smaller of whole poppy pairs and thistles. Leftovers refer to the maximum number of complete bunches for each offer.',
    'Pier has 120 + 49 = 169 stems. It makes 49 bunches, leaving 120 − 98 = 22 poppies and 49 − 49 = 0 thistles.',
    'Orchard has 103 + 60 = 163 stems. It makes 51 bunches, leaving 103 − 102 = 1 poppy and 60 − 51 = 9 thistles.']);
}

{
  const s = page('Spare stems',butter,{
    Title:[`${lossP} poppy and ${lossT} thistles`,[28,79,1224,126],62,green,display],
    Subtitle:[`We can lose these ten at once. A second damaged poppy or a tenth damaged thistle leaves us short`,
      [34,214,1212,57],17.5,green]
  });
  copy(s,'Spare stems','O R C H A R D ’ S   S P A R E   S T E M S',[285,37,710,40],15,green);
  // All ten spares are individually countable. Keep the cut stalks flush with the windowsill.
  stem(s,'Spare poppy','One spare orange poppy.',[0,0,650,960],168,302.4,.435);
  const starts=[441,325,460,352,458,317,433,339,452];
  for(let i=0;i<lossT;i++){
    const y=starts[i], scale=(i%2===0?.255:.34);
    const x=357+i*105;
    stem(s,'Spare thistle '+(i+1),`Spare blue globe thistle ${i+1} of ${lossT}.`,
      [740,24,1236,24+(720-y)/scale],x,y,scale,0,i%3===0);
  }
  notes(s,[],[sourceOrder,sourceOffers,sourceArt,
    'Subtract the 51 orders’ requirements from Orchard’s stock separately for each flower. Losing both allowances together still leaves exactly 102 poppies and 51 thistles.']);
}

{
  const s = page('Delivery check',green,{
    Title:['Jo’s Friday count',[48,45,1184,95],47,butter,display],
    Subtitle:['When Orchard arrives, count the usable stems of each kind',[42,146,1196,62],20,butter]
  });
  for(const [n,kind,x,ink] of [[minP,'poppies',343,'#FFD9CC'],[minT,'thistles',937,'#D5D9FF']]){
    copy(s,kind+' required',String(n),[x-237,207,474,185],116,ink,display);
    copy(s,kind+' minimum',kind+' or more',[x-228,400,456,60],24,butter);
  }
  copy(s,'Joint condition','and',[528,280,224,93],43,butter,{italic:true});
  copy(s,'Tie',`If both counts meet these minimums, tie ${quantity} complete bunches.`,
    [30,514,1220,54],19,butter);
  copy(s,'Stop','If either count falls short, stop and call the owner before tying anything.',
    [26,576,1228,59],19,butter,{bold:true});
  copy(s,'Disclosure','Parcel, the orders and both offers are fictional.',[36,664,1208,44],13,butter,{italic:true});
  notes(s,[],[sourceOrder,sourceOffers,
    'Jo, the lead florist, checks each type of usable stem. Losing 2 poppies leaves 101, enough for only 50 pairs. Losing 10 thistles leaves 50.',
    'Use only Orchard stock, with no extra purchases, substitutions, split stems or partial bunches.']);
}

await finish(design, destination, {
  explicitTotalSlideCount:5, requiredNativeTableOwnerSlides:[3],requiredNativeChartOwnerSlides:[]
});
