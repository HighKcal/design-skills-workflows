'use strict';

const plates = [
  {id:'P7', title:'저녁 숲', subject:'누운 초승달과 소나무 세 그루', scene:'산 아래 길게 누운 초승달과 소나무 세 그루', ink:'남색 잉크와 은빛 달', drawer:'D2', crop:[18,438,384,322]},
  {id:'P9', title:'저녁 숲', subject:'둥근 달과 가지, 새 한 마리', scene:'둥근 달 앞을 가로지르는 가지와 날아가는 새 한 마리', ink:'남색 잉크와 은빛 달', drawer:'D5', crop:[18,346,384,314]},
  {id:'R2', title:'갯가', subject:'갈대 사이 붉은 노을과 물비늘', scene:'갈대 사이로 보이는 붉은 노을과 물비늘', ink:'적갈색 잉크와 주홍 해', drawer:'A3', crop:[18,493,384,318]}
];
const cords = [
  {id:'T4', title:'메밀', color:'밝은 베이지색', side:'왼쪽', dye:['#8d714d','#baa17b','#dfc59b','#f8e4bc','#ffeecf']},
  {id:'T8', title:'오디', color:'어두운 자주색', side:'오른쪽', dye:['#250f1e','#3d172d','#622743','#8b4360','#a8627e']}
];

const $ = selector => document.querySelector(selector);
const TAU = Math.PI*2;
let state = 11;
function dice() {
  state = (Math.imul(1664525,state)+1013904223)>>>0;
  return state/4294967296;
}
const between = (a,b) => a+(b-a)*dice();
const pick = items => items[Math.floor(dice()*items.length)];

function surface(width,height){
  const canvas = document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  return canvas;
}
function blob(c,x,y,rx,ry,color,angle=0){
  c.beginPath();
  c.ellipse(x,y,rx,ry,angle,0,TAU);
  c.fillStyle=color;
  c.fill();
}
function stroke(c,points,color,width) {
  c.beginPath();
  for (const [x,y] of points) c.lineTo(x,y);
  c.lineWidth=width;
  c.strokeStyle=color;
  c.stroke();
}
function fill(c,points,color) {
  c.beginPath();
  for (const [x,y] of points) c.lineTo(x,y);
  c.fillStyle=color;
  c.fill();
}
function shape(c,path,color) {
  c.fillStyle=color;
  c.fill(new Path2D(path));
}
function wash(c,stops,y1=0,y2=1320) {
  const gradient = c.createLinearGradient(0,y1,0,y2);
  for (const [pos,color] of stops) gradient.addColorStop(pos,color);
  return gradient;
}
function edge(x1,y1,x2,y2,roughness,spacing) {
  const count = Math.ceil(Math.hypot(x2-x1,y2-y1)/spacing);
  return Array.from({length:count},(_,i)=>[
    x1+(x2-x1)*i/count+between(-roughness,roughness),
    y1+(y2-y1)*i/count+between(-roughness,roughness)
  ]);
}
function raggedClip(c,x,y,width,height,roughness) {
  const border = [
    ...edge(x,y,x+width,y,roughness,2), ...edge(x+width,y,x+width,y+height,roughness,2),
    ...edge(x+width,y+height,x,y+height,roughness,2), ...edge(x,y+height,x,y,roughness,2)
  ];
  c.beginPath();
  for (const [px,py] of border) c.lineTo(px,py);
  c.clip();
}

// Fibres sit over uneven deposits of ink. Different scales keep broad washes
// visible at a distance and leave dry specks at the size of an individual print.
function texture(c,isDesk=false) {
  const {width:w,height:h} = c.canvas;
  const frame = c.getImageData(0,0,w,h);
  const pixels = frame.data;
  const tones = new Float32Array(w*h);
  for (const size of [5,16,57,172]) {
    const rows = 2+Math.floor(h/size), cols=2+Math.floor(w/size);
    const field = Float32Array.from({length:rows*cols},()=>between(-1,1));
    for (let y=0;y<h;y++) {
      const row=Math.floor(y/size)*cols, fy=(y%size)/size;
      for (let x=0;x<w;x++) {
        const off=row+Math.floor(x/size), fx=(x%size)/size;
        const left=field[off]*(1-fy)+field[off+cols]*fy;
        const right=field[off+1]*(1-fy)+field[off+1+cols]*fy;
        tones[w*y+x]+=left+fx*(right-left);
      }
    }
  }
  for (let i=0;i<tones.length;i++) {
    const n=i*4;
    const level=tones[i];
    const ink=!isDesk && pixels[n+1]<179;
    const spots=ink && dice()<0.021+level*0.016 ? between(20,130) : 0;
    const amount=(dice()+dice()-1);
    const delta=ink ? level*5+amount*25+spots : level*2.6+amount*14;
    pixels[n]+=delta;
    pixels[n+1]+=delta;
    pixels[n+2]+=delta*.92;
  }
  c.putImageData(frame,0,0);
  c.save();
  c.globalCompositeOperation='source-atop';
  for (let i=0;i<(isDesk?13000:6500);i++) {
    const x=dice()*w, y=dice()*h;
    const length=between(1,15), angle=dice()*TAU;
    const dx=length*Math.cos(angle),dy=length*Math.sin(angle);
    const shade=dice()>.54 ? '#fff8dd' : '#664b30';
    c.globalAlpha=between(.04,.23);
    stroke(c,[[x,y],[x+dx*.6+between(-1,1),y+dy*.6],[x+dx,y+dy]],shade,between(.35,1.3));
  }
  c.restore();
}

// A branch just outside the work area casts a soft shadow across the table.
function deskLight(canvas) {
  state=85;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  const light=c.createLinearGradient(0,0,920,1200);
  light.addColorStop(0,'#c4b9a3');
  light.addColorStop(.27,'#dfd3be');
  light.addColorStop(.55,'#eadfca');
  light.addColorStop(.84,'#dcd1bb');
  light.addColorStop(1,'#c6b9a0');
  c.fillStyle=light;
  c.fillRect(0,0,1080,1200);
  const veil=surface(1080,1200);
  const b=veil.getContext('2d');
  function twig(x,y,angle,length,width,count) {
    b.save();
    b.translate(x,y);
    b.rotate(angle);
    const dark='#302c23';
    shape(b,`M0 ${width}Q${length*.54} ${-width} ${length} ${width*.1} Q${length*.55} ${-width*1.65} 0 ${-width}Z`,dark);
    for(let i=0;i<count;i++) {
      b.save();
      const len=length*between(.23,.43);
      const breadth=len*between(.15,.26);
      b.translate(length*(.18+.79*i/count),-width*.43);
      b.rotate((i%2?1:-1)*between(.44,1.48));
      b.scale(len,breadth);
      shape(b,'M0 0Q.28 -1.2 .7 -.65L1 .05Q.75 .08 .5 .58Q.24 1 .04 .09Z',dark);
      b.restore();
    }
    b.restore();
  }
  twig(-150,-26,.83,597,18,10);
  twig(-106,154,1.2,412,13,10);
  twig(40,-78,.34,452,12,10);
  twig(266,-82,.17,358,10,7);
  twig(1270,1291,-2.02,701,24,11);
  twig(1225,1240,-2.61,561,15,9);
  twig(1173,1111,-1.94,516,16,10);
  c.save();
  c.globalAlpha=.19;
  c.filter='blur(18px)';
  c.drawImage(veil,0,0);
  c.globalAlpha=.1;
  c.filter='blur(47px)';
  c.drawImage(veil,-52,36);
  c.restore();
  texture(c,true);
}

const ivory='#fff2d4', night='#101e31';
function silver(c,y1,y2) {
  return wash(c,[[0,'#cdcec6'],[.48,'#fffced'],[.87,'#e8e7db'],[1,'#c2c8c7']],y1,y2);
}
function sky(c,sunset) {
  c.fillStyle=sunset ? wash(c,[[0,'#732d24'],[.21,'#aa4c2c'],[.43,'#e39b5d'],[.58,'#f6c78c'],[1,'#652d23']]) :
    wash(c,[[0,'#091d32'],[.16,'#142e49'],[.38,'#315779'],[.55,'#8295a0'],[.66,'#c2c6bd'],[1,'#273e59']]);
  c.fillRect(0,0,420,1320);
  for(let i=0;i<(sunset?95:255);i++) {
    const x=dice()*420,y=between(95,sunset?405:575);
    const size=between(.55,1.9);
    blob(c,x,y,size,size*.95,pick(['#f4efdcaa','#f6f4e570','#f5f1db']));
    if(!sunset && i%29===0) {
      const r=size*4;
      fill(c,[[x-r,y],[x-1,y-1],[x,y-r*1.6],[x+1,y-1],[x+r,y],[x+1,y+1],[x,y+r*1.6],[x-1,y+1]],ivory);
    }
  }
  for (let i=0; i<28; i++) {
    const x=pick([between(-70,80),between(330,470)]), y=between(200,sunset?690:680);
    let offset=x;
    for(let j=0;j<between(3,9);j++) {
      offset+=between(-19,19);
      blob(c,offset,y+j*3,between(24,133),between(.6,2.4),sunset?'#f7cc965e':'#f1edde32',-.025);
    }
  }
}
function ridge(c,corners,color,highlights,depth) {
  const line=[];
  for(let i=1;i<corners.length;i++) {
    line.push(...edge(...corners[i-1],...corners[i],2.7,4));
  }
  fill(c,[...line,[440,1320],[-12,1320]],color);
  if (!highlights) return;
  for (let i=1;i<corners.length;i++) {
    const [x1,y1]=corners[i-1], [x2,y2]=corners[i];
    const descending = y2>y1;
    for (let j=0;j<Math.abs(x2-x1)*.43;j++) {
      const t=dice(), x=x1+(x2-x1)*t,y=y1+(y2-y1)*t;
      const len=between(5,depth)*(descending?.3:1);
      const dx=-len*between(.28,.83);
      c.globalAlpha=(descending?.25:.65)*between(.3,1);
      fill(c,[[x,y-1],[x+between(1,6),y],[x+dx*.6+between(0,6),y+len*.43],[x+dx,y+len],
        [x+dx*.7,y+len*.63],[x+dx*.36-3,y+len*.32]],highlights);
      c.globalAlpha=1;
    }
  }
  stroke(c,line,highlights,1.45);
}
function water(c,y,sunset,glow) {
  const base=sunset?
    [[0,'#e99f62'],[.19,'#bc673f'],[.68,'#703528'],[1,'#4b251f']]:
    [[0,'#8ea4a8'],[.28,'#57728a'],[.68,'#293d55'],[1,'#162639']];
  c.fillStyle=wash(c,base,y,1320);
  c.fillRect(0,y,420,1320-y);
  for(let i=0;i<1370;i++) {
    const x=between(-40,460), py=between(y,1320);
    const d=(py-y)/(1320-y);
    const width=between(4,61)*(1.3-d*.5);
    const h=between(.3,1.5)*(1+d);
    const dark=sunset?'#58221688':'#0c233c96';
    const pale=sunset?'#f7be83a6':'#b9cacc85';
    fill(c,[[x-width,py],[x,py-h],[x+width,py],[x-width*.25,py+h*.7]],dice()>.5?dark:pale);
  }
  for(let i=0;i<620;i++) {
    const py=between(y,1238);
    const d=(py-y)/(1238-y);
    const x=glow+(dice()+dice()-1)*(103-d*68)+Math.sin(py/22)*9;
    const h=between(.35,2)*(1+.55*d), width=between(2,32)*(1.4-d);
    c.globalAlpha=between(.4,1);
    blob(c,x,py,width,h,sunset?pick(['#ffd78b','#ffe8ae','#e34f24']):pick(['#e6e6d9','#f6f2d6','#c5d0c8']),between(-.07,.07));
  }
  c.globalAlpha=1;
}
function pine(c,x,bottom,height,spread,sway) {
  c.save(); c.translate(x,bottom);
  const crownX=t=>sway*t+Math.sin(t*10)*6;
  const bark='#101d2a';
  const trunk=Array.from({length:101},(_,i)=>[crownX(i/100)+between(-1,1),-i*height/100]);
  for(let i=1;i<trunk.length;i++) {
    const width=(1-i/100)*height*.042+2;
    stroke(c,[trunk[i-1],trunk[i]],bark,width);
    if(i%5!==0)stroke(c,[trunk[i-1],trunk[i]].map(([a,b])=>[a+width*.31,b]),'#a7a69e99',width*.13);
  }
  function cluster(ax,ay,s) {
    const dense=pick(['#101d29','#0b2031','#10283b']);
    for(let j=0;j<6;j++) {
      const localX=ax+between(-.8,.8)*s,localY=ay+between(-.25,.25)*s;
      const radius=between(.37,.78)*s;
      blob(c,localX,localY,radius,radius*.42,dense,between(-.37,.37));
      for(let k=0;k<25;k++) {
        const angle=between(-3.35,.17);
        const dx=Math.cos(angle)*between(.7,1.55)*radius;
        const dy=Math.sin(angle)*between(.28,1.02)*radius;
        const glint=dy<-.45*radius&&dice()>.77;
        stroke(c,[[localX,localY],[localX+dx,localY+dy]],dense,between(1.5,3.4));
        if(glint)stroke(c,[[localX+dx*.65,localY+dy*.75],[localX+dx,localY+dy]],'#9daeac88',.9);
      }
    }
  }
  for(let j=0;j<21;j++) {
    const t=.26+j*.035+between(-.023,.023);
    const [ax,ay]=trunk[Math.floor(t*100)];
    const side=j%2?-1:1;
    const reach=(1.35-t)*spread*between(.55,1.23);
    const rise=height*between(.02,.105);
    const ex=ax+side*reach,ey=ay-rise;
    const mx=ax+side*reach*.45,my=ay-rise*.36+between(-7,8);
    stroke(c,[[ax,ay],[mx,my],[ex,ey]],bark,Math.max(2,(1.16-t)*height*.018));
    for(let k=0;k<3;k++) {
      const bx=ex+between(-.37,.28)*reach;
      const by=ey+between(-.28,.12)*reach;
      stroke(c,[[mx,my],[bx,by]],bark,2.8);
      if(t>.31||dice()>.38) cluster(bx,by,spread*between(.12,.29));
    }
  }
  cluster(c,trunk[100][0],-height,spread*.16);
  c.restore();
}
function forest(c) {
  sky(c,false);
  ridge(c,[[-20,373],[39,323],[66,335],[105,289],[155,326],[183,318],[258,236],[293,286],[329,314],[355,307],[450,389]],
    wash(c,[[0,'#566d82'],[1,'#a6b3b4']],236,465),'#d4d8cf',95);
  ridge(c,[[-20,370],[36,391],[116,337],[148,371],[203,409],[228,395],[264,418],[323,389],[385,340],[450,323]],
    wash(c,[[0,'#294461'],[1,'#5f7b90']],330,510),'#9bb1bd',46);
  ridge(c,[[-20,386],[57,423],[88,420],[165,461],[237,475],[262,467],[295,473],[355,439],[450,403]],
    wash(c,[[0,'#122b46'],[.67,'#1d405f'],[1,'#506984']],420,694),'#8096a7',28);
  for(let j=0;j<71;j++) {
    const y=between(488,682);
    blob(c,dice()*420,y,between(5,55),between(.5,1.35),'#adc4cb4d');
  }
  c.save();c.translate(217,551);c.rotate(-.095);
  shape(c,'M-124 -27 C-94 93 85 120 124 -27 C68 43 -63 46 -124 -27Z',silver(c,-17,78));
  c.restore();
  water(c,673,false,221);
  ridge(c,[[-10,645],[36,650],[89,673],[185,693],[87,710],[-10,730]],'#1d3850',null);
  ridge(c,[[185,694],[276,676],[340,653],[431,640]],'#213b50',null);
  water(c,699,false,221);
  pine(c,354,1160,387,84,-18);
  pine(c,66,1123,466,77,-2);
  pine(c,149,1195,361,54,19);
  ridge(c,[[-12,982],[38,1009],[59,1042],[97,1055],[111,1081],[148,1089],[177,1136],[222,1151],[267,1160],[339,1084],[436,1030]],
    '#102236','#526578',116);
  ridge(c,[[-12,1111],[36,1137],[133,1166],[208,1207],[244,1195],[346,1148],[395,1125],[436,1110]],'#0c1d30','#364e65',60);
}
function moonBranch(c) {
  sky(c,false);
  blob(c,207,502,149,149,silver(c,352,652));
  c.save();
  c.beginPath(); c.arc(207,502,149,0,TAU);c.clip();
  for(let i=0;i<300;i++) {
    const x=between(45,370),y=between(352,650);
    blob(c,x,y,between(3,40),between(.7,12),'#97a7ac14',dice()*TAU);
  }
  c.restore();
  ridge(c,[[-12,787],[55,727],[82,746],[123,706],[179,776],[263,798],[300,762],[359,725],[432,756]],'#617c91','#bcc3c3',59);
  ridge(c,[[-12,749],[91,795],[119,794],[245,861],[299,841],[334,816],[424,794]],'#304e66','#aab9bd',42);
  water(c,857,false,220);
  ridge(c,[[-15,937],[33,986],[83,1012],[142,1063],[164,1109],[215,1145],[258,1143],[342,1095],[434,1043]],'#1d354b','#748793',63);
  ridge(c,[[-12,1165],[145,1207],[187,1189],[245,1162],[324,1083],[424,1017]],'#122639','#526977',80);
  const dark='#101e2e';
  // One swallow dropping a wing just above the branch.
  shape(c,'M132 418 Q169 409 201 443 Q206 449 214 445 Q224 406 268 388 Q249 404 245 421 L236 445 Q247 438 254 444 L266 444 L254 450 Q245 461 224 471 L213 476 L205 513 L199 489 L171 499 L197 467 Q181 460 169 442 Q150 425 132 418Z',dark);
  shape(c,'M427 1094Q359 990 375 858Q381 724 344 681L311 635L280 609L217 581L173 553L121 540L82 501L4 480L-7 472L88 493L125 525L175 538L245 577L310 596Q405 641 437 665Z',dark);
  for (let i=0;i<29;i++) {
    const off=between(-9,38);
    stroke(c,[[390+off,950],[392+off,793],[380+off,716],[338+off,647],[284+off,601]],'#a2b0ae42',between(1,2.5));
  }
  function branch(x,y,angle,length,width,n) {
    c.save(); c.translate(x,y);c.rotate(angle);
    const bend=between(-.17,.17)*length;
    shape(c,`M0 ${width/2} Q${length*.43} ${bend+width*.15} ${length} 0 Q${length*.43} ${bend-width*.65} 0 ${-width/2}Z`,dark);
    for(let k=0;k<4;k++){
      const t=(k+.72)/4, bx=t*length, by=bend*2*t*(1-t);
      const tilt=(k%2?1:-1)*between(.42,1.08);
      if(n>0 && k<3) branch(bx,by,tilt,length*between(.36,.64),width*.55,n-1);
      else if(n===0) {
        c.save(); c.translate(bx,by); c.rotate(tilt); c.scale(between(17,42),between(5,12));
        shape(c,'M0 0 Q.29 -1.54 1 0 Q.46 1.28 0 0Z',dark);
        stroke(c,[[0,0],[.8,-.04]],'#88979970',.105);
        c.restore();
      }
    }
    c.restore();
  }
  branch(377,698,-2.25,112,17,1);
  branch(312,607,-.91,140,13,2);
  branch(225,577,2.82,111,9,1);
  branch(145,532,-2.58,72,10,1);
  branch(89,501,2.24,100,6,1);
  branch(390,803,2.82,126,13,2);
}
function reeds(c) {
  sky(c,true);
  blob(c,208,643,130,130,wash(c,[[0,'#f34920'],[1,'#bf2f15']],513,773));
  for(let i=0;i<42;i++) {
    const y=between(679,750);
    blob(c,dice()*420,y,between(8,110),between(.35,1.9),'#ffe5a750');
  }
  ridge(c,[[-15,675],[35,691],[84,711],[131,719],[168,734],[232,749],[299,739],[368,703],[445,701]],'#9e4932','#c47a4b',28);
  water(c,743,true,213);
  for(let j=0;j<14;j++) {
    const right=j%2===0;
    const x=right?between(330,446):between(-22,100);
    const y=between(393,870);
    const baseX=right?between(291,436):between(-16,117);
    const tilt=right?-1:1;
    const dx=between(-84,145)*tilt;
    const color=pick(['#602822','#53251f','#702c20','#8b3c25']);
    const stalk=new Path2D(`M${baseX} 1315 Q${x-dx} ${y+310} ${x} ${y}`);
    c.strokeStyle=color; c.lineWidth=between(3.2,6); c.stroke(stalk);
    c.save();c.translate(x,y);c.rotate(Math.atan(dx/310));
    const length=between(96,178);
    const arc=between(-.35,.45);
    for(let k=0;k<140;k++) {
      const t=dice(),py=-length*t,px=arc*t*t*length;
      const side=pick([-1,1]);
      const tipX=px+side*between(3,23)*(1-t*.6);
      const tipY=py-between(9,43)*(1-t*.45);
      fill(c,[[px,py],[tipX,tipY],[px+side*1.8,py-1]],k%8===0?'#eed09a':color);
    }
    const nextSeed=state;
    for(let k=0;k<240;k++) {
      const t=dice(), x=arc*t*t*length, y=-length*t;
      const plume=Math.sin(Math.PI*t)*11+5;
      const direction=pick([-1,1]);
      const endX=x+direction*between(.35,1.65)*plume;
      const endY=y-between(13,42)*(1.15-t*.6);
      const light=pick([color,color,'#632219','#ebad6e','#f8bb78']);
      stroke(c,[[x,y],[endX,y*.26+endY*.74],[endX+direction*1.4,endY]],light,between(.45,1.8));
    }
    state=nextSeed;
    c.restore();
    for(let i=0;i<4;i++) {
      const len=between(129,523);
      const offset=between(-133,149);
      shape(c,`M${baseX} 1300 q${offset*.1} ${-len*.74} ${offset} ${-len} q${-offset*.7} ${len*.38} ${-offset+15} ${len}Z`,color);
    }
  }
}
function makePlate(plate) {
  const sheet=surface(420,1320);
  const c=sheet.getContext('2d',{willReadFrequently:true});
  state=plate.id.charCodeAt(0)+Number(plate.id[1])*4;
  c.save();
  raggedClip(c,2,2,416,1316,1.65);
  c.fillStyle='#f8efd9';
  c.fillRect(0,0,420,1320);
  c.save();
  raggedClip(c,17,115,386,1158,3.5);
  const artwork={P7:forest,P9:moonBranch,R2:reeds};
  artwork[plate.id](c);
  c.restore();
  for(let i=0;i<1000;i++) {
    const color=plate.id==='R2'?'#ae5d32aa':'#1a3551a8';
    if(i%2===0)blob(c,pick([16,403])+between(-4,4),between(116,1275),between(.5,1.6),between(.3,3),color);
    else blob(c,between(16,403),pick([115,1275])+between(-4,4),between(.4,3),between(.3,1.3),color);
  }
  c.save();c.translate(348,1210);c.rotate(-.05);
  c.fillStyle='#bc4525';c.fillRect(0,0,40,46);
  stroke(c,[[5,21],[13,7],[19,19],[25,9],[34,22],[5,22]],ivory,2.8);
  stroke(c,[[6,28],[34,28],[33,39],[7,39],[6,28]],ivory,2.6);
  c.restore();
  blob(c,210,63,17,17,'#cabda3');
  blob(c,210,65,16,16,'#58422b');
  c.globalCompositeOperation='destination-out';
  blob(c,210,62,14,14,'black');
  c.restore();
  texture(c);
  return sheet;
}

// Sample a continuous cord through the knot, then wrap light and dark fibres
// around its curved centreline. Adjacent strokes use the same tangent.
function rope(c,paths,radius,dye) {
  const points=[];
  let p=paths[0];
  for (let i=1;i<paths.length;i++) {
    const [a,b,q]=paths[i];
    const count=Math.ceil((Math.hypot(a[0]-p[0],a[1]-p[1])+Math.hypot(q[0]-b[0],q[1]-b[1])+Math.hypot(b[0]-a[0],b[1]-a[1]))/1.6);
    for(let k=0;k<count;k++) {
      const t=k/count, s=1-t;
      points.push([0,1].map(u=>s*s*s*p[u]+3*s*s*t*a[u]+3*s*t*t*b[u]+t*t*t*q[u]));
    }
    p=q;
  }
  points.push(p);
  const normals=points.map((point,i)=>{
    const next=points[Math.min(i+1,points.length-1)],prev=points[Math.max(0,i-1)];
    const dx=next[0]-prev[0],dy=next[1]-prev[1];
    const len=Math.hypot(dx,dy)||1;
    return [-dy/len,dx/len];
  });
  const at=(i,offset)=>[points[i][0]+normals[i][0]*offset,points[i][1]+normals[i][1]*offset];
  c.save();
  c.lineJoin='round';
  c.lineCap='round';
  stroke(c,points,dye[0],radius*2);
  for(let j=1;j<4;j++) {
    const width=(1-j*.21)*radius*2;
    stroke(c,points.map((_,i)=>at(i,-radius*j*.087)),dye[j],width);
  }
  for(let j=0;j<points.length-8;j+=5) {
    stroke(c,[at(j,radius*.74),at(j+2,0),at(j+6,-radius*.96)],dye[1],1.8);
    stroke(c,[at(j+2,radius*.58),at(j+4,-1),at(j+7,-radius*.74)],dye[4],1.65);
    stroke(c,[at(j+3,-1),at(j+4,-radius*.48)],dye[3],1);
  }
  for(let j=0;j<points.length-30;j+=33) {
    const drift=pick([-1,1])*radius;
    stroke(c,[at(j,drift*.76),at(j+9,drift*1.36),at(j+18,drift*1.43),at(j+28,drift*.53)],dye[2],.75);
  }
  c.restore();
}
function drawCord(c,cord) {
  state=1392;
  const dye=cord.dye;
  const tail1=[[-6,-26],[[2,-144],[145,-192],[265,-153]],[[374,-117],[413,17],[548,33]]];
  const tail2=[[8,-24],[[28,-123],[144,-174],[258,-138]],[[417,-88],[463,50],[622,12]]];
  function fringe(x,y,angle) {
    c.save();c.translate(x,y);c.rotate(angle);
    for(let i=0;i<52;i++) {
      const offset=between(-7,7);
      stroke(c,[[0,offset*.75],[10,offset],[between(15,32),offset*1.52+between(-3,3)]],pick(dye),between(.8,1.95));
    }
    c.restore();
  }
  rope(c,tail2,8.2,dye);
  fringe(622,12,-.18);
  rope(c,tail1,8.6,dye);
  fringe(548,33,.21);
  rope(c,[[0,61],[[-12,64],[-18,8],[-9,-21]]],8,dye);
  rope(c,[[2,61],[[18,60],[16,6],[7,-21]]],8.5,dye);
  for(let i=0;i<3;i++) {
    const h=-2-i*12;
    rope(c,[[-16,h],[[-19,h-6],[20,h-10],[18,h]]],7.5,dye);
  }
  rope(c,[[17,-3],[[20,-13],[14,-37],[-8,-30]]],6.5,dye);
}
function makeCord(cord) {
  const canvas=surface(1440,1600);
  const c=canvas.getContext('2d');
  c.scale(2,2); c.translate(316,140); c.rotate(-.15); c.scale(560/1320,560/1320);
  drawCord(c,cord);
  return canvas;
}
function skein(canvas,cord) {
  state=621;
  const c=canvas.getContext('2d');
  const {dye}=cord;
  c.translate(78,68);c.rotate(-.54);
  c.lineCap='round';
  c.save();
  c.filter='blur(4px)';
  blob(c,1,6,65,35,'#4b342028');
  c.restore();
  function thread(sy,color,depth) {
    const end=between(53,65),waist=sy*.65;
    c.beginPath();c.moveTo(-end,sy+between(-3,4));
    c.bezierCurveTo(-end*.68,sy*1.4+between(-4,3),-13,waist,0,waist);
    c.bezierCurveTo(14,waist,end*.71,sy*1.4+between(-5,4),end,sy+between(-5,3));
    c.strokeStyle=color;c.lineWidth=depth;c.stroke();
  }
  for(let i=28;i>=-28;i--) thread(i,dye[1],7);
  for(let i=0;i<260;i++) {
    const pos=between(-30,28);
    const shade=2.6-Math.abs((pos+9)/16)+between(-1,2.1);
    thread(pos,dye[Math.max(0,Math.min(Math.round(shade),4))],between(.8,3.1));
  }
  for(let i=-11;i<13;i++) {
    stroke(c,[[i+2,-21],[i,0],[i-5,22]],dye[i%2?1:0],2.2);
    stroke(c,[[i+4,-20],[i+2,-7],[i,14]],dye[pick([2,3,2,3,4])],1.55);
  }
}
function shadow(c,blur,x,y,color) {
  c.shadowBlur=blur;c.shadowOffsetX=x;c.shadowOffsetY=y;c.shadowColor=color;
}
function render(piece,plate,cord) {
  const c=piece.getContext('2d');
  c.clearRect(0,0,piece.width,piece.height);
  c.save();
  c.scale(2,2);c.translate(316,140);c.rotate(-.15);
  const h=560,w=h*42/132;
  const print=()=>c.drawImage(plate.art,-w/2,0,w,h);
  shadow(c,32,13,22,'#39270d42');
  print();
  shadow(c,9,5,7,'#3b280b44');
  print();
  shadow(c,1.5,1.6,2.2,'#6e542f77');
  print();
  c.restore();
  c.save();
  shadow(c,10,4,9,'#432a1180');
  c.drawImage(cord.art,0,0);
  shadow(c,3,2,1,'#48311559');
  c.drawImage(cord.art,0,0);
  c.restore();
}

function choice(kind,item,index) {
  const label=document.createElement('label');
  label.className='option';
  const isPlate=kind==='plate';
  label.innerHTML=`<input type="radio" name="${kind}" value="${item.id}" ${index===0?'checked':''}>
    <span class="tile">
      <canvas aria-hidden="true"></canvas>
      <span><span class="option-name">${item.title}<b>${item.id}</b></span>
        <span class="description">${isPlate?item.subject:item.color}</span>
      </span>
    </span>`;
  const preview=label.querySelector('canvas');
  if (isPlate) {
    preview.width=item.crop[2];
    preview.height=item.crop[3];
    preview.getContext('2d').drawImage(item.art,...item.crop,0,0,preview.width,preview.height);
  } else {
    preview.width=156;
    preview.height=136;
    skein(preview,item);
  }
  return label;
}

const form=$('form');
const piece=$('#piece');
const detail=$('dialog');
const toast=$('#message');
let timer;
function selection() {
  const {plate,cord}=form.elements;
  return [
    plates.find(item=>item.id===plate.value),
    cords.find(item=>item.id===cord.value)
  ];
}
function update() {
  const [plate,cord]=selection();
  toast.textContent='';
  render(piece,plate,cord);
  piece.setAttribute('aria-label',`${plate.scene}, ${plate.ink}. ${cord.color} ${cord.title} 실을 단 한지 책갈피`);
  const caption=`<b>${plate.id}</b> ${plate.title} <i>×</i> <b>${cord.id}</b> ${cord.title}`;
  $('#caption').innerHTML=caption;
  $('#detailTitle').innerHTML=caption;
  $('#location').textContent=`판 서랍 ${plate.drawer}　·　실 보관함 ${cord.side}`;
}
function download() {
  const [plate,cord]=selection();
  const record=[
    '산잠 판화 공방 | 가을 야시장',
    `한지 책갈피 조합 기록   ${plate.id} × ${cord.id}`,
    '수량 1장  /  완성 크기 42 × 132 mm  /  한 장 3,500원',
    '',
    `1. 판화  ${plate.id}  ‘${plate.title}’`,
    `   판 위치   서랍 ${plate.drawer}`,
    `   그림      ${plate.scene}`,
    `   색상      ${plate.ink}`,
    '',
    `2. 실  ${cord.id}  ‘${cord.title}’`,
    `   실 위치   실 보관함 ${cord.side}`,
    `   색상      ${cord.color}`,
    '',
    `한지에 ${plate.id} 판을 찍고 ${cord.id} 실 한 가닥을 매달아 주세요.`,
    '포장과 결제는 야시장 현장에서만 진행합니다.',
    ''
  ].join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF',record],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');
  a.download=`산잠_책갈피_${plate.id}_${cord.id}.txt`;
  a.href=url;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  clearTimeout(timer);
  toast.textContent=`${plate.id} × ${cord.id} 조합 기록을 내려받습니다.`;
  timer=setTimeout(()=>{toast.textContent=''},1650);
}
deskLight($('#desk'));
plates.forEach((item,i)=>{
  item.art=makePlate(item);
  $('#prints').append(choice('plate',item,i));
});
cords.forEach((item,i)=>{
  item.art=makeCord(item);
  $('#threads').append(choice('cord',item,i));
});
update();
form.addEventListener('change',update);
// Some engines drop :focus-visible as the arrow keys move within a radio group.
document.addEventListener('keydown',event=>{
  if(event.key==='Tab'||event.key.startsWith('Arrow')) form.classList.add('keyboard');
},true);
document.addEventListener('pointerdown',()=>form.classList.remove('keyboard'),true);
form.addEventListener('focusin',event=>{
  const target=event.target;
  requestAnimationFrame(()=>{
    if(document.activeElement!==target || !form.classList.contains('keyboard')) return;
    const box=(target.closest('label')||target).getBoundingClientRect();
    const stage=$('#stage');
    const top=getComputedStyle(stage).position==='sticky'?stage.getBoundingClientRect().bottom+16:10;
    if(box.top<top) window.scrollBy(0,box.top-top);
    else if(box.bottom>innerHeight-12) window.scrollBy(0,box.bottom-innerHeight+12);
  });
});
window.addEventListener('pageshow',event=>{if (event.persisted) update()});
$('#save').addEventListener('click',download);
$('#zoom').addEventListener('click',()=>{
  const canvas=$('.lightbox canvas');
  const c=canvas.getContext('2d');
  c.clearRect(0,0,canvas.width,canvas.height);
  c.drawImage($('#desk'),95,0,795,1200,0,0,canvas.width,canvas.height);
  c.drawImage(piece,290,0,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
  canvas.setAttribute('aria-label',piece.getAttribute('aria-label'));
  detail.showModal();
});
$('#close').addEventListener('click',()=>detail.close());
detail.addEventListener('click',event=>{
  if(event.target===detail)detail.close();
});
