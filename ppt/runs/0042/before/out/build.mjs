import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck,box}=await import(path.resolve('examples/photographs.mjs'));
const [dest,brief]=process.argv.slice(2);
const D=await photographicDeck('Instrument Serif',dest,{portrait:true});
const red='#320405', parchment='#FFEBC9', brass='#F5C37A';
const scene=D.layout('Interval',{});
async function put(page,file,title,alt,region,frame=box(0,0,720,1280)){
 const blob=await fs.readFile(path.join(brief,file+'.png'));
 const image={blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
 D.photo(page,image,title,alt,frame,region);
}
function set(page,title,copy,frame,size,italic=false,color=parchment,alignment='center'){
 D.text(page,title,copy,frame,D.style(size,color,{alignment,italic,wrap:'none'}));
}

function credit(page,file){
 D.notes(page,[],['Concept photograph for Interval, created with OpenAI ImageGen and supplied by the client ('+file+'.png).']);
}
const front=[112,0,705.375];
{
 const page=scene(red,{});
 await put(page,'shut','Claim tag','Closed green leather tag with a ring at the top, a round stud and a small brass tab on the lower left.',front);
 set(page,'Title','Interval',box(6,461,708,295),174);
 set(page,'Setting','At the coat check',box(111,753,511,78),32,true,brass);
 credit(page,'shut');
}
{
 const page=scene(red,{});
 await put(page,'touch','Touch the tab','A fingertip touches the small brass tab low on the left edge of the closed green cover.',front);
 set(page,'Invitation','Your',box(224,521,292,160),94);
 set(page,'Movement','turn.',box(224,654,292,160),94,true,brass);
 credit(page,'touch');
}
{
 const page=scene(red,{});
 await put(page,'turn','Swing the cover','The finger pushes the tab right. The cover pivots around the stud, revealing a black crescent.',front);
 credit(page,'turn');
}

const counter=D.layout('At the counter',{
 Line:[box(13,985,694,120),D.style(62,parchment,{alignment:'center',wrap:'none'}),'title'],
 Emphasis:[box(13,1083,694,161),D.style(88,brass,{alignment:'center',italic:true,wrap:'none'}),'body'],
});
const view=box(0,0,720,968);
{
 const page=counter(red,{Line:'Show the attendant',Emphasis:'your symbol.'});
 await put(page,'open','Guest’s symbol','The open green cover leaves the black crescent on the ivory plate in full view.',[17,0,874],view);
 credit(page,'open');
}
{
 const page=counter(red,{Line:'Same symbol,',Emphasis:'same coat.'});
 await put(page,'coat','Matching hanger','A matching black crescent hangs from the wooden hanger between the lapels of the coat.',[238,392,570],view);
 credit(page,'coat');
}
{
 const page=scene(parchment,{});
 const panels=[
  ['shut','Orientation','Ring above the round stud on the closed tag.',[315,0,320],'Keep the ring\nat the top.',136],
  ['touch','Starting point','The fingertip meets the tab from the left, ready to push right.',[102,569,356],'Push the small\nbrass tab\nto the right.',532],
  ['open','Revealed symbol','A black crescent on the open tag.',[301,455,310],'Show the symbol\nand return\nthe tag.',962],
 ];
 for (const [i,[file,title,alt,region,copy,y]] of panels.entries()){
  await put(page,file,title,alt,region,box(0,i*430,270,420));
  set(page,title+' reminder',copy,box(308,y,404,247),43,false,red,'left');
 }
 D.notes(page,[],['Concept photographs for Interval, created with OpenAI ImageGen and supplied by the client. The images are shut.png, touch.png and open.png from top to bottom.']);
}
await D.save(6);

