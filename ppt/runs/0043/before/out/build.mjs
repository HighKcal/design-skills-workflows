import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck,box}=await import(path.resolve('examples/photographs.mjs'));
const [dest,brief]=process.argv.slice(2);
const D=await photographicDeck('Instrument Serif',dest,{portrait:true});
const wine='#300807', ivory='#FFEDCE';
const scene=D.layout('Scene',{});
const picture=async name=>{
  const blob=await fs.readFile(path.join(brief,name+'.png'));
  return {blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
};
const frame=box(0,0,720,1280);
function line(s,name,copy,rect,size,options={}) {
  D.text(s,name,copy,rect,D.style(size,ivory,{alignment:'center',...options}));
}
const tag=[110,0,705.375];
const photos=new Map();
for(const name of ['shut','touch','turn','open','coat']) photos.set(name,await picture(name));
function place(slide,file,name,alt,rect=frame,crop=tag){
  D.photo(slide,photos.get(file),name,alt,rect,crop);
}
function credit(s,...files) {
  D.notes(s,[],files.map(file=>'Concept photograph by OpenAI ImageGen for Interval ('+file+'.png).'));
}
{
  const s=scene(wine,{});
  place(s,'shut','The claim tag','A closed green coat tag with a brass ring at the top and a small tab on the lower left.');
  line(s,'Title','Interval',box(10,391,700,275),173);
  line(s,'Location','At the coat check',box(35,672,680,104),33,{italic:true});
  credit(s,'shut');
}
{
  const s=scene(wine,{});
  place(s,'touch','First touch','A finger approaches from the left and meets the brass tab below the stud on the closed cover.');
  line(s,'Invitation','Your',box(6,570,198,100),70);
  line(s,'Turn','turn.',box(6,670,198,118),70,{italic:true});
  credit(s,'touch');
}
{
  const s=scene(wine,{});
  place(s,'turn','The turn','The finger pushes the tab right. The cover swings around the fixed stud and reveals a black crescent.');
  credit(s,'turn');
}
const reveal=D.layout('The matching crescents',{
  Lead:[box(25,951,670,95),D.style(60,wine,{alignment:'center'}),'title'],
  Close:[box(20,1046,680,180),D.style(85,wine,{alignment:'center',italic:true}),'body']
});
const stage=box(0,0,720,888);
{
  const s=reveal(ivory,{Lead:'Show the attendant',Close:'your symbol.'});
  place(s,'open','On the open tag','A black crescent on the ivory plate is visible beside the green cover.',stage,[264,365,375]);
  credit(s,'open');
}
{
  const s=reveal(ivory,{Lead:'Same symbol,',Close:'same coat.'});
  place(s,'coat','At the coat rail','An ivory tag bearing the same black crescent hangs from the coat hanger.',stage,[66,35,914]);
  credit(s,'coat');
}
{
  const s=scene(wine,{});
  const third=1280/3;
  const detail=i=>box(0,third*i+(i?4:0),298,third-(i===1?8:4));
  place(s,'shut','Ring','The round brass ring sits above the green cover.',detail(0),[329,0,292]);
  place(s,'touch','Brass tab','A finger touches the tab from the left, ready to push right.',detail(1),[135,631,311]);
  place(s,'open','Crescent','The black crescent is the symbol to show at the counter.',detail(2),[318,510,260]);
  const step=(i,name,words)=>line(s,name,words,box(341,third*i+14,358,third-28),43,
    {alignment:'left',verticalAlignment:'middle'});
  step(0,'Position','Keep the ring\nat the top.');
  step(1,'Movement','Push the small\nbrass tab\nto the right.');
  step(2,'Handover','Show the symbol\nand return\nthe tag.');
  credit(s,'shut','touch','open');
}
await D.save(6);

