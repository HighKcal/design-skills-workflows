import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck,box}=await import(path.resolve('examples/photographs.mjs'));
const [dest,brief]=process.argv.slice(2);
const D=await photographicDeck('Instrument Serif',dest,{portrait:true});
const scene=D.layout('Interval',{});
const burgundy='#310508', paper='#FFEBD0';
const page=()=>scene(burgundy,{});
const pool=new Map();
async function shot(slide,file,name,alt,rect,crop) {
  if (!pool.has(file)) {
    const blob=await fs.readFile(path.join(brief,file+'.png'));
    pool.set(file,{blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'});
  }
  return D.photo(slide,pool.get(file),name,alt,box(...rect),crop);
}
function words(slide,name,copy,rect,size,italic=false,alignment='left',color=paper) {
  return D.text(slide,name,copy,box(...rect),D.style(size,color,{italic,alignment}));
}
function credit(slide,...sources) {
  D.notes(slide,[],sources.map(file=>file+'.png, supplied concept photograph for Interval, created with OpenAI ImageGen.'));
}
const screen=[0,0,720,1280];
const fixed=[116,0,705.375];
{
  const slide=page();
  await shot(slide,'shut','The claim tag','A closed green tag with its brass ring at the top and a little tab at lower left.',screen,fixed);
  words(slide,'House name','Interval',[9,357,702,310],165,false,'center');
  words(slide,'Location','At the coat check',[43,625,650,108],31,true,'center');
  credit(slide,'shut');
}
{
  const slide=page();
  await shot(slide,'touch','A fingertip at the edge','With the ring up, a fingertip meets the small brass tab on the lower left.',screen,fixed);
  words(slide,'Invitation','Your',[26,564,180,125],66);
  words(slide,'Action','turn.',[25,650,187,130],63,true);
  credit(slide,'touch');
}
{
  const slide=page();
  await shot(slide,'turn','The moving tab','The finger pushes right, swinging the green cover aside to reveal a black crescent.',screen,fixed);
  credit(slide,'turn');
}
{
  const slide=page();
  await shot(slide,'open','The uncovered plate','A black crescent appears on the ivory plate to the left of the open cover.',screen,fixed);
  words(slide,'Recipient','Show the\nattendant',[231,848,234,151],39,false,'center',burgundy);
  words(slide,'What to show','your\nsymbol.',[231,965,234,178],46,true,'center',burgundy);
  credit(slide,'open');
}
{
  const slide=page();
  await shot(slide,'open','The visitor’s crescent','Close view of the black crescent under the green cover on the visitor’s tag.',[0,0,720,351],[172,563,558]);
  words(slide,'The match','Same symbol, same coat.',[14,387,692,119],47,true,'center');
  await shot(slide,'coat','The hanger’s crescent','A matching black crescent hangs from the wooden hanger holding the coat.',[0,515,720,765],[164,372,720]);
  credit(slide,'open','coat');
}
{
  const slide=page();
  await shot(slide,'shut','Where to hold','The brass ring sits above the round stud on the closed cover.',[0,0,281,424],[318,0,313]);
  await shot(slide,'touch','Where to push','A finger approaches the little brass tab from the left.',[0,428,281,424],[104,614,324]);
  await shot(slide,'open','What to return','The open tag displays a black crescent on its ivory plate.',[0,856,281,424],[290,456,322]);
  words(slide,'Orientation','Keep the ring\nat the top.',[332,140,365,190],41);
  words(slide,'Motion','Push the small\nbrass tab\nto the right.',[332,535,365,268],41);
  words(slide,'Hand back','Show the symbol\nand return\nthe tag.',[332,963,365,268],41);
  credit(slide,'shut','touch','open');
}
await D.save(6);

