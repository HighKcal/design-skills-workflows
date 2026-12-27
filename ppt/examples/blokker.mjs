// Three editorial readings of Jac. de Nijs's photographs.
// From ppt/ after sourcing tools/runtime.sh, choose a new destination and one of
// usher, steps, floor. Example: "$RUNTIME_NODE" examples/blokker.mjs .work/new-cut floor
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { photographicDeck, box } from './photographs.mjs';

const [dest, cut='usher'] = process.argv.slice(2);
assert(['usher','steps','floor'].includes(cut));
assert(dest && path.dirname(path.resolve(dest)) === path.resolve('.work'));
const pairs = {
  5173: ['aa6c2962','The auction hall before the performance'],
  5171: ['aa6c27a0','George Harrison and Paul McCartney from behind'],
  5176: ['aa6c2bba','The audience'],
  5172: ['aa6c2872','Fans dancing on the benches'],
  5181: ['aa6c2fc0','Fans lying on the benches']
};
const archive = {};
for (const [key, [handle, detail]] of Object.entries(pairs)) {
  const blob = await fs.readFile('examples/blokker/916-'+key+'.jpg');
  const src = 'Jac. de Nijs / Anefo, Nationaal Archief, CC0. '+detail+'. Blokker, the Netherlands, June 1964. Photograph 916-'+key+'. https://www.nationaalarchief.nl/onderzoeken/fotocollectie/'+handle+'-d0b4-102d-bcf8-003048976d84';
  archive[key] = {w:key==='5172'?2610:2607,h:key==='5172'?2640:2613,blob,src};
}
const dates = 'The Nationaal Archief catalogue gives 7 June 1964. Beeld & Geluid reports two concerts on 6 June. Both accounts place the Beatles in Blokker in June 1964. https://www.beeldengeluid.nl/tilt/beatles-van-flop-naar-top-2000';
const identity = 'The Annotatie field in each Nationaal Archief record identifies the two fans in 916-5172 and 916-5181 as the same people. Neither record specifies which photograph came first.';
const black = '#090908', gold = '#FFE592', paper = '#FFF9EA', red = '#FF4726';
const serif = cut!=='steps';
const family = serif?'Times New Roman':'Arial Narrow';
const d = await photographicDeck(family,dest);
const {style,layout,notes,photo} = d;
const single = layout('Photograph', {});
let elapsed = 0;
const script = [];
function slot(x,y,w,h,pt,options={}) {
  const {color=serif?gold:black, align='center', bold=!serif, italic=serif, type='title'} = options;
  return [box(x,y,w,h),style(pt,color,{bold,italic,alignment:align, verticalAlignment:'middle',wrap:'none'}),type];
}
function page(name, dur, lines, pics, bg=black, extras={}) {
  const roles = {}, words = {};
  for (const [role, value, valueStyle] of lines) {
    assert(!/\.$/.test(value));
    roles[role]=valueStyle; words[role]=value;
  }
  const sl=(lines.length ? layout(name,roles):single)(bg,words);
  const ids = new Set();
  for (const [id,scene,alt,frame,crop] of pics) {
    ids.add(id);
    photo(sl,archive[id],name+' / '+scene,alt,box(...frame),crop);
  }
  for (const n of extras.also??[]) ids.add(n);
  const evidence = Array.from(ids,n=>archive[n].src);
  if (extras.match) evidence.push(identity);
  if (extras.format) evidence.push('The catalogue identifies the format of each original black-and-white negative as 6 × 6 cm in the Afmetingen field. This is the film format, independent of projection size.');
  if (elapsed===0 || extras.date) evidence.push(dates);
  const cues=['Show in silence from '+elapsed+' to '+(elapsed+dur)+' seconds. Hold for '+dur+' seconds.'];
  if (extras.cue) cues.push(extras.cue);
  notes(sl,cues,evidence);
  script.push({name,dur,cues,evidence,words});
  elapsed+=dur;
}
const whole = [0,0,1280,720];
if (cut==='usher') {
  page('House lights',7,[
    ['Title','Please take your seats',slot(0,225,1280,245,95)]
  ],[
    [5173,'Upper rows','Empty benches run diagonally across the auction hall.',[0,0,1280,225],[1130,860,1470]],
    [5173,'Lower rows','A second strip of the vacant rows below the title.',[0,495,1280,225],[1130,1225,1470]]
  ],black,{cue:'The opening invitation addresses the present audience.'});
  page('Auction hall',7,[
    ['Title','Blokker auction hall, the Netherlands',slot(42,610,950,103,31,{align:'left',italic:false,color:paper})],
    ['Date','June 1964',slot(970,610,268,103,31,{align:'right',type:'body'})]
  ],[
    [5173,'Arrival','A Beatles banner hangs over rows of empty benches in Blokker.',[0,0,1280,605],[133,99,1842]]
  ],black,{date:true});
  page('House question',8,[
    ['Title','How do you sit still at a Beatles concert?',slot(48,32,1184,104,48,{align:'left'})]
  ],[
    [5176,'Front row','In a crowd of raised hands, one spectator wears a Beatles Fan badge.',whole,[0,151,2607]]
  ]);
  page('Balance',4,[],[
    [5172,'Arms','One dancer holds his arms wide while another bends forward.',whole,[372,353,2034]]
  ]);
  page('A dance floor',9,[],[
    [5172,'Dancers','Two fans dance on the benches, one with arms outstretched and another with bare feet.',[320,0,640,720],[393,265,1984]]
  ]);
  page('Lengthwise',10,[],[
    [5181,'Both fans','Two people lie head to toe across the benches, one with an arm outstretched and another wearing sunglasses.',whole,[0,981,2607]]
  ]);
  page('Two photographs',8,[
    ['Title','The same two fans',slot(30,581,1220,107,45)]
  ],[
    [5172,'Dance','Two concertgoers dance on the benches.',[98,36,526,532],[0,0,2610]],
    [5181,'Recline','The same two people lie on the benches in opposite directions.',[656,36,531,532],[0,0,2607]]
  ],black,{match:true});
  page('House lights return',7,[
    ['Title','Photographs by Jac. de Nijs',slot(0,218,1280,157,53,{color:paper})]
  ],[
    [5173,'Benches','Empty rows of benches seen from above.',[0,0,1280,225],[1130,860,1470]],
    [5172,'Steps','A bare foot and a pair of shoes. One heel is off the ground.',[0,377,1280,343],[380,1884,2167]]
  ]);
} else if (cut==='steps') {
  page('Bill',6,[
    ['Title','HEAD\nTO\nTOE',slot(727,0,533,690,153)]
  ],[
    [5172,'Profile','One of the dancing fans turns to the right and reaches out.',[0,0,714,720],[591,259,1019]]
  ],red);
  page('The performers',7,[
    ['Title','The Beatles at the auction hall',slot(40,15,732,92,37,{align:'left',color:paper,bold:false})],
    ['Location','Blokker, June 1964',slot(784,21,456,80,37,{align:'right',type:'body',color:paper,bold:false})]
  ],[
    [5171,'Stage','Two musicians face a hall full of spectators in Blokker.',whole,[0,124,2607]]
  ],black,{date:true});
  page('Stage',5,[
    ['Title','ON STAGE',slot(28,536,1224,174,106,{align:'left'})]
  ],[
    [5171,'Shoes','Polished shoes beside the microphone cables on stage.',[0,0,1280,535],[156,1534,1100]]
  ],red);
  page('Seats',5,[
    ['Title','ON THE BENCHES',slot(28,536,1224,174,106,{align:'left'})]
  ],[
    [5172,'Footwork','A fan in boots and a barefoot fan dance on the benches.',[0,0,1280,535],[497,1633,2080]]
  ],red);
  page('Duet',9,[],[
    [5172,'Two dancers','Two concertgoers dance on the benches in the auction hall.',[283,0,714,720],[234,225,2240]]
  ]);
  page('Across the left end',3,[
    ['Title','HEAD',slot(603,331,677,280,182)]
  ],[
    [5181,'Head and toes','One fan’s head lies close to the other fan’s bare feet.',[0,0,602,720],[390,1096,532]]
  ],red);
  page('Across the right end',3,[
    ['Title','TO TOE',slot(0,318,680,233,150)]
  ],[
    [5181,'Glasses and boots','Sunglasses and dark boots at the other end of the two reclining figures.',[680,0,600,720],[1793,1220,807]]
  ],red);
  page('The full pairing',14,[
    ['Title','THE SAME TWO FANS',slot(28,10,1224,109,36,{align:'center',color:paper})]
  ],[
    [5181,'Head to toe','The two fans lie head to toe across the benches in Blokker.',[0,135,1280,585],[0,970,2607]]
  ],black,{match:true,also:[5172]});
  page('Credit',8,[
    ['Title','PHOTOGRAPHS BY JAC. DE NIJS',slot(34,528,1212,178,62,{align:'center'})]
  ],[
    [5173,'Rows','The long empty benches in the Blokker auction hall before a performance.',[0,0,1280,520],[1096,843,1510]]
  ],red);
} else {
  const sun = '#E6FE4B';
  const ink = '#050505';
  const serifTitle = {color:sun};
  // A single native title crosses the first photograph. Its blank line creates the strip.
  page('A question of size',6,[
    ['Title','How big is\n\na dance floor?',slot(0,0,1280,682,144,serifTitle)]
  ],[
    [5173,'Lines','An oblique view down rows of unoccupied benches.',[0,263,1280,193],[1118,1063,1479]]
  ],ink);
  page('The hall',5,[],[
    [5173,'Rows from above','A few visitors sit or stand beside long, mostly vacant rows of benches before the concert.',whole,[0,671,2607]]
  ],ink);
  // The caption sits on the naturally dark section of the original above the crowd.
  page('The venue',7,[
    ['Title','The Beatles play the auction hall in Blokker',slot(36,20,930,84,32,{align:'left',color:paper,italic:false})],
    ['Date','June 1964',slot(949,20,295,84,32,{align:'right',type:'body',color:paper})]
  ],[
    [5171,'View from the stage','Two members of the Beatles and the audience at the Blokker auction hall.',whole,[0,109,2607]]
  ],ink,{date:true});
  page('Two fans',5,[
    ['Title','For two fans?',slot(0,0,1280,233,132,{color:ink})]
  ],[
    [5172,'Outstretched arms','One person raises an arm and another leans forward amid the crowd.',[0,255,1280,465],[298,390,2165]]
  ],sun);
  page('The floor',6,[
    ['Title','The benches will do',slot(0,460,1280,236,106,{color:ink})]
  ],[
    [5172,'Shoes on seats','One boot comes down on a bench and another rises. A bare foot reaches across a seat.',[0,0,1280,460],[558,1761,2026]]
  ],sun);
  page('The negative',8,[
    ['Title','For the photographer?',slot(683,146,585,97,38,{color:paper})],
    ['Measure','6 × 6 cm',slot(685,220,582,214,108,{type:'body',color:sun})],
    ['Medium','One frame of film',slot(685,424,582,86,37,{type:'body',color:paper,italic:false})]
  ],[
    [5172,'Square in motion','Two fans dance on benches. The marks along the edges of the negative remain visible.',[30,31,658*2610/2640,658],[0,0,2610]]
  ],ink,{format:true});
  // Two distinct picture objects from opposite ends of the same frame. The black gutter
  // deliberately separates the views until the next shot shows the entire span.
  page('Opposite ends',5,[],[
    [5181,'Left','The left end of a photograph. A head and bare feet.',[0,0,610,720],[326,1043,624]],
    [5181,'Right','The right end of the same photograph. Sunglasses and boots.',[670,0,610,720],[1779,1157,795]]
  ],ink);
  page('The other negative',8,[],[
    [5181,'Square at rest','The two fans lie head to toe on the benches. Their arms and legs extend across the screen.',whole,[0,961,2607]]
  ],ink);
  page('Two frames',10,[
    ['Title','The same two fans',slot(0,523,1280,94,58,serifTitle)],
    ['Credit','Photographs by Jac. de Nijs',slot(0,627,1280,62,29,{type:'body',color:paper,italic:false})]
  ],[
    [5172,'The dancers','Two people dance on the benches.',[134,24,488*2610/2640,488],[0,0,2610]],
    [5181,'The reclining figures','The same two people stretch across the benches.',[662,24,488*2607/2613,488],[0,0,2607]]
  ],ink,{match:true,format:true});
}
assert.equal(elapsed,60);
await fs.writeFile(path.join(dest,'score.json'),JSON.stringify(script,null,2));
await d.save(script.length);
