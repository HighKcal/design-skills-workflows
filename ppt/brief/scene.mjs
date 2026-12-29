// Fixed pages and notes. The guest designer supplies only slide 3.
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {box,photographicDeck}=await import(pathToFileURL(path.resolve('examples/photographs.mjs')));

export async function show(dest,compose){
 const name='Barlow Condensed';
 const {layout,photo,text,style,notes,save}=await photographicDeck(name,dest);
 const sheet={blob:await fs.readFile(new URL('two.png',import.meta.url)),w:1024,h:1536,contentType:'image/png'};
 const pair={blob:await fs.readFile(new URL('set.png',import.meta.url)),w:1254,h:1254,contentType:'image/png'};
 const frames={set:[29,214,1150,919],cup:[128,41,854,598],saucer:[28,992,944,529]};
 const alts={set:'One blue cup resting on one vermilion saucer.',cup:'Cobalt porcelain cup with a round handle.',saucer:'Vermilion saucer with a circular well.'};
 const paper='#FFF6DF',blue='#10218F',red='#BB3312',ink='#12101A',ice='#AFDDED';
 const source='Fictional commission for Coppia. The porcelain is from the AI studio illustrations two.png and set.png made for this brief.';
 const face=(pt,c,alignment='left',bold=true)=>style(pt,c,{bold,alignment,verticalAlignment:'middle',wrap:'none'});
 const put=(s,k,key,left,top,width,crop=frames[key],alt=alts[key])=>{
   const [x,y,w,h]=crop;
   return photo(s,key==='set'?pair:sheet,k,alt,box(left,top,width,width*h/w),[x,y,w]);
 };
 const t=(s,k,v,r,p,c,a,b)=>text(s,k,v,box(...r),face(p,c,a,b));
 const top=(k,bg,v,r,pt,c)=>layout(k,{Title:[box(...r),face(pt,c)]})(bg,{Title:v});
 const a=top('Coppia',paper,'COPPIA',[28,32,747,326],191,blue);
 put(a,'Cover saucer','saucer',654,356,581).rotation=352;
 put(a,'Cover cup','cup',758,30,435).rotation=11;
 t(a,'Commission','A breakfast service',[43,487,528,96],45,ink);
 t(a,'Client','for the Pier Pavilion',[43,574,542,93],45,ink,'left',false);
 notes(a,[],[source]);
 const b=top('Commission',ice,'48',[35,6,590,480],332,blue);
 t(b,'Unit','BREAKFAST SETTINGS',[53,471,571,109],51,blue);
 t(b,'Brief','One cup and one saucer per guest',[54,581,682,76],30,ink,'left',false);
 put(b,'Ready','set',608,82,637);
 notes(b,[],['48 guests need 48 complete settings. All must be on the table at once.',source]);
 if(compose){
   const s=layout('Stock',{})(paper,{});
   await compose({s,text,style,box,face,put,frames,alts,name,paper,blue,red,ink,ice});
   notes(s,[],['The stocktake counts 28 individual cups and 20 individual saucers. 20 matching sets can be laid now. All eight remaining cups are usable.',source]);
 }
 const d=top('Order',paper,'Order the missing pieces',[47,28,1188,110],61,ink);
 t(d,'Cup order','20 CUPS',[48,155,653,199],122,blue);
 t(d,'Saucer order','28 SAUCERS',[48,335,770,199],122,red);
 t(d,'On delivery','That gives us 48 of each, one setting for every guest.',[53,585,1124,77],29,ink,'left',false);
 put(d,'Order cup','cup',869,78,314);
 put(d,'Order saucer','saucer',800,349,443);
 notes(d,[],['Individual pieces can be ordered in any quantity. 48 minus 28 is 20 cups and 48 minus 20 is 28 saucers.',source]);
 return save(compose?4:3);
}
