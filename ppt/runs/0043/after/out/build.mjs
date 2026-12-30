import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck,box} = await import(path.resolve('examples/photographs.mjs'));
const [dest,brief] = process.argv.slice(2);
const D = await photographicDeck('Instrument Serif',dest,{portrait:true});
const wine='#2D0909', ivory='#FFEACE';
const frame=box(0,0,720,1280);
const stock = new Map();
const add = async (s,file,title,alt,crop,area=frame) => {
  if (!stock.has(file)){
    const blob = await fs.readFile(path.join(brief,file+'.png'));
    stock.set(file,{blob, w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'});
  }
  D.photo(s,stock.get(file),title,alt,area,crop);
};
const words=(s,name,str,bounds,pt,italic=false,alignment='left',color=ivory) =>
  D.text(s,name,str,box(...bounds),D.style(pt,color,{italic,alignment}));
const credit=(s,...names)=>D.notes(s,[],['Concept photographs by OpenAI ImageGen for Interval. '+names.join(', ')+'.']);
const opening=D.layout('Opening',{});
const motion=D.layout('Motion',{});
const reveal=D.layout('Crescent',{});
const match=D.layout('Match',{});
const reminder=D.layout('Reminder',{});
const fixed=[163,0,705.375];
const cover=opening(wine,{});
await add(cover,'shut','The claim tag','A closed green claim tag with its ring at the top and a small brass tab at the lower left.',fixed);
words(cover,'Title','Interval',[6,406,708,270],176,false,'center');
words(cover,'Setting','At the coat check',[22,679,676,97],42,true,'center');
credit(cover,'shut.png');

const a=motion(wine,{});
await add(a,'touch','The touch','A fingertip rests against the small brass tab on the lower left edge of the closed tag.',fixed);
words(a,'Invitation','Your',[502,695,200,106],76);
words(a,'Turn','turn.',[502,802,205,155],77,true);
credit(a,'touch.png');

const b=motion(wine,{});
await add(b,'turn','The swing','The fingertip has pushed the tab to the right. The green cover swings aside to reveal a black crescent.',fixed);
credit(b,'turn.png');

const show=reveal(wine,{});
await add(show,'open','The reveal','The black crescent on the ivory plate is visible below the open green cover.',[235,440,432],box(0,0,720,864));
words(show,'Attendant','Show the attendant',[20,942,680,103],66,false,'center');
words(show,'Symbol','your symbol.',[16,1046,688,166],83,true,'center');
credit(show,'open.png');

const collect=match(wine,{});
await add(collect,'open','On the claim tag','A black crescent opens to the right on the guest’s tag.',[85,555,732],box(0,0,720,285));
words(collect,'Match the coat','Same symbol, same coat.',[10,327,700,117],50,true,'center');
await add(collect,'coat','On the hanger','The same black crescent marks the hanger holding the guest’s coat.',[155,332,734],box(0,460,720,820));
credit(collect,'open.png','coat.png');

const end=reminder(wine,{});
await add(end,'shut','Ring up','The brass ring above the green cover.',[56,0,836],box(0,0,720,236));
words(end,'Orientation','Keep the ring at the top.',[18,267,684,99],44,false,'center');
await add(end,'touch','Push here','A fingertip touches the small brass tab from the left.',[56,725,836],box(0,380,720,220));
words(end,'Push','Push the small brass tab',[16,633,688,74],43,false,'center');
words(end,'Direction','to the right.',[16,707,688,94],45,true,'center');
await add(end,'open','Show this mark','The open tag displays a black crescent.',[7,547,888],box(0,830,720,246));
words(end,'Present','Show the symbol',[16,1096,688,74],43,false,'center');
words(end,'Return','and return the tag.',[16,1170,688,94],45,true,'center');
credit(end,'shut.png','touch.png','open.png');
await D.save(6);

