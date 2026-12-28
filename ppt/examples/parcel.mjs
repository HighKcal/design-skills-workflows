// Run from ppt/ with the local runtime. Each occurrence stays a separate, editable picture.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';

const [dest,kind='order']=process.argv.slice(2);
assert(['order','card','border','inventory','pairs'].includes(kind));
const root='runs/0018/frozen/brief/';
const deck=await photographicDeck('URW Gothic',dest);
const {text,photo,style,layout,notes,save}=deck;
const [source,orders,prices]=await Promise.all([
 fs.readFile(root+'stems.png'),fs.readFile(root+'order.md','utf8'),fs.readFile(root+'offers.csv','utf8')
]);
const ink='#20142B',plum='#3A1649',paper='#FFF7E1',apple='#D4F645',milk='#FFFDF5';
const art={blob:source,w:1254,h:1254,contentType:'image/png'};
const [pier,orchard]=prices.trim().split(/\r?\n/).slice(1).map(l=>{
 const [name,x,y]=l.split(','),p=Number(x),t=Number(y),pairs=Math.floor(p/2),made=Math.min(pairs,t);
 return {name,p,t,pairs,made,total:p+t,a:p-2*made,b:t-made};
});
const qty=Number(orders.match(/(\d+) paid orders/)[1]);
assert.deepEqual([pier.name,orchard.name,pier.p,pier.t,orchard.p,orchard.t,qty],['Pier','Orchard',120,49,103,60,51]);
assert.deepEqual([pier.made,orchard.made,pier.a,pier.b,orchard.a,orchard.b],[49,51,22,0,1,9]);
const cite=[
 'Parcel, a fictional florist. Friday order sheet (order.md), 51 paid orders. One bunch takes two orange poppies and one blue globe thistle. No substitutes or extra stock.',
 'Two fictional offers (offers.csv). Both have the same price and delivery date. Only one supplier can be booked. Booking assumes sound stems.',
 'Artwork supplied as stems.png. The orange flower is a poppy. The blue one is a globe thistle.'
];
let num=0;
const slide=layout('Friday at Parcel',{});
function word(s,name,t,r,sz,color=ink,bold=false,alignment='left'){
 return text(s,name,t,box(...r),style(sz,color,{bold,alignment,verticalAlignment:'middle',wrap:'none'}));
}
function flower(s,portion,r,f,label,angle=0,mirror=false){
 const isBlue=f==='b';
 if(isBlue)assert(portion[0]>=728);
 else assert(portion[0]+portion[2]<=700);
 const im=photo(s,art,(isBlue?'Thistle ':'Poppy ')+ ++num,label,box(...r),portion);
 im.rotation=angle;
 im.flipHorizontal=mirror;
 return im;
}
const no={style:'solid',fill:'none',width:0};
const captions={p:'Orange poppies',t:'Blue thistles',total:'Total stems',pairs:'Whole poppy pairs',made:'Complete bunches',a:'Poppies left',b:'Thistles left'};
function ledger(s,ordered,study){
 const labels=study?{...captions,p:'Poppy stems',t:'Thistle stems'}:captions;
 const fields=ordered?['total','p','pairs','t','made','a','b']:['p','t','total','pairs','made','a','b'];
 const rows=[['Friday’s stock','Pier','Orchard'],...fields.map(k=>[labels[k],String(pier[k]),String(orchard[k])])];
 const t=s.tables.add({rows:8,columns:3,left:52,top:study?127:143,width:681,height:413,columnWidths:[336,145,200],values:rows});
 t.name='Whole bunches from one supplier';
 t.styleOptions={headerRow:false,bandedRows:false,bandedColumns:false,firstColumn:false};
 for(let j=0;j<rows.length;j++){
  t.rows[j].height=j===5?63:50;
  for(let c=0;c<3;c++){
   const cell=t.getCell(j,c),hi=j===5;
   cell.fill=hi?plum:paper;
   cell.margins={top:0,bottom:0,left:12,right:14};
   cell.borders={left:no,right:no,top:no,bottom:{style:'solid',fill:hi?plum:'#B8AA9B',width:1}};
   cell.anchor='center';
   cell.text.style=style(hi?21:19,hi?milk:plum,{bold:hi||j===0,alignment:c?'right':'left',verticalAlignment:'middle'});
  }
 }
}
function account(ordered,study=false){
 const s=slide(paper);
 word(s,'Title','Orchard fills all 51 orders',[53,study?28:8,858,81],39,plum,true);
 if(!study)word(s,'Booking','Same price. Both can deliver on time. Choose one supplier.',[55,79,712,53],17,ink);
 ledger(s,ordered,study);
 flower(s,[11,0,625],[752,25,524,486],'p','The one poppy left after making 51 Orchard bunches.');
 word(s,'What remains','One poppy left',[756,533,509,70],30,plum,true,'center');
 word(s,'Recipe','Each bunch takes a pair of poppies and one thistle.\nThe smaller of the two counts sets the limit.',[55,568,729,104],18,ink);
 word(s,'After the order','after all 51 are tied.',[752,600,515,64],21,plum,false,'center');
 notes(s,[],[...cite,'At full yield, Pier uses 98 poppies and all 49 thistles. Orchard uses 102 poppies and 51 thistles.']);
}
const blush='#FFD8DB';
// Place the centre of the bloom at (x, y) even when the whole stem is tilted.
function projected(s,type,x,y,bloom,h,angle=0,flip=false,label){
 const rgb=type==='b',cut=rgb?[733,0,520]:[0,0,676],k=bloom/(rgb?430:618),
  w=cut[2]*k,hh=Math.min(1254*k,h),fx=(rgb?250:330)-cut[2]/2,
  u=(flip?-1:1)*fx*k,v=(rgb?246:250)*k-hh/2,theta=angle*Math.PI/180;
 return flower(s,cut,[x-w/2-u*Math.cos(theta)+v*Math.sin(theta),y-hh/2-u*Math.sin(theta)-v*Math.cos(theta),w,hh],type,
  label??(rgb?'The blue globe thistle in Parcel’s signature bunch.':'One of two orange poppies in the same bunch.'),angle,flip);
}
// The same three stems sit behind the letters and appear in full after the turn.
function display(s,blue=true){
 projected(s,'o',166,170,150,510,-14);
 projected(s,'o',391,258,190,500,-4,true);
 if(blue)projected(s,'b',783,260,161,425,18);
}
function logo(s,fg,blue=true){
 display(s,blue);
 word(s,'Title','Parcel',[0,5,1280,427],293,fg,true,'center');
}
function cover(){
 const s=slide(plum),fg=paper;
 logo(s,fg);
 word(s,'Offer','Buy from Orchard',[681,416,537,80],34,apple,true,'right');
 word(s,'Promise','Their 103 poppies and 60 thistles\ncan fill all 51 Friday orders if intact.',[693,500,525,114],20,fg,false,'right');
 word(s,'Disclosure','A fictional flower shop',[746,624,472,59],14,fg,false,'right');
 notes(s,[],[...cite,'Parcel has 51 paid orders. Book Orchard, assuming its stems are usable on arrival.']);
}
function bunch(){
 const s=slide(plum),fg=paper;
 display(s);
 word(s,'Title','A bunch for\nthe last train\nhome',[847,16,375,209],32,fg,true,'right');
 word(s,'Recipe','Three whole stems.\nOne bloom each.\nNo substitutes.',[887,258,335,156],21,fg,false,'right');
 word(s,'Poppies','2 orange poppies',[54,594,440,84],27,fg,true);
 word(s,'Thistle','1 blue globe thistle',[507,594,442,84],27,fg,true);
 word(s,'For Friday','51 orders need\n102 poppies\nand 51 thistles.',[890,469,330,155],22,apple,true,'right');
 notes(s,[],[...cite,'This is Parcel’s signature bunch for one customer.']);
}
function empty(){
 const s=slide(blush);
 logo(s,plum,false);
 word(s,'Sold out','Pier stops at 49',[651,423,575,102],43,plum,true,'right');
 word(s,'Capacity','Pier has 169 stems, six more than Orchard,\nbut only 49 thistles. That leaves 22 poppies\nand no blue flower for the last two orders.',[542,524,686,139],20,plum,false,'right');
 notes(s,[],[...cite,'The thistle from the opening page is missing from the c. The two poppies show one unfinished bunch. Pier has 22 poppies left in all.']);
}
function border(){
 const s=slide(plum);
 for(let i=0;i<11;i++){
  projected(s,'o',79+i*112,55+9*(i%2),105,187,i%2?4:-5,!!(i%2),'Leftover poppy '+(i+1)+' of 22.');
  projected(s,'o',79+i*112,652-9*(i%2),105,188,i%2?176:184,!(i%2),'Leftover poppy '+(i+12)+' of 22.');
 }
 word(s,'Title','Pier has 22 poppies left',[16,223,1248,121],59,paper,true,'center');
 word(s,'Fact','Pier has 169 stems, six more than Orchard. After 49 bunches, all 49 thistles are gone.\nEven with these poppies left, we can’t tie the last two bunches.',[26,362,1228,135],21,apple,false,'center');
 notes(s,[],[...cite,'The two rows of 11 poppies show what Pier has left after filling 49 of 51 orders.']);
}
function card(){
 const s=slide(plum),fg=paper;
 word(s,'Title','Jo, count the usable stems',[34,30,1212,98],40,fg,true,'center');
 word(s,'Delivery','Check each kind separately when Orchard arrives on Friday.',[48,125,1184,62],21,fg,false,'center');
 // Each threshold repeats the flower it calls for in the counter of a digit.
 projected(s,'o',309,289,69,73,-6,false,'An orange poppy inside the zero in 102.');
 projected(s,'b',902,321,59,53,4,false,'A blue globe thistle in the curve of the five in 51.');
 word(s,'Poppy minimum','102',[32,172,555,235],147,fg,true,'center');
 word(s,'Thistle minimum','51',[683,172,554,235],147,fg,true,'center');
 word(s,'Connection','and',[539,244,201,105],36,fg,true,'center');
 word(s,'Left label','orange poppies or more',[25,409,567,76],22,fg,true,'center');
 word(s,'Right label','blue globe thistles or more',[679,409,562,76],22,fg,true,'center');
 word(s,'Poppy load','We expect 103. One can be damaged.',[9,472,599,73],18,fg,false,'center');
 word(s,'Thistle load','We expect 60. Nine can be damaged.',[662,472,610,73],18,fg,false,'center');
 word(s,'Both','Both losses can happen at once.',[14,536,1252,57],18,fg,false,'center');
 word(s,'Stop','If either count falls short, stop and call the owner before tying.',[15,597,1250,89],23,apple,true,'center');
 notes(s,[],[...cite,'Only tie the 51 bunches if both targets are met. A second damaged poppy or a tenth damaged thistle would put the order at risk.']);
}
if(kind==='order'){
 cover();
 bunch();
 empty();
 account(true);
 card();
 await save(5,{tables:[4]});
}else if(kind==='card'||kind==='border'){
 if(kind==='card')card();else border();
 await save(1,{coverRole:'none'});
}else{
 // Rebuild the two study pages exactly as they were shown before copy edits.
 account(kind==='pairs',true);
 await save(1,{coverRole:'none',tables:[1]});
}
