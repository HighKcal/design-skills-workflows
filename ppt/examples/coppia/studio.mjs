import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {quiet} from '../../tools/engine.mjs';
import {box,photographicDeck} from '../photographs.mjs';

const [dest,choice='inside']=process.argv.slice(2);
assert(['inside','two'].includes(choice));
const {layout,text,style,notes,photo,save}=await photographicDeck('Barlow Condensed',dest);
const ceramic=async (file,w=1024,h=1536)=>({blob:await fs.readFile(file),w,h,contentType:'image/png'});
const front=await ceramic('runs/0029/frozen/brief/two.png');
const both=await ceramic('runs/0029/frozen/brief/set.png',1254,1254);
const above=await ceramic(new URL('./above.png',import.meta.url));
const paper='#FFF6DF',ice='#ACD7EB',ink='#16111A',blue='#0A2193',red='#C3320E';
const note='Fictional commission for 48 guests at the Pier Pavilion. Coppia porcelain. Original AI product studies, front and overhead views.';
const face=(p,c=ink,bold=true,alignment='left',italic=false)=>style(p,c,{bold,italic,alignment,verticalAlignment:'middle',wrap:'none'});
const t=(s,key,v,x,y,w,h,...a)=>text(s,key,v,box(x,y,w,h),face(...a));
const frame=(name,fill=paper)=>layout(name,{})(fill,{});
const centre=(s,key,v,x,y,w,h,p,c,b=true)=>t(s,key,v,x-w/2,y-h/2,w,h,p,c,b,'center');
const source=(s,fact)=>notes(s,[],[fact,note]);
const crops={
 cup:[front,128,41,854,598,'Blue cup with a circular handle.'],
 saucer:[front,28,992,944,529,'Individual orange saucer.'],
 ready:[both,29,214,1150,919,'A cobalt cup on its vermilion saucer.'],
 top:[above,34,16,844,548,'Overhead view of a cobalt cup.'],
 base:[above,65,602,874,874,'A vermilion saucer seen from above.']
};
function piece(s,key,ref,cx,cy,w,angle=0,caption=''){
 const [art,x,y,sw,sh,label]=crops[ref];
 const h=w*sh/sw;
 const im=photo(s,art,key,caption+label,box(cx-w/2,cy-h/2,w,h),[x,y,sw]);
 im.rotation=(angle%360+360)%360;
}
function setting(s,name,x,y,size,angle,state='paired'){
 // The saucers catch light from the same window. Only the cup handles turn.
 if(state==='paired')piece(s,name+' saucer','base',x,y,size);
 piece(s,name+' cup','top',x,y,size*844/874,angle,state==='paired'?'Resting on a saucer. ':'Waiting for a saucer. ');
}
function loop(s,key,n,cx,cy,radius,w,first=-90,paired=n){
 for(let i=0;i<n;i++){
  const a=first+360*i/n;
  const b=a*Math.PI/180;
  setting(s,key+' '+(i+1),cx+radius*Math.cos(b),cy+radius*Math.sin(b),w,a+90,i<paired?'paired':'single');
 }
}
function cover(){
 const s=frame('Breakfast service');
 piece(s,'Hover','cup',930,347,610,-14);
 centre(s,'Title','Coppia',316,124,601,229,138,ink,true);
 piece(s,'Tilt','saucer',327,432,575,15);
 t(s,'Client','Breakfast at the Pier Pavilion',554,577,670,103,37,blue,false,'right',true);
 source(s,'New breakfast service for the Pier Pavilion.');
}

const seats=48, cups=28, plates=20;
const filled=Math.min(cups,plates), waiting=cups-filled, open=seats-cups;
assert.deepEqual([filled,waiting,open],[20,8,20]);
const stockNote='Stock is 28 cups plus 20 saucers. Of 48 individual pieces, 20 pairs can be set immediately. The other 8 cups are all usable.';
const fixNote='If eight of the new saucers go under the eight spare cups, we have 28 complete settings. The other 20 guests need one of each.';
const orderNote='Order exactly 20 individual cups and 28 individual saucers. These quantities already include the 8 saucers shown on the previous page. Any quantity of each piece may be bought.';

function service(){
 const s=frame('What the room needs',ice);
 centre(s,'Title','48',358,295,590,435,316,blue);
 centre(s,'Guests','GUESTS',358,550,563,119,68,blue);
 piece(s,'First setting','ready',937,296,608);
 centre(s,'Pair','One cup and one saucer each',937,609,630,98,37,ink,false);
 source(s,'All 48 guests take breakfast together. Each place needs one cup and one saucer.');
}
function halo(s,n){
 const title=n+'';
 const cx=358,cy=360,r=305,w=65;
 loop(s,'Outer '+n,28,cx,cy,r,w,90+45/7,n===20?20:28);
 if(n===48)loop(s,'Inner '+n,20,cx,cy,222,w,-90);
 centre(s,'Ready count',title,cx,cy-50,348,264,187,blue);
 centre(s,'Status',n===48?'SETS AFTER DELIVERY':n===28?'SETS IN ALL':'SETS READY',cx,cy+(n===48?91:106),357,69,n===48?26:35,blue);
}
function leftStock(){
 const s=frame('Stock');
 halo(s,20);
 t(s,'Title','48 pieces in stock',720,33,535,112,51,ink);
 t(s,'Cups on hand','28 cups',717,151,525,128,77,blue);
 t(s,'Saucers on hand','20 saucers',717,276,525,128,77,red);
 t(s,'What is missing','Eight cups have no saucer.',721,506,517,72,32,ink,false);
 t(s,'Places','We can seat 20 guests now.',721,568,530,68,32,ink,false);
 source(s,stockNote);
}
function leftSaucers(){
 const s=frame('Pair the spare cups',ice);
 halo(s,28);
 t(s,'Title','With 8 new saucers',717,29,538,129,50,red);
 t(s,'What happens','Each spare cup gets a match.',720,187,531,65,31,ink,false);
 t(s,'New count','We could seat 28 guests.',720,245,539,71,31,ink,false);
 t(s,'To finish','20 guests',718,410,536,123,67,blue);
 t(s,'What to buy','would still need a cup and saucer.',717,534,553,86,29,ink,false);
 source(s,fixNote);
}
function orbit(s,n){
 for(const [i,[x,y,k,r,w]] of [[353,360,20,284,84],[972,462,8,177,112]].entries()){
  loop(s,'Group '+n+' '+i,k,x,y,r,w,-90,i===0||n===28?k:0);
  centre(s,'Qty '+i,k+'',x,y-(i===0?45:27),i===0?349:159,i===0?271:157,i===0?217:115,blue);
  centre(s,'Count '+i,i===0?'READY NOW':n===28?'MORE SETS':'SPARE CUPS',x,y+(i===0?112:66),i===0?386:221,i===0?63:51,i===0?41:24,blue);
 }
}
function pair(n){
 const s=frame('Two tables '+n,n===20?paper:ice);
 orbit(s,n);
 if(n===20){
  centre(s,'Title','48 pieces in stock',972,67,562,116,53,ink);
  centre(s,'Stock cups','28 cups',818,163,200,76,40,blue);
  centre(s,'Stock saucers','20 saucers',1080,163,260,76,40,red);
 }else{
  centre(s,'Title','With 8 new saucers',972,64,560,98,48,red);
  centre(s,'Total','We could seat 28 guests.',972,138,580,68,32,ink);
  centre(s,'Waiting','20 guests would still need both.',972,192,580,65,28,ink,false);
 }
 source(s,n===20?stockNote:fixNote);
}

function checkout(){
 const s=frame('The full order');
 halo(s,48);
 t(s,'Title','Place one order',709,34,563,119,58,ink);
 const values=[['Item','Stock','Order','Total'],['Cups',cups,open,seats],['Saucers',plates,open+waiting,seats]].map(r=>r.map(String));
 const widths=[189,118,128,118],heights=[80,121,121];
 const table=s.tables.add({name:'Purchase order',left:702,top:180,width:553,height:322,values,
   rows:3,columns:4,columnWidths:widths});
 table.name='Order for the Pier Pavilion';
 table.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
 const rule={style:'solid',width:2,fill:ink};
 for(const [r,row] of values.entries()){
  table.rows[r].height=heights[r];
  for(const [c,value] of row.entries()){
   const cell=table.getCell(r,c),item=r===1?blue:red,hot=c===2;
   cell.fill=hot?r===0?ink:item:paper;
   cell.borders={top:quiet,left:quiet,right:quiet,bottom:hot?quiet:rule};
   cell.margins={top:0,bottom:0,left:9,right:9};
   cell.anchor='center';
   cell.text.style=face(!r?27:!c?34:hot?53:38,hot?paper:!r?ink:item,!r||hot||!c,c?'center':'left');
  }
 }
 t(s,'Included','The 28 saucers include the eight',711,555,546,66,29,ink,false);
 t(s,'Match','for the spare cups.',711,609,549,70,29,ink,false);
 source(s,orderNote);
}
cover();
service();
if(choice==='inside'){
 leftStock();
 leftSaucers();
}else{
 pair(20);
 pair(28);
}
checkout();
await save(5,{tables:[5],shareMedia:true});
