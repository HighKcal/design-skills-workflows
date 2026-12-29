import fs from 'node:fs/promises';
import {quiet} from '../../tools/engine.mjs';
import {box,photographicDeck} from '../photographs.mjs';
import {cutoff} from './ledger.mjs';
const [directory] = process.argv.slice(2);
const name='Barlow Condensed';
const {layout,text,notes,style,photo,save}=await photographicDeck(name,directory,{portrait:true});
const art = {blob:await fs.readFile(new URL('wake.png',import.meta.url)),w:1254,h:1254,contentType:'image/png'};
const ink='#11100F',paper='#FFF9EB',flare='#FF6036';
const face=(pt,c=ink,bold=false,alignment='left')=>style(pt,c,{bold,alignment,verticalAlignment:'middle',wrap:'none'});
const t=(s,n,v,xy,pt,col=ink,bold=false,align='left')=>text(s,n,v,box(...xy),face(pt,col,bold,align));
const s=layout('Closing ledger',{})(ink,{});
photo(s,art,'The night crossing','An orange-roofed ferry leaves a fan of silver waves like the grooves of a record.',box(0,0,720,391),[0,0,1254]);
t(s,'Title','NIGHT FERRY',[32,21,425,109],57,paper,true);
t(s,'Pressing','Second pressing',[37,117,375,70],30,flare);
t(s,'Net count','Check the final ledger',[38,399,665,77],39,paper,true);
t(s,'Copies','Subtract cancellations from paid copies.',[39,475,665,55],26,paper);
const values=[['Copies at cutoff','Cutoff rule'],...cutoff.slice(1)];
const heights=[72,90,100,95,100,90],rule={style:'solid',fill:ink,width:1.2};
const grid=s.tables.add({name:'By paid copies',values,rows:6,columns:2,top:548,left:0,width:720,height:547,columnWidths:[393,327]});
grid.name='Press or refund';
grid.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
for(const [r,row] of values.entries()){
 grid.rows[r].height=heights[r];
 for(let c=0;c<2;c++){
  const cell=grid.getCell(r,c), warn=r>0&&r%2===1;
  const go=r===2||r===4; cell.fill=go?paper:ink;
  cell.borders={top:quiet,bottom:r===0||r===5?{...rule,fill:paper,width:1}:quiet,left:quiet,right:quiet};
  cell.margins={top:0,bottom:0,left:40,right:40};
  cell.anchor='center';
  cell.text.style=face(r===0?23:39,go?ink:warn&&c?'#FF7143':paper,go||(warn&&c===1),c?'right':'left');
 }
}
t(s,'Deadline','By noon in London on 9 Feb 2027,',[38,1105,665,54],29,paper,true);
t(s,'Assignee','Mara Chen confirms the run or releases the slot.',[39,1158,665,54],26.5,paper);
t(s,'Refund instruction','For refunds, release the slot. Pay the plant $0.',[39,1209,657,55],26.5,paper);
notes(s,[],['Fictional approval exercise. Runout, Production desk memo, 7 February 2027.','AI cover proposal generated for Night Ferry, wake.png.']);
await save(1,{tables:[1],coverRole:'none'});
