import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {box,photographicDeck} from './photographs.mjs';
import {quiet} from '../tools/engine.mjs';

const [output,edition='main']=process.argv.slice(2);
assert(['main','sheet'].includes(edition));
const deck=await photographicDeck('Barlow Condensed',output);
const {layout,style,text,notes,photo,save,chart}=deck;
const full=box(0,0,1280,720);
const blue='#032039',red='#C7330B',gold='#FFCB15',ivory='#FFF0C8';
const f=(pt,c,mode='b',align='left')=>style(pt,c,{alignment:align,wrap:'none',verticalAlignment:'middle',italic:mode.includes('i'),bold:mode.includes('b')});
const t=(s,k,v,r,pt,c=blue,mode='b',align='left')=>text(s,k,v,box(...r),f(pt,c,mode,align));
const urls=[
  "https://www.letour.fr/fr/actus/2023/etape-16/vingegaard-la-force-jaune/1314883",
  "https://www.eurosport.fr/cyclisme/tour-de-france/2023/tour-de-france-2023-16e-etape-jonas-vingegaard-s-elancera-a-17h-deux-minutes-apres-tadej-pogacar_sto9706620/story.shtml",
  "https://www.cyclingnews.com/races/tour-de-france-2023/stage-16/results/",
  "https://biketips.com/tour-de-france-2023-recap-stage-by-stage/"
];
const src=['Tour de France. Récit et parcours de la 16e étape, 18 juillet 2023. ','Eurosport. Ordre de départ à Passy, deux derniers coureurs. ','Cyclingnews. Temps du vainqueur et écart du deuxième. ','BikeTips. Retour sur la 16e étape. '].map((s,i)=>s+urls[i]);
const art='Illustrations originales générées par IA. Les coureurs sont stylisés. La scène et le matériel sont imaginés.';
const calc='Heures locales reconstituées en additionnant les horaires de départ et les durées publiées à la seconde. 16 h 58 + 34 min 14 s et 17 h + 32 min 36 s. Seule cette étape est comparée.';
const caption=(s,ids=[0,1,2,3],note=calc)=>notes(s,[],[...ids.map(i=>src[i]),note]);
const titles=['Tadej Pogačar','Jonas Vingegaard'];
const files=['climb','cream','yellow'];
const imgs=await Promise.all(files.slice(0,edition==='sheet'?1:3).map(async k=>({blob:await fs.readFile('examples/combloux/'+k+'.png'),contentType:'image/png',w:1672,h:941})));
let n=0;
function sheet(s,i,alt,frame=full,region=[0,0,1672]){
  return photo(s,imgs[i],files[i]+' '+(++n),alt,frame,region);
}
const page=layout('Passy et Combloux',{});
const mountain='Un cycliste en jaune s’élance sur un lacet de montagne entre un talus vermillon et des sapins. Illustration créée par IA.';
const pict=(i)=>'Vue du dessus. Un coureur '+(i?'en jaune':'en blanc')+' passe la ligne d’arrivée. Illustration créée par IA.';

// Oversized seconds printed in the empty slope. The same bend opens and closes the story.
function bookend(result){
  const s=page(ivory);
  sheet(s,0,mountain);
  t(s,'Secondes',result?'98':'22',[34,103,693,328],305,ivory,'bi');
  t(s,'Unité','SECONDES',[56,417,662,118],86,ivory,'bi');
  t(s,'Écart',result?'D’AVANCE':'PLUS TARD',[55,515,614,115],86,blue,'bi');
  if(result){
    t(s,'Vainqueur','JONAS VINGEGAARD',[430,236,434,71],30,blue);
    t(s,'Étape','VAINQUEUR DE L’ÉTAPE',[433,293,433,51],24,blue,'');
    t(s,'Lieu','COMBLOUX    /    18 JUILLET 2023',[433,339,489,49],19,blue,'');
  }else{
    t(s,'Course','TOUR DE FRANCE 2023',[409,238,430,68],28,blue);
    t(s,'Parcours','PASSY – COMBLOUX',[410,292,444,55],25,blue,'');
    t(s,'Étape','16e ÉTAPE    /    22,4 KM',[410,343,391,55],21,blue,'');
  }
  caption(s,result?[0,2]:[0,3],art);
}

function line(i){
  const s=page(blue);
  sheet(s,i+1,pict(i));
  const tone=i?gold:ivory;
  // The unit sits next to the varying width of the final second, just under the tyre.
  t(s,'Départ des secondes','17 h 32 min',[56,28,604,153],78,ivory);
  t(s,'Seconde',i?'36':'14',[40,141,517,301],264,tone);
  t(s,'Unité','s',[i?345:314,310,115,147],91,tone);
  t(s,'Coureur',titles[i],[58,472,743,122],65,tone,'bi');
  t(s,'Ordre',i?'Il arrive 22 secondes après Pogačar.':'Il franchit la ligne à Combloux.',[61,579,751,78],30,ivory,'');
  t(s,'Source','Heure d’arrivée reconstituée     /     Illustration créée par IA',[62,663,790,36],17,ivory,'');
  caption(s,[1,2,3],calc+' '+art);
}

const mute={visible:false,tickLabelPosition:'none',line:quiet,minorGridlines:null,majorGridlines:null};
const chartSources={};
const names=['Pogačar','Vingegaard'];
const clocks=[16*3600+58*60,17*3600];
const gaps=clocks.map(s=>s-clocks[0]);
const winner=32*60+36;
const elapsed=[winner+98,winner];
const pad=n=>String(n).padStart(2,'0');
const hour=t=>Math.floor(t/3600)+' h '+pad(Math.floor(t/60)%60);
const mins=elapsed.map(t=>Math.floor(t/60)+' min '+pad(t%60)+' s');
const starts=clocks.map(hour);
const arrivals=elapsed.map((t,i)=>hour(clocks[i]+t)+' min '+pad((clocks[i]+t)%60)+' s');
assert.deepEqual(arrivals,['17 h 32 min 14 s','17 h 32 min 36 s']);
assert.equal(elapsed[1]+gaps[1]-elapsed[0],22);
assert.equal(elapsed[0]-elapsed[1],98);
let ch=0;
// The first segment is the stagger at Passy. Keep both chart axes on 0–2100 s.
// Labels are separate editable text boxes aligned manually with each interval.
function timeline(reset){
  const bg=blue;
  const s=page(bg);
  const start=reset?[0,0]:gaps;
  const head=reset?'CHACUN SON CHRONO':'DEUX MINUTES D’ÉCART AU DÉPART';
  const legend=reset?'Seul le temps de parcours compte.':'Passy, 18 juillet 2023. Les deux derniers partants du contre-la-montre.';
  t(s,'Titre',head,[50,19,1170,112],reset?72:58,ivory,'bi');
  t(s,'Lecture',legend,[56,131,1147,61],27,ivory,'');
  chart(s,'bar',{
    position:box(16,200,1249,331),hasLegend:false,titlePlacement:'none',
    categories:names.toReversed(),
    series:[
      {name:'Décalage au départ (s)',values:start.toReversed(),valuesFormatCode:'0',fill:bg,line:quiet},
      {name:'Temps de course (s)',values:elapsed.toReversed(),valuesFormatCode:'0',fill:gold,line:quiet,
        points:[{idx:0,fill:gold,line:quiet},{idx:1,fill:ivory,line:quiet}]}
    ],
    barOptions:{direction:'bar',grouping:'stacked',overlap:100,varyColors:false,gapWidth:12},
    chartFill:bg,plotAreaFill:bg,chartLine:quiet,plotAreaLine:quiet,xAxis:mute,yAxis:{...mute,min:0,max:2100},
    dataLabels:{visible:false}
  });
  chartSources['ppt/slides/charts/chart'+(++ch)+'.xml']=calc+' '+src[2];
  for(const i of [0,1]){
     const y=218+i*153,offset=i&&!reset?69:0;
     t(s,'Nom '+i,names[i],[68+offset,y,338,130],49,blue,'bi');
     t(s,'Départ '+i,(reset?'Départ à 0 s':'Départ à '+starts[i]),[411+offset,y,301,130],29,blue,'','center');
     t(s,'Arrivée '+i,reset?mins[i]:arrivals[i],[743+i*(reset?-56:12),y,445,130],reset?58:46,blue,'b','right');
  }
  if(reset){
    t(s,'Calcul','120 s − 22 s = 98 s',[42,553,449,112],38,ivory,'b');
    t(s,'Victoire','Vingegaard s’impose avec 1 min 38 s d’avance',[457,545,781,124],32,gold,'bi','right');
  }else{
    t(s,'Arrivée','À Combloux, Pogačar franchit la ligne 22 s avant Vingegaard.',[42,541,1196,132],40,ivory,'bi');
  }
  caption(s);
}

function slip(){
  const s=page(ivory);
  const img='Un cycliste en jaune et son ombre sur la route de montagne. Illustration originale créée par IA.';
  sheet(s,0,img,box(787,0,493,720),[1054,373,385]);
  const dx=49;
  t(s,'Course','TOUR DE FRANCE 2023     /     ÉTAPE 16     /     PASSY – COMBLOUX',[dx,12,696,61],19,blue);
  t(s,'Titre','22 s plus tard',[dx-10,75,706,113],88,blue,'bi');
  t(s,'Écart','98 s de mieux',[dx-10,177,706,113],88,red,'bi');
  t(s,'Partants','Parti deux minutes après Pogačar, Jonas Vingegaard',[dx,311,701,47],25,blue,'');
  t(s,'Ligne','gagne le contre-la-montre avec 1 min 38 s d’avance.',[dx,351,705,47],25,blue,'');
  const rows=[
    ['18 juillet 2023',...names],
    ['Départ',...starts],
    ['Arrivée*',...arrivals],
    ['Sur 22,4 km',...mins]
  ];
  const tile=s.tables.add({rows:4,columns:3,values:rows,...box(dx,408,687,227),columnWidths:[194,239,254]});
  tile.styleOptions={headerRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false,totalRow:false};
  const band={style:'solid',width:2,fill:blue};
  for(const [r,row] of rows.entries()){
    tile.rows[r].height=r===3?59:56;
    for(const [j] of row.entries()){
      const cell=tile.getCell(r,j);
      cell.fill='none';
      cell.anchor='center';
      cell.margins={top:0,left:0,right:0,bottom:0};
      cell.text.style=f(j?(r===2?20:22):18.5,(r===3&&j===2)?red:blue,!r||r===3?'b':'',j?'right':'left');
      cell.borders={top:r===1?band:quiet,right:quiet,bottom:r===0?band:quiet,left:quiet};
    }
  }
  t(s,'Source','* Heure locale reconstituée. Illustration créée par IA.',[dx,652,695,43],17,blue,'');
  caption(s,[0,1,2,3],calc+' '+art);
}

if(edition==='main'){
  bookend(false);
  line(0);
  line(1);
  timeline(false);
  timeline(true);
  bookend(true);
  await save(6,{charts:[4,5],chartSources});
}else{
  slip();
  await save(1,{coverRole:'none',tables:[1]});
}
