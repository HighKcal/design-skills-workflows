import path from 'node:path';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';

const [dest,brief,resources] = process.argv.slice(2);
if (!dest || !brief || !resources) throw new Error('Expected an output directory, a brief and resources.');
const {createDeck,box,finish} = await import(path.resolve('tools/engine.mjs'));
const family = 'URW Bookman';
const book = createDeck(family);
const {layout,style,text,notes} = book;
const ink = '#123935', red = '#B42A1C', paper = '#FAF0D4';
const coast = await fs.readFile(path.join(brief,'vera.png'));
const tiles = await fs.readFile(path.join(brief,'basin.png'));
const credit = name => 'Low Season. Original AI still supplied by the filmmaker (' + name + '.png).';
const briefCredit = 'Low Season, teaser brief. Timing and restrictions on the edit.';
const projection = box(0,0,1280,720);
const heavy = {bold:true,italic:true};
const centred = {alignment:'center'};
const frame = (image,x,y,width,alt) => {
  const iw=image.readUInt32BE(16), ih=image.readUInt32BE(20);
  const crop = {left:x/iw,top:y/ih,right:(iw-width-x)/iw,bottom:(ih-width*9/16-y)/ih};
  if (Object.values(crop).some(n => n<0 || n>=1)) throw new Error('Frame extends beyond the still.');
  return {blob:image,contentType:'image/png',alt,crop};
};
const sky = frame(coast,776,274,896,'Pale green sky above soft, sunlit treetops.');
const close = frame(tiles,930,431,640,'An empty red plastic chair casts a long shadow across pale tiles.');
const face = frame(coast,0,0,1672,'Vera in a yellow flowered bathing cap, her eyes turned to the right.');
const wide = frame(tiles,0,0,1672,'The same red chair stands on the bottom of a drained swimming pool. A ladder hangs on the left wall.');
const picture = (page,still,position=projection)=>page.images.add({...still,position});
function copy(page,role,value,bounds,format){
  if (['Title','Panel heading','Subtitle'].includes(role) && /\.$/.test(value)) throw new Error('Check heading punctuation.');
  return text(page,role,value,bounds,format);
}
const opener=layout('Opening credits',{});
const screening=layout('Still frame',{});
const comparison=layout('Cut comparison',{});

const cover=opener('#C5D8C7',{});
// The title and viewing instruction occupy the unbroken sky above the trees.
picture(cover,sky);
copy(cover,'Title','Low Season',box(8,111,1264,223),style(135,red,{...heavy,...centred}));
copy(cover,'Viewing instruction','Give each of the next three stills two seconds.',box(30,346,1220,56),style(19,ink,centred));
notes(cover,[],[credit('vera'),briefCredit]);

// Only the photograph is visible on each of the three manually advanced pages.
for(const [still,name] of [[close,'basin'],[face,'vera'],[wide,'basin']]){
  const page=screening('#122923',{});
  picture(page,still);
  notes(page,[],[credit(name)]);
}

const end=comparison(paper,{});
copy(end,'Title','Vera in the middle',box(52,39,1178,93),style(49,red,heavy));
copy(end,'Edit instructions','Six seconds. Straight cuts. No sound, titles or movement.',box(56,129,1168,52),style(18,ink));
const w=246, gutter=5, x=i=>56+i*(w+gutter);
const strips=[
  {stills:[close,face,wide],head:'Chair first',comment:'I’d keep this cut. I follow Vera’s\ngaze and see the way to my seat.',after:'Down the pool ladder.'},
  {stills:[wide,face,close],head:'Pool first',comment:'Once I’ve seen the empty pool,\nI look to Vera for a reaction.',after:'Up close, it’s just a chair again.'}
];
for (const [r,strip] of strips.entries()){
  const y=239+r*226;
  for(const [i,still] of strip.stills.entries()) picture(end,still,box(x(i),y,w,w*9/16));
  copy(end,'Panel heading',strip.head,box(843,y-9,384,51),style(25,red,heavy));
  copy(end,'Reading of the cut',strip.comment,box(843,y+38,397,62),style(17,ink));
  copy(end,'Last frame',strip.after,box(843,y+108,400,46),style(17,ink,{italic:true}));
}
for(let i=0;i<3;i++){
  copy(end,'Time in both cuts',i*2+'–'+(i+1)*2+' s',box(x(i),402,w,46),style(20,ink,{italic:true,...centred}));
}
notes(end,[],[credit('basin'),credit('vera'),briefCredit]);

await fs.mkdir(dest);
const work=path.join(dest,'authored');
await finish(book,work,{explicitTotalSlideCount:5,requestedSlideCount:5,
  requiredNativeTableOwnerSlides:[],requiredNativeChartOwnerSlides:[]});

// Keep the two original PNGs intact while reusing their bytes across the ten
// independently editable crops. Reattach descriptions lost at PPTX export.
const original=path.join(work,'out','deck.pptx');
const source=path.join(work,'private','shared.pptx');
const candidate=path.join(dest,'candidate.pptx');
const inspect=path.join(resources,'scripts','picture_text.py');
const manifest=path.join(work,'private','descriptions.json');
const py=(script,...args)=>execFileSync('python3',[script,...args],{encoding:'utf8'});
py('tools/compact_media.py',original,source);
const list=JSON.parse(py(inspect,source));
const descriptions=[sky.alt,close.alt,face.alt,wide.alt];
for (const row of strips) row.stills.forEach((still,i)=>{
  descriptions.push(row.head+', '+2*i+' to '+(2*i+2)+' seconds. '+still.alt);
});
if (list.pictures.map(p=>p.slide).join(',')!=='1,2,3,4,5,5,5,5,5,5') throw Error('Check picture order.');
list.pictures.forEach((p,i)=>{p.description=descriptions[i]});
await fs.writeFile(manifest,JSON.stringify(list,null,2));
py(inspect,source,'--descriptions',manifest,'--save-as',candidate);
execFileSync(process.execPath,['tools/refinalize.mjs',dest,original,family,'12192000,6858000','5','-','-','--review'],{stdio:'inherit'});
