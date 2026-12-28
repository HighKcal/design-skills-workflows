import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const [destination, brief, resources] = process.argv.slice(2);
assert(destination && brief && resources && process.argv.length === 5);
const { createDeck, finish, box, quiet } = await import(path.resolve('tools/engine.mjs'));
const [order, offers, artwork] = await Promise.all([
  fs.readFile(path.join(brief, 'order.md'), 'utf8'),
  fs.readFile(path.join(brief, 'offers.csv'), 'utf8'),
  fs.readFile(path.join(brief, 'stems.png')),
]);
assert.equal(artwork.readUInt32BE(16), 1254);
assert.equal(artwork.readUInt32BE(20), 1254);
assert(order.includes('two orange poppy stems and one blue globe thistle stem'));
const orders = Number(order.match(/(\d+) paid orders/)[1]);
const needed = {p: orders * 2, t: orders};
const [first, ...lines] = offers.trim().split(/\r?\n/);
assert.equal(first, 'consignment,orange_poppies,blue_globe_thistles');
const stock = Object.fromEntries(lines.map(line => {
  const [name, a, b] = line.split(',');
  const p = Number(a), t = Number(b);
  const pairs = Math.floor(p / 2), count = Math.min(pairs, t);
  return [name, { p, t, total: p+t, pairs, count, leftP: p-2*count, leftT: t-count,
    short: Math.max(0, orders-count) }];
}));
const { Orchard: O, Pier: P } = stock;
assert.equal(O.count,orders);
assert.equal(P.count,P.t);
assert.equal(P.short,2);
assert.equal(P.total-O.total,6);
assert.deepEqual([P.leftP,P.leftT,O.leftP,O.leftT],[22,0,1,9]);
assert.equal(O.p-O.leftP,needed.p);
assert.equal(O.t-O.leftT,needed.t);
assert.equal(orders,51);

const family = 'Noto Serif Display';
const deck = createDeck(family);
const {layout, style, notes} = deck;
const plum = '#42001D', rose = '#F8BDD7', butter = '#FFF29E', paper = '#FFF7D9';
const italic = {italic:true}, center = {alignment:'center'}, flourish = {...center,...italic};
const heading = value => {
  assert(!/[.]\s*$/.test(value));
  return value;
};
const orderSource = 'Friday order sheet (order.md), paragraphs 1–3. Parcel has 51 paid orders. Each bunch requires two whole orange poppy stems and one whole blue globe thistle stem.';
const bothSource = 'Consignment offers (offers.csv), A1:C3. Pier supplies 120 poppies and 49 thistles. Orchard supplies 103 poppies and 60 thistles.';
const artSource = 'Friday order sheet (order.md), paragraph 4. The supplied illustration (stems.png) shows a poppy on the left and a globe thistle on the right.';

// Every flower is a separate PowerPoint picture with an editable crop of the original.
// An angle rotates the stem around its own flower head. No source pixels are rewritten.
const descriptions = new Map();
function picture(slide, name, alt, crop, position, rotation=0) {
  assert(!descriptions.has(name));
  descriptions.set(name,alt);
  const [left,top,right,bottom] = crop;
  const image = slide.images.add({
    blob:artwork, contentType:'image/png', alt, position,
    crop:{left:left/1254,top:top/1254,right:1-right/1254,bottom:1-bottom/1254},
  });
  image.rotation = rotation;
  image.name = name;
  return image;
}
function bloom(slide, kind, cx, cy, k, angle, name, alt) {
  const poppy=kind==='p';
  const x0=poppy?0:734, x1=poppy?680:1254,y0=poppy?0:20;
  const w=(x1-x0)*k, h=(1254-y0)*k;
  const a=angle*Math.PI/180;
  const dx=((x0+x1)/2-(poppy?324:990))*k, dy=((1254+y0)/2-(poppy?257:249))*k;
  return picture(slide,name,alt,[x0,y0,x1,1254],
    box(cx+dx*Math.cos(a)-dy*Math.sin(a)-w/2,cy+dx*Math.sin(a)+dy*Math.cos(a)-h/2,w,h),
    angle);
}

const window = layout('Flower counter', {
  'Counter': [box(74,50,558,45),style(17,plum),'body'],
  Title: [box(53,78,624,278),style(146,plum,italic)],
  'Booking': [box(72,386,588,99),style(46,plum),'body'],
  'Condition': [box(75,494,595,115),style(20,plum),'body'],
  'Disclosure': [box(76,651,444,36),style(13,plum,italic),'body'],
});
const specimen = layout('Signature bunch', {
  Title: [box(32,22,1216,114),style(54,plum,flourish)],
  'Poppies':[box(44,541,612,81),style(32,plum,center),'body'],
  'Thistle':[box(654,541,576,81),style(32,plum,center),'body'],
  'Recipe':[box(35,638,1210,55),style(19,plum,center),'body'],
});
const surplus = layout('Unused stems', {
  Title: [box(44,30,1192,134),style(61,butter,flourish)],
  Subtitle: [box(54,160,1172,85),style(20,rose,center)],
  'Remainder':[box(48,260,1184,91),style(39,butter,flourish),'body'],
});
const ledger = layout('Order book', {
  Title: [box(180,16,920,105),style(49,plum,flourish)],
  Subtitle: [box(177,119,926,56),style(17,plum,center)],
  'Basis': [box(125,603,1030,95),style(17,plum,center),'body'],
});
const delivery = layout('Delivery count', {
  Title: [box(44,21,1192,118),style(54,plum,flourish)],
  Subtitle: [box(51,132,1178,74),style(20,plum,center)],
  'Orange allowance':[box(35,448,448,65),style(31,plum,flourish),'body'],
  'Blue allowance':[box(453,448,771,65),style(31,plum,flourish),'body'],
  'Simultaneous losses': [box(38,545,1204,73),style(20,plum,center),'body'],
  'Stop': [box(24,616,1232,86),style(22,plum,center),'body'],
});

function opening() {
  const slide=window(rose,{
    'Counter': 'FRIDAY’S FLOWER COUNTER', Title:heading('Parcel'),
    'Booking':heading('Book Orchard'),
    'Condition':`It covers all ${orders} paid orders if we can use\nat least ${needed.p} poppies and ${needed.t} thistles.`,
    'Disclosure':'A fictional order',
  });
  // The three editable picture frames intentionally cross at their stems.
  // Their open petals sit in front of the lower edge of the thistle.
  bloom(slide,'t',948,153,.546,1,'Globe thistle','One blue globe thistle at the back of the signature bunch.');
  bloom(slide,'p',789,273,.468,-25,'Left poppy','The first orange poppy leans left.');
  bloom(slide,'p',1094,236,.485,21,'Right poppy','The second orange poppy leans right. Its stem crosses the other two.');
  notes(slide,[],[orderSource,bothSource,
    `The minimum delivery for ${orders} complete bunches is ${orders} × 2 = ${needed.p} poppies and ${orders} × 1 = ${needed.t} thistles. Only Orchard meets both requirements.`,artSource]);
}

function recipe() {
  const slide=specimen(butter,{
    Title:heading('A bunch for the last train'),
    'Poppies':'2 orange poppies', 'Thistle':'1 blue globe thistle',
    'Recipe':'Our signature bunch takes three whole stems, one bloom per stem. No substitutes.',
  });
  bloom(slide,'p',232,233,.289,-5,'First poppy','The first of two whole orange poppy stems in one bunch.');
  bloom(slide,'p',454,215,.285,6,'Second poppy','The second orange poppy stem in the same bunch.');
  bloom(slide,'t',946,222,.291,2,'One globe thistle','One blue globe thistle stem completes the bunch.');
  notes(slide,[],[orderSource,'Parcel, Friday’s flower counter (request.md), opening paragraph. The signature bunch is small enough to take home on the last train.',artSource]);
}

function shortage() {
  const slide=surplus(plum,{
    Title:heading('Pier is two thistles short'),
    Subtitle:heading(`Pier offers ${P.total} stems to Orchard’s ${O.total}. Its ${P.t} thistles cover just ${P.count} of ${orders} orders`),
    'Remainder':`${P.leftP} poppies left, no thistles`,
  });
  // Two rows of eleven whole poppies represent Pier's actual unused inventory.
  // Front blossoms intentionally cover parts of the rear stems but never their heads.
  const tilt=[-8,4,-6,8,0,-5,10,3,-9,2,8];
  const rise=[12,-3,-15,-19,-6,7,15,18,2,-10,-13];
  for(let row=0;row<2;row++) {
    for(let i=0;i<P.leftP/2;i++){
      const index=row*11+i+1;
      const k=.15+[.001,.009,.005,-.003,.012][(i+2*row)%5];
      bloom(slide,'p',77+108*i+47*row,420+row*108+rise[i],k,tilt[(i+5*row)%11],
        'Unused poppy '+index,`Orange poppy ${index} of ${P.leftP} left after ${P.count} complete Pier bunches.`);
    }
  }
  notes(slide,[],[orderSource,bothSource,
    `Pier supplies ${P.total-O.total} more stems but only ${P.t} thistles for ${orders} orders. The ${P.count} bunches use ${P.count*2} poppies. The remaining ${P.leftP} poppies cannot replace the missing thistles.`,artSource]);
}

function comparison() {
  const slide=ledger(paper,{
    Title:heading('Friday’s order book'),
    Subtitle:heading('Both offers cost the same and arrive on time. We can book only one'),
    'Basis':'We assume every stem arrives usable. We can’t add stock.\nOrchard runs out of poppy pairs at 51 bunches. Pier runs out of thistles at 49.',
  });
  // The two margins are botanical close-ups framing the order book, not a quantity key.
  picture(slide,'Poppy margin','A close view of the orange poppy along the left edge of the order book.',[201,0,680,1254],box(0,58,479*.52,1254*.52));
  picture(slide,'Thistle margin','A close view of the blue globe thistle along the right edge of the order book.',[734,20,1149,1254],box(1280-415*.52,58,415*.52,1234*.52));
  const matrix=[
    ['Consignment','Orchard','Pier'],
    ['Poppy stems',O.p,P.p],['Thistle stems',O.t,P.t],
    ['Total stems',O.total,P.total],['Whole poppy pairs',O.pairs,P.pairs],
    ['Complete bunches',O.count,P.count],['Poppies left',O.leftP,P.leftP],
    ['Thistles left',O.leftT,P.leftT],
  ].map(row=>row.map(String));
  const rowHeights=[55,46,46,46,46,59,46,46];
  const table=slide.tables.add({rows:matrix.length,columns:3,left:257,top:180,
    width:766,height:rowHeights.reduce((a,b)=>a+b),columnWidths:[438,175,153],values:matrix});
  table.name='Bunches and leftover stems at full capacity';
  table.styleOptions={headerRow:false,firstColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
  const rule={style:'solid',width:1.25,fill:'#CEAD99'};
  for(let r=0;r<matrix.length;r++){
    table.rows[r].height=rowHeights[r];
    for(let c=0;c<3;c++){
      const cell=table.getCell(r,c);
      const primary=r===5,head=r===0;
      cell.fill=head?plum:primary?rose:paper;
      cell.borders={top:quiet,bottom:r===3||r===7?rule:quiet,left:quiet,right:quiet};
      cell.margins={left:17,right:17,top:0,bottom:0};
      cell.anchor='center';
      cell.text.style=style(head?21:primary?20:18,head?paper:plum,{
        alignment:c?'right':'left',verticalAlignment:'middle',italic:head,bold:primary,
      });
    }
  }
  notes(slide,[],[orderSource,bothSource,
    `Orchard has ${O.p} poppies, enough for ${O.pairs} pairs. At ${O.count} bunches, ${O.p} − ${2*O.count} = ${O.leftP} poppy and ${O.t} − ${O.count} = ${O.leftT} thistles remain.`,
    `Pier has ${P.pairs} pairs, but its ${P.t} thistles run out first. At ${P.count} bunches, ${P.p} − ${P.count*2} = ${P.leftP} poppies and ${P.t} − ${P.count} = ${P.leftT} thistles remain.`,
    'Friday order sheet, paragraph 3. Parcel cannot combine consignments or buy or use other stock.',artSource]);
}

function receipt() {
  const slide=delivery(rose,{
    Title:heading('Jo’s delivery check'),
    Subtitle:heading(`Count Orchard’s usable stems first. We need at least ${needed.p} poppies and ${needed.t} thistles`),
    'Orange allowance':`${O.leftP} spare poppy`,'Blue allowance':`${O.leftT} spare thistles`,
    'Simultaneous losses':'We can lose all ten stems shown here at once and still fill all 51 orders.',
    'Stop':'If we lose a second poppy or a tenth thistle, stop and call the owner before tying.',
  });
  bloom(slide,'p',259,258,.177,-4,'Poppy allowance','One orange poppy can be unusable. A second would leave too few.');
  for (let i=0;i<O.leftT;i++) {
    const j=i%3,group=Math.floor(i/3);
    bloom(slide,'t',494+i*84+group*12,259+[5,-17,8][j]+[0,4,-3][group],.166,[-6,1,8][j],
      'Thistle allowance '+(i+1),`Blue globe thistle ${i+1} of ${O.leftT} that can be unusable at the same time as one poppy.`);
  }
  notes(slide,[],[orderSource,bothSource,
    `Together, ${O.leftP} unusable poppy and ${O.leftT} unusable thistles leave exactly ${needed.p} and ${needed.t}. A second unusable poppy leaves just ${needed.p-1}, while a tenth unusable thistle leaves just ${needed.t-1}. Either shortfall requires Jo to call the owner before tying.`,artSource]);
}

opening();
recipe();
shortage();
comparison();
receipt();
// The final copy keeps each drawing, crop, relationship and alternative description.
// Identical PNG bytes live in a single media part. Validate and preview that copy.
const resolved = path.resolve(destination);
assert(resolved.startsWith(process.cwd()+path.sep));
assert.equal(await fs.realpath(path.dirname(resolved)),path.dirname(resolved));
await fs.mkdir(resolved);
const original = path.join(resolved, 'original');
await finish(deck,original,{
  explicitTotalSlideCount:5,
  requiredNativeTableOwnerSlides:[4],
  requiredNativeChartOwnerSlides:[],
});

const authored = path.join(original,'out','deck.pptx');
const compact = path.join(original, 'identical-media.pptx');
const proposed = path.join(resolved,'candidate.pptx');
execFileSync('python3',['tools/compact_media.py',authored,compact],{stdio:'inherit'});
// The package writer can omit picture descriptions. Restore only that field
// on the reviewed drawings, using the author's original descriptions above.
const descriptionTool = path.join(resources,'scripts','picture_text.py');
const readPictures = file => JSON.parse(execFileSync('python3',[descriptionTool,file],{encoding:'utf8'}));
const report = readPictures(compact);
assert.equal(report.pictures.length,descriptions.size);
let changed = false;
for (const item of report.pictures) {
  const requested = descriptions.get(item.name);
  assert(requested);
  if (requested!==item.description) changed = true;
  item.description = requested;
}
if (changed) {
  const review = path.join(original,'descriptions.json');
  await fs.writeFile(review,JSON.stringify(report));
  execFileSync('python3',[descriptionTool,compact,'--descriptions',review,'--save-as',proposed],{stdio:'inherit'});
} else await fs.copyFile(compact,proposed);
execFileSync(process.execPath,['tools/refinalize.mjs',resolved,authored,family,
  '12192000,6858000','5','4','-','--review'],{stdio:'inherit'});

assert.deepEqual(readPictures(path.join(resolved,'out','deck.pptx')).pictures,report.pictures);
