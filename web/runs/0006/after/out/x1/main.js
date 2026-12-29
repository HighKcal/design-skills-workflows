'use strict';

const byId = id => document.getElementById(id);
const art = (viewBox, content, attrs = '') => `<svg aria-hidden="true" viewBox="${viewBox}" ${attrs}>${content}</svg>`;

// A different cutout for each object of the kitchen shadow play.
const puppets = {
  whale: `
    <g transform="rotate(-6 202 156)">
      <path d="M277 163Q303 166 305 128C293 127 271 116 275 89Q298 89 309 112Q320 88 347 91C347 114 330 125 318 128Q319 190 268 198Z"/>
      <path d="M91 160Q86 199 134 214Q214 243 289 184L281 165Z"/>
      <path d="M89 169C97 128 132 109 182 108C231 106 268 126 279 167L285 175H85Z"/>
      <path d="M85 172Q186 175 281 171" stroke="currentColor" stroke-width="11" fill="none"/>
      <path d="M174 115L171 106C159 102 162 94 171 94H195C206 94 206 103 195 105L193 115Z"/>
      <path d="M84 176Q201 182 286 176M107 182Q121 202 150 187" class="light-line"/>
      <path d="M186 178Q201 217 235 208L225 185" stroke="currentColor" stroke-width="10"/>
      <path d="M183 178Q196 218 236 207L225 182" class="light-line"/>
      <ellipse cx="126" cy="151" rx="11.5" ry="12" class="light"/>
      <circle cx="129" cy="149.5" r="7.2"/><circle cx="126" cy="147" r="2.7" class="light"/>
      <path d="M153 122Q169 117 191 117M202 118l7 1" stroke-width="2.2" class="light-line"/>
      <g fill="none" stroke="currentColor" stroke-width="4">
        <path d="M180 94Q168 49 126 69M185 94Q172 46 154 53M188 94Q188 49 212 52M191 95Q203 56 237 74M176 94Q159 73 146 83"/>
      </g>
      <path d="M122 70Q117 85 111 81Q105 75 122 70M146 54Q137 64 133 60Q130 54 146 54M215 53Q228 52 225 58Q222 64 215 53M241 75Q258 79 252 85Q246 91 241 75M182 63Q173 48 181 48Q188 48 182 63"/>
    </g>`,
  octopus: `
    <g transform="rotate(5 194 154)">
      <g stroke="currentColor" stroke-width="17" fill="none">
        <path d="M158 149C119 161 109 128 89 119Q70 112 70 134"/>
        <path d="M151 159C115 155 112 189 77 175Q57 167 58 155"/>
        <path d="M162 169Q131 181 121 201T86 204"/>
        <path d="M180 173C187 204 161 233 147 213"/>
        <path d="M205 174C222 190 206 221 233 214"/>
        <path d="M220 170C254 174 232 214 273 207"/>
        <path d="M235 162Q248 179 280 169"/>
        <path d="M234 148C253 152 273 109 292 121Q304 128 298 142"/>
      </g>
      <g stroke="currentColor" stroke-width="19" fill="none">
        <path d="M170 112L161 76M209 113L222 68"/>
      </g>
      <path d="M139 156Q135 93 184 92Q236 87 246 148Q254 191 193 189Q136 188 139 156Z"/>
      <path d="M143 152Q190 162 243 148M146 160Q190 170 242 156" class="light-line" stroke-width="2"/>
      <path d="M146 156Q196 168 242 151" stroke-width="6" fill="none" stroke="currentColor"/>
      ${[[160,77],[221,69]].map(([x,y]) => `<g transform="translate(${x} ${y})"><circle r="18"/><circle r="12" class="light"/><circle cx="4" cy="2" r="7"/><circle cx="1" cy="-1" r="2.4" class="light"/></g>`).join('')}
      <path d="M181 121Q198 128 211 118Q203 148 189 135Q182 128 181 121" class="light"/>
      <g class="light" transform="translate(307 166) rotate(-20)">
        <circle r="26" stroke="currentColor" stroke-width="4.6"/>
        <circle r="19.5" stroke="currentColor" stroke-width="1.6"/>
        <path d="M-6 -6H6V6H-6Z" fill="none" stroke="currentColor" stroke-width="7" stroke-dasharray=".1 11.9"/>
      </g>
      <g class="light">
        <circle cx="122" cy="145" r="2.5"/><circle cx="112" cy="139" r="2.4"/><circle cx="104" cy="131" r="2"/>
        <circle cx="249" cy="192" r="2.5"/><circle cx="256" cy="199" r="2.4"/><circle cx="263" cy="204" r="2"/>
      </g>
    </g>`,
  crab: `
    <g stroke="currentColor" fill="none" stroke-width="8">
      <path d="M134 160Q98 170 95 132L85 112M233 152Q257 165 267 138L268 125" stroke-width="13"/>
      <path d="M124 165 84 161 56 179M125 174 83 187 73 207M136 187 111 207 112 228M151 193 139 214 150 226"/>
      <path d="M237 161 278 152 304 165M237 176 279 175 306 198M223 188 257 196 271 217M210 194 232 212 226 229"/>
      <path d="M161 142 150 112M198 137 206 106" stroke-width="11"/>
    </g>
    <path d="M110 159Q121 132 177 129Q231 125 248 150L238 159 248 163Q231 203 181 203Q131 205 114 177L121 167Z"/>
    <path class="light-line" d="M164 162Q185 187 204 157M139 145l4-2m5-2 8-2m-7 49q21 9 49 4"/>
    ${[[150,109],[206,103]].map(([x,y]) => `<g transform="translate(${x} ${y})"><circle r="16"/><circle r="10.5" class="light"/><circle cx="3" cy="-2" r="6.5"/><circle cx="1" cy="-4" r="2" class="light"/></g>`).join('')}
    <g transform="translate(81 103) rotate(-30)">
      <path d="M-22-34-12-38 0-7 12-38 22-34 9 2 12 33 3 36 0 16-4 36-14 33-10 3Z"/>
      <circle r="5" class="light"/><circle r="2.4"/>
    </g>
    <g transform="translate(271 116) rotate(39)">
      <circle cy="-48" r="30" fill="#fffbed" stroke="currentColor" stroke-width="3.2"/>
      <path d="M-17-53q1-8 11-12M9-33l6-4" fill="none" stroke="currentColor" stroke-width="3" opacity=".3"/>
      <path d="M-35-32-26-36-4-7 16-38 26-34 8 1 11 31 1 33 0 14-5 32-16 29-12 0Z"/>
      <circle cx="-3" cy="-1" r="5.2" class="light"/><circle cx="-3" cy="-1" r="2.6"/>
    </g>
    <path d="M77 219 47 224m39-12-12 1M234 69l7 7M252 61l-4-10M327 113l10 5" stroke="currentColor" stroke-width="3" fill="none"/>`
};

// Individual hems, creases and illuminated centres make the sheets read as fabric.
const fish = `<path d="M0 0Q10-10 22-2L29-7 27 0 30 6 21 2Q10 10 0 0"/><circle cx="6" cy="-1" r="1.4" class="light"/>`;
const weed = `<g fill="currentColor">
  <path d="M0 0Q-5-18-23-23Q-22-8 0 0M2 0Q-8-36 3-60Q13-28 2 0M3-6Q4-32 24-39Q26-19 3-6M2-1Q12-17 26-13Q19-3 2-1M-2-14Q-22-23-16-45Q-1-39-2-14"/>
</g>`;
function peg(x, y, turn) {
  return `<g transform="translate(${x} ${y}) rotate(${turn})">
    <path d="M-6-17 3-18 7 14 4 24-6 25-9 8Z" fill="#53291d" opacity=".3" transform="translate(3 3)"/>
    <path d="M-6-18 4-19 7 11 5 23-5 23-8 8Z" fill="#bb603b"/>
    <path d="M-6-18 0-19 3 9 2 22-5 23-8 8Z" fill="#f3a164"/>
    <path d="M-7 0 5-1-6 3 6 2" stroke="#633633" stroke-width="2" />
  </g>`;
}
const backdrop = {
  whale: [[63,107,.83],[312,65,-.68],[328,196,-.77]],
  octopus: [[104,80,.86],[75,95,.56],[307,85,-.7]],
  crab: [[154,70,.66],[123,86,.89],[339,139,-.68]]
};
function sheet(name, index) {
  const d = [
    'M24 29Q197 44 374 30C363 108 393 180 375 255C290 242 251 273 183 257C117 242 79 263 20 250Q35 182 24 29Z',
    'M25 30Q176 41 374 28Q383 165 368 252C294 266 257 249 183 260C138 266 91 246 23 255Q11 151 25 30Z',
    'M24 31Q193 41 374 29C359 82 398 190 372 251C312 248 231 271 178 258C117 241 66 266 17 249Q35 147 24 31Z'
  ][index];
  const colours = [['#fff8cc','#ffe49e','#ec9b59'],['#fff5ce','#ffda97','#e98455'],['#fff7cf','#ffe39c','#e59b60']][index];
  return art('0 0 400 281', `
    <defs>
      <radialGradient id="glow-${index}" cx="50%" cy="49%" r="67%">
        <stop stop-color="${colours[0]}"/><stop offset=".61" stop-color="${colours[1]}"/><stop offset="1" stop-color="${colours[2]}"/>
      </radialGradient>
      <clipPath id="hem-${index}"><path d="${d}"/></clipPath>
    </defs>
    <path d="${d}" fill="url(#glow-${index})"/>
    <g clip-path="url(#hem-${index})">
      <g fill="#a54c2b" opacity=".17">
        <path d="M25 28Q44 147 18 247L43 219 43 85 68 206 53 83 98 126 49 30M336 29 307 130 346 60 321 201 360 66 383 266 390 22"/>
        <path d="M29 250Q104 199 93 266L135 263 140 214 178 267 235 269 269 235 302 267 350 248 403 214V299H0Z"/>
      </g>
      <g fill="#fffedb" opacity=".22">
        <path d="M44 30Q56 126 22 245L51 202 50 66 116 162 58 43 192 65 192 22Z"/>
        <path d="M360 42 345 177 361 259 334 232 312 268 345 60 275 137 333 32Z"/>
      </g>
      <path d="${d}" fill="none" stroke="#9e522b" stroke-width="14" opacity=".19"/>
      <path d="M32 37Q177 53 366 38M29 243C91 252 121 234 179 250S322 237 370 244" fill="none" stroke="#74371c" stroke-dasharray="3 4" opacity=".5"/>
      <g class="cutout" opacity=".55">
        ${backdrop[name].map(([x,y,s]) => `<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})">${fish}</g>`).join('')}
        <g transform="translate(43 263) rotate(-8) scale(1.14)">${weed}</g>
        <g transform="translate(357 264) rotate(5) scale(-1.14 1.22)">${weed}</g>
      </g>
      <g class="cutout">
        <path d="M12 236Q32 222 52 235T92 235T132 235T172 235T212 235T252 235T292 235T332 235T372 235T412 235L410 300H0Z" opacity=".35"/>
        <path d="M12 244Q42 231 70 244T128 244T186 244T244 244T302 244T360 244T418 244V274H0Z" opacity=".93"/>
        <path d="M38 237q-16-21-8-44 11 4 8 44M40 240Q30 215 61 205Q61 225 40 240M361 239Q340 216 319 221Q326 236 361 239M366 235Q368 207 380 205Q379 220 366 235"/>
        <g fill="none" stroke="currentColor" stroke-width="2.4" opacity=".65">
          <circle cx="61" cy="105" r="5"/><circle cx="48" cy="87" r="2.7"/><circle cx="342" cy="149" r="4.5"/><circle cx="350" cy="130" r="3"/>
        </g>
        <g filter="url(#ink)">${puppets[name]}</g>
      </g>
    </g>
    ${peg(47,30,-9)}${peg(348,30,10)}`);
}
Object.keys(puppets).forEach((name,index) => {
  byId(name).innerHTML = sheet(name,index);
  if (name !== 'octopus') {
    byId('route-' + name).innerHTML = art('36 34 328 209', `<g class="cutout">${puppets[name]}</g>`);
  }
});

// Seeded speckles keep the night sky and the paper grain still on resize.
let seed = 20270918;
function random() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
const sky = byId('landscape');
const stars = Array.from({length: 214}, (_,i) => {
  const x = Math.round(random()*1440);
  const y = Math.round(random()*466);
  if ((y<89 && (x<350 || x>1100)) || (x>314 && x<1128 && y>23 && y<284)) return '';
  const r = random() * 1.4 + .35;
  return i%8===0 ? `<use href="#star" x="${x}" y="${y}" height="${r*9}" width="${r*8}" opacity=".9"/>` :
    `<circle cx="${x}" cy="${y}" r="${r}" opacity="${.35 + random()*.62}"/>`;
}).join('');
function pine(x,y,scale) {
  return `<path transform="translate(${x} ${y}) scale(${scale})" d="M-2 0-2-13-19-10-9-27-16-25-6-40-12-38-4-55-9-52 0-75 8-55 5-56 13-38 7-40 16-24 11-26 20-11 2-14 2 0Z"/>`;
}
function village(x,y,s) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="#152b48">
    <path d="M-23 1V-22L0-36 24-21V1ZM-31-19-1-40 31-19Z"/>
    <path fill="#ffcb7b" d="M-17-15h6v9h-6zm9 0h6v9h-6zm16 0h10v14H8Z"/>
  </g>`;
}
const hillside = Array.from({length: 83}, (_,i) => {
  const x = i*18;
  const y = Math.round(417 + 108*Math.sin(x/460) + 11*Math.cos(x/54) + 6*random());
  return pine(x,y, .32 + random()*.91);
}).join('');
const mountains = `
  <path d="M-9 323 59 302 133 347 256 302 384 364 511 288 622 346 735 298 800 349 1006 265 1179 370 1315 283 1445 339V670H-9Z" fill="#405881"/>
  <path d="M-20 286Q41 299 148 362T320 383Q397 387 470 356T670 383 887 352 1090 370 1276 358 1460 286V675H-20Z" fill="#29446a"/>
  <g fill="#233d61">
    ${pine(33,388,1.37)}${pine(62,397,1.1)}${pine(113,432,1.12)}${pine(1412,365,1.11)}${pine(1378,389,.96)}${pine(1343,376,1.2)}
    <path d="M-4 333Q113 406 268 433T596 422 864 442 1205 404 1444 318V660H-4Z"/>
  </g>
  ${village(48,385,.66)}${village(81,393,.5)}${village(1382,385,.8)}${village(1351,399,.55)}
  <g fill="#112846">${hillside}
    <path d="M-10 387Q665 588 1450 380V680H-10Z"/>
  </g>
  <g fill="#101f3c">
    ${pine(18,503,1.76)}${pine(53,508,1.08)}${pine(1424,474,1.51)}${pine(1389,489,1.13)}
    <path d="M-4 426Q259 526 492 493Q687 468 845 500T1444 417V665H-4Z"/>
  </g>`;
const moon = `
  <path fill="#ffdb83" d="M0-39C-23-21-25 20 24 22C-2 59-50 28-45-3Q-40-37 0-39Z" transform="rotate(-17)"/>
  <use href="#star" x="2" y="-26" width="15" height="18" fill="#ffd279"/>
  <use href="#star" x="16" y="-3" width="8" height="9" fill="#fff5b7"/>`;
const clouds = `<path d="M-74 0Q-69-14-49-12Q-47-27-25-23Q-3-58 28-19Q48-23 57-9Q72-10 78 0ZM-93 5H4Q0 10-93 8Z"/>`;
const smallStars = Array.from({length:102},()=> {
  const x = Math.round(random()*390);
  const y = Math.round(random()*825);
  if (y<305 && x>38 && x<349) return '';
  const radius = (random() * .88 + .26).toFixed(1);
  return '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" opacity=".7"/>';
}).join('') + '<path d="M347 134l30-29M359 128l12-12" stroke="#94afc8" fill="none"/>' +
  '<use href="#star" x="339" y="126" width="15" height="18"/><use href="#star" x="363" y="165" width="6" height="8"/>' +
  '<use href="#star" x="133" y="476" width="8" height="10"/><use href="#star" x="255" y="632" width="8" height="10"/>';
sky.innerHTML = art('0 0 1440 660', `
    <g fill="#ffdf94">${stars}</g>
    <g fill="#9aaacc" opacity=".13">
      <g transform="translate(84 208)">${clouds}</g>
      <g transform="translate(338 240) scale(.48)">${clouds}</g>
      <g transform="translate(1170 185) scale(.87)">${clouds}</g>
      <g transform="translate(1390 151) scale(.59)">${clouds}</g>
    </g>
    <g fill="none" stroke="#98c8df" stroke-width="1.6" opacity=".8">
      <path d="M1084 122l98-47M1103 122l55-28M359 96l53-25"/>
    </g>
    <g fill="#ffdf94">
      <use href="#star" x="1072" y="112" width="21" height="24"/>
      <use href="#star" x="344" y="85" width="21" height="24"/>
    </g>
    ${mountains}`, 'class="sky-wide" preserveAspectRatio="none"') +
  art('0 0 390 825', `<g fill="#ffe39d">${smallStars}</g>`, 'class="sky-small" preserveAspectRatio="none"') +
  art('-57 -49 100 96', moon, 'class="moon"');
const grain = document.createElement('canvas');
grain.width = grain.height = 192;
const brush = grain.getContext('2d');
const dots = brush.createImageData(192,192);
for (let i=0; i<dots.data.length; i+=4) {
  const k = random() > .5 ? 255 : 0;
  dots.data[i] = dots.data[i+1] = dots.data[i+2] = k;
  dots.data[i+3] = Math.floor(random() * 28);
}
brush.putImageData(dots,0,0);
document.documentElement.style.setProperty('--grain','url("' + grain.toDataURL() + '")');

const lanterns = [
  {start:1140, name:'노란색', fill:'#ffda63'},
  {start:1180, name:'초록색', fill:'#7bd89e'},
  {start:1220, name:'보라색', fill:'#c9a5f5'}
];
const shows = [
  {title:'재채기 고래',place:'우물가'},
  {title:'단추 문어',place:'모래밭'},
  {title:'옆걸음 꽃게',place:'버드나무 아래'}
];
const routes = [
  {name:'고래길', shape:'고래', order:[0,1,2]},
  {name:'꽃게길', shape:'꽃게', order:[2,1,0]}
];
function clock(value) {
  return Math.floor(value/60) + ':' + String(value%60).padStart(2,'0');
}
function lantern(whale, fill) {
  const body = whale ?
    `<path d="M93 66Q118 70 115 44Q97 44 98 23Q111 22 119 36Q126 22 140 25Q140 43 124 45Q126 88 86 89Z"/>
      <path d="M13 68Q15 36 56 36Q96 36 104 68C105 105 17 110 13 68Z"/>
      <path d="M21 74Q28 83 38 77M46 37Q30 68 46 95M67 37Q83 69 68 96M88 47Q103 69 84 90" fill="none" stroke-width="1.75"/>
      <circle cx="31" cy="61" r="4" fill="currentColor"/><path d="M50 75Q62 97 75 79Q64 68 50 75Z"/>` :
    `<path d="M49 70 23 85 19 98M45 80 32 97 34 105M96 70 122 85 126 98M99 80 112 97 110 105M58 60 52 39M86 60 92 39" stroke-width="5" fill="none"/>
      <path d="M38 73Q18 78 14 53Q-2 37 11 23L22 41 32 22Q46 39 27 55Q26 61 43 62ZM105 73Q126 78 130 53Q146 37 133 23L122 41 112 22Q98 39 117 55Q118 61 101 62Z"/>
      <ellipse cx="72" cy="72" rx="42" ry="25"/>
      <circle cx="52" cy="39" r="9"/><circle cx="92" cy="39" r="9"/>
      <circle cx="52" cy="39" r="3" fill="currentColor"/><circle cx="92" cy="39" r="3" fill="currentColor"/>
      <path d="M51 52Q30 72 53 94M65 48Q49 70 65 97M94 52Q116 72 92 94M79 48Q95 70 79 97" fill="none" stroke-width="1.7"/>
      <path d="M66 73Q72 82 78 73" fill="none"/>`;
  return art('0 0 144 126', `<g stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
    <g transform="translate(${whale ? 58 : 72} 0)" fill="currentColor">
      <path d="M0-1V22M-7 97H7M0 97V119M-4 110L-6 117M4 110 6 117"/>
      <path d="M-20 53Q-8 5 0 19Q8 5 20 53" fill="none" stroke-width="2.6"/>
      <path d="M-7 ${whale ? 36 : 47}h14" stroke-width="7"/>
    </g>
    <g fill="${fill}">${body}</g></g>`);
}

const form = document.querySelector('form');
const selection = byId('selection');
const selected = () => ({
  slot: Number(form.elements.time.value),
  path: Number(form.elements.path.value)
});
function itinerary({slot,path}) {
  const departure = lanterns[slot];
  const route = routes[path];
  return {
    time:clock(departure.start), meet:clock(departure.start-10),
    lamp:departure.name + ' ' + route.shape + ' 모양 종이등',
    color:departure.fill, route:route.name, whale:path===0,
    stops:route.order.map((id,index) => {
      const start = departure.start + index * 15;
      return {...shows[id], start:clock(start), end:clock(start+10)};
    })
  };
}
function showPlan() {
  const plan = itinerary(selected());
  selection.innerHTML = `
    <div class="meeting">
      <div class="lamp" aria-hidden="true">${lantern(plan.whale,plan.color)}</div>
      <div class="meet-title">
        <h3>${plan.time} 출발 <span>·</span> ${plan.route}</h3>
        <p class="meet-at">${plan.meet} 정문에서 만나요</p>
        <p class="lamp-name"><i style="background:${plan.color}"></i>${plan.lamp} 아래</p>
      </div>
    </div>
    <ol class="stops">${plan.stops.map((show,i)=>`
      <li>
        <span class="num" aria-hidden="true">${i+1}</span>
        <span class="duration">${show.start} – ${show.end}</span>
        <b>${show.title}</b>
        <span class="where">${show.place}</span>
      </li>`).join('')}
    </ol>`;
}
function savePlan() {
  const plan = itinerary(selected());
  const lines = [
    '빨랫줄 바다 · 다래울 마을 그림자 축제',
    '2027년 9월 18일 토요일',
    '다래울 옛 분교 운동장',
    '예약 없이 무료 입장',
    '',
    '출발  ' + plan.time + ' · ' + plan.route,
    '만남  ' + plan.meet + ' (출발 10분 전) · 정문 ' + plan.lamp + ' 아래',
    '',
    ...plan.stops.map((stop,i) =>
      `${i+1}. ${stop.start}–${stop.end}   ${stop.title} · ${stop.place}`),
    '',
    '공연 사이에 5분씩 걸어요. 모래밭에서는 두 무리가 같이 봐요.',
    '마지막 공연이 끝나면 ' + plan.stops[2].place + '에서 헤어져요.'
  ];
  const file = new Blob([lines.join('\r\n')+'\r\n'],{type:'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `빨랫줄바다_2027-09-18_${plan.time.replace(':','')}_${plan.route}.txt`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url),30000);
}
byId('save').addEventListener('click', savePlan);

// Retain only this visit's pair of controls. A fresh page starts on the first whale walk.
let latest = history.state?.itinerary;
if (!lanterns[latest?.slot] || !routes[latest?.path]) latest = { slot:0, path:0 };
function restoreInputs() {
  form.elements.time.value = String(latest.slot);
  form.elements.path.value = String(latest.path);
  showPlan();
}
form.addEventListener('change', () => {
  latest = selected();
  showPlan();
  try { history.replaceState({itinerary:latest},''); } catch { /* Standalone local viewers may block history. */ }
});
form.addEventListener('focusin', event => {
  if (event.target.matches('input[type=radio]')) {
    const label = event.target.closest('label');
    const rect = label.getBoundingClientRect();
    if (rect.top<6 || rect.bottom>innerHeight-6) label.scrollIntoView({block:'nearest'});
  }
});
window.addEventListener('popstate', () => requestAnimationFrame(restoreInputs));
window.addEventListener('pageshow', () => {
  restoreInputs();
  requestAnimationFrame(restoreInputs);
});
restoreInputs();
