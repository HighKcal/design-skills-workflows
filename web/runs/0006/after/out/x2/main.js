'use strict';

const plays = {
  whale: {
    title: '재채기 고래',
    place: '우물가',
    story: '검은 가마솥 뚜껑이 고래의 둥근 몸통이 됐어요. 에취! 고래가 재채기를 하자 손잡이 위로 국수 가락이 분수처럼 솟구쳐요.',
    image: `<g fill="#111e31">
      <!-- 뚜껑 손잡이와 국수 가락 -->
      <g fill="none" stroke="#111e31" stroke-linecap="round">
        <path stroke-width="4" d="M188 82C174 32 115 17 119 51Q123 62 130 54M192 79C193 18 226 19 224 42M194 80C211 33 267 31 258 54Q253 64 248 56"/>
        <path stroke-width="3" d="M191 83C173 15 144 19 146 40M196 81C200 38 244 19 245 44M186 81Q165 45 136 60"/>
        <path stroke-width="2" d="M190 82Q191 22 170 28M199 79Q238 35 235 64"/>
      </g>
      <path d="M160 40Q169 47 163 50Q154 54 160 40M235 31Q238 16 245 23Q249 29 235 31M136 36Q122 27 130 24Q137 22 136 36M230 51Q236 66 227 62Q222 59 230 51M184 45Q175 27 184 27Q190 28 184 45"/>
      <path d="M180 94 180 82Q169 80 173 74Q177 70 192 70Q211 70 209 76Q209 82 200 82L200 93Z"/>
      <!-- 두 갈래 꼬리 -->
      <path d="M110 159Q75 163 64 121Q36 123 29 88Q52 84 67 102Q66 79 96 74Q98 107 75 119Q85 139 114 132Z"/>
      <path d="M80 155C89 113 134 88 189 86C255 85 294 123 302 154Q210 148 80 155Z"/>
      <path d="M74 150Q147 144 304 147Q318 150 309 158Q180 166 77 160Q65 156 74 150Z"/>
      <path d="M81 158Q142 227 255 187Q284 175 301 157Z"/>
      <path fill="#f6c56a" d="M85 147Q166 138 298 146Q173 143 85 149ZM87 161Q148 161 297 158Q171 166 87 161Z"/>
      <path fill="none" stroke="#ffe49d" stroke-width="3.3" stroke-linecap="round" d="M279 143Q257 151 245 140"/>
      <circle cx="253" cy="125" r="8" fill="#ffe49d"/><circle cx="255" cy="126" r="5"/>
      <circle cx="257" cy="124" r="1.65" fill="#ffe49d"/>
      <path d="M178 157Q178 183 135 191Q141 171 170 157Z"/>
      <path fill="none" stroke="#fce8a1" stroke-width="2.8" stroke-linecap="round" d="M112 131Q127 111 163 102M170 101 179 99M49 99 57 104M77 100 85 89" opacity=".65"/>
      <path d="M184 147C169 151 144 165 134 185C158 184 176 174 184 147Z" stroke="#eec576" stroke-width="1.7"/>
      <g fill="none" stroke="#111e31" opacity=".78">
        <circle cx="300" cy="104" r="5.6" stroke-width="2.5"/>
        <circle cx="316" cy="86" r="8.2" stroke-width="3.2"/>
        <circle cx="302" cy="68" r="3.9" stroke-width="1.6"/>
      </g>
    </g>`
  },
  octopus: {
    title: '단추 문어',
    place: '모래밭',
    story: '고무장갑 두 짝, 손가락이 모두 열 개예요. 여덟 팔로 하얀 단추를 데굴데굴 굴리면서 남은 두 손가락으로 눈을 깜빡여요.',
    image: `<g fill="#111e31">
      <!-- 손가락 열 개 중 여덟 개는 구불구불한 팔 -->
      <g stroke="#111e31" fill="none" stroke-linecap="round">
        <path stroke-width="15" d="M143 121C110 136 78 119 72 94Q70 82 83 81M139 131Q122 156 78 149Q39 144 42 127M142 139C130 176 96 164 85 176C71 194 95 202 103 188M164 145C155 169 134 178 141 192Q148 203 159 192"/>
        <path stroke-width="15" d="M212 111Q253 130 279 113Q299 103 309 117M220 127Q241 157 275 144Q302 135 312 157M210 132Q219 166 248 171C292 177 275 207 257 192M190 145Q188 182 214 189Q230 192 227 180"/>
      </g>
      <g transform="rotate(-7 173 114)">
        <path d="M159 43Q139 27 127 46Q117 64 144 73ZM196 47Q199 24 218 30Q238 35 220 63Z"/>
        <path d="M121 125C115 81 124 52 155 43Q193 29 220 55C241 78 236 107 225 127C220 150 199 156 174 154C147 154 121 147 121 125Z"/>
        <path d="M135 68Q155 41 191 50M128 87 130 80" fill="none" stroke="#ffdf91" stroke-linecap="round" stroke-width="3.1" opacity=".6"/>
        <path d="M157 105Q154 76 144 76Q132 76 133 100Q134 119 149 120ZM194 103Q193 78 203 75Q218 72 218 98Q220 118 204 120Z"/>
        <ellipse cx="151" cy="92" rx="10" ry="14" fill="#ffe39c"/>
        <ellipse cx="198" cy="92" rx="10" ry="14" fill="#ffe39c"/>
        <ellipse cx="156" cy="93" rx="5.5" ry="8"/>
        <ellipse cx="202" cy="92" rx="5.5" ry="8"/>
        <path d="M162 115Q176 130 188 113" stroke="#ffe39c" fill="none" stroke-width="3" stroke-linecap="round"/>
        <path d="M164 49Q162 56 177 62Q189 55 187 41" fill="none" stroke="#ffdf91" opacity=".4" stroke-width="1.6"/>
      </g>
      <g fill="#ffdc94" opacity=".83">
        <circle cx="85" cy="117" r="2.6"/><circle cx="93" cy="122" r="2.4"/><circle cx="103" cy="124" r="2"/>
        <circle cx="267" cy="147" r="2.8"/><circle cx="256" cy="149" r="2.4"/><circle cx="246" cy="148" r="2.1"/>
        <circle cx="145" cy="171" r="2.7"/><circle cx="153" cy="163" r="2.3"/>
      </g>
      <!-- 흰 단추 -->
      <g transform="translate(78 57) rotate(21)">
        <circle r="25" fill="#fffbe7" stroke="#273149" stroke-width="3"/>
        <circle r="19" fill="none" stroke="#303148" stroke-width="2.2"/>
        <circle cx="-6" cy="-6" r="3.6"/><circle cx="-6" cy="6" r="3.6"/>
        <circle cx="6" cy="-6" r="3.6"/><circle cx="6" cy="6" r="3.6"/>
      </g>
      <path d="M40 46Q32 37 29 41Q26 45 40 46M48 34Q44 17 39 24Q36 27 48 34M96 26Q107 15 101 13Q95 11 96 26Z"/>
      <g fill="none" stroke="#111e31" opacity=".78">
        <circle cx="280" cy="73" r="5.6" stroke-width="2.7"/>
        <circle cx="295" cy="55" r="9.2" stroke-width="3.2"/>
        <circle cx="279" cy="33" r="3.6" stroke-width="1.9"/>
      </g>
    </g>`
  },
  crab: {
    title: '옆걸음 꽃게',
    place: '버드나무 아래',
    story: '옆으로 슬금슬금, 꽃게가 달을 어디로 데려갈까요? 빨래집게로 만든 집게발로 동그란 달을 꼭 집고 한 걸음씩 옮겨요.',
    image: `<g fill="#111e31">
      <g stroke="#111e31" stroke-width="11" fill="none" stroke-linejoin="round" stroke-linecap="round">
        <path d="M127 136 81 137 56 156M124 143 90 158 75 183M141 152 114 173 109 199M157 156 146 181 150 198M210 130 251 130 286 148M209 137 249 148 269 173M204 147 233 171 242 194M189 154 201 178 198 198"/>
        <path stroke-width="13" d="M124 129Q91 123 73 95M211 125Q247 114 263 86"/>
      </g>
      <g transform="translate(172 130) rotate(-5)">
        <path d="M-65-13-50-11Q-21-37 38-24L61-31 57-17 74-19 68-6 78-5Q68 1 59 16Q38 38 3 38Q-41 35-58 20L-77 1-65 0-76-12Z"/>
        <path d="M-32-19-38-48-27-52-18-18ZM21-23 26-50 36-48 33-20Z"/>
        <circle cx="-33" cy="-46" r="16"/><circle cx="32" cy="-46" r="16"/>
        <circle cx="-33" cy="-46" r="10.1" fill="#ffeaad"/><circle cx="32" cy="-46" r="10.1" fill="#ffeaad"/>
        <circle cx="-29" cy="-49" r="5.8"/><circle cx="35" cy="-50" r="5.8"/>
        <path fill="#ffdf96" d="M-15 0Q0 5 17-1Q2 26-15 0"/>
        <path d="M-53 1Q-37-14-11-15M29-13 38-10" fill="none" stroke="#ffd882" stroke-width="3.5" opacity=".63" stroke-linecap="round"/>
      </g>
      <g transform="translate(65 78) rotate(-31)">
        <path d="M-15 27-20-25-15-40-7-38-5-19 0-11 0 6-5 13-5 27Z"/>
        <path d="M8 27 7 11 2 6 0-10 10-19 16-37 26-35 26-19 18 5 17 27Z"/>
        <circle r="12"/><circle r="5.5" stroke="#ffdf91" stroke-width="2.5"/>
      </g>
      <g transform="translate(270 74) rotate(21)">
        <path d="M-16 26-21-25-15-44-5-42-5-19 0-11 0 6-5 15-5 26Z"/>
        <circle cx="1" cy="-35" r="28" fill="#fff8d4" stroke="#131d2c" stroke-width="2.8"/>
        <path fill="#f5d792" d="M2-60Q34-52 19-20Q10-8-7-12C18-19 23-46 2-60Z"/>
        <path d="M7 25 6 12 1 5-4-10-4-28 6-35 17-26 16-10 17 25Z"/>
        <circle r="11"/><circle r="5.5" stroke="#ffdf91" stroke-width="2.5"/>
      </g>
      <path d="M318 38Q333 29 333 35Q333 40 318 38M315 52Q336 55 329 60Q321 62 315 52M312 26Q315 8 321 14Q324 20 312 26Z"/>
      <g stroke="#111e31" fill="none" opacity=".75" stroke-width="2.3"><circle cx="133" cy="42" r="7"/><circle cx="157" cy="26" r="3.7"/></g>
    </g>`
  }
};

const routeNames = { whale: '고래길', crab: '꽃게길' };
const colors = {
  1140: { name: '노란색', hue: '#f9bd30', shade: '#d98723' },
  1180: { name: '초록색', hue: '#42b682', shade: '#188365' },
  1220: { name: '보라색', hue: '#b893ef', shade: '#7953ae' }
};

const byId = id => document.getElementById(id);
const $ = selector => document.querySelector(selector);

function renderStage(key, id) {
  const play = plays[key];
  const inset = {
    whale: 'translate(13 18) scale(.927)',
    octopus: 'translate(12 17) scale(.93)',
    crab: 'translate(21 27) scale(.875)'
  }[key];
  const tilt = {whale: 1, octopus: 0, crab: -1}[key];
  const sheet = `M16 20Q80 ${27 + 4 * tilt} 180 23T342 19Q334 88 349 143L354 228Q318 219 271 226Q148 ${236 + 4 * tilt} 77 227Q39 222 6 233C14 163 19 79 16 20Z`;
  function clip(x, y, angle) {
    return `<g transform="translate(${x} ${y}) rotate(${angle})">
      <path d="M-7-11-6 27H5L7-11 1-12 0-1-2-11Z" fill="#482924" stroke="#482924" stroke-width="3"/>
      <path d="M-6-12-6 25H4L6-12H1L0-1-2-12Z" fill="#b96b38"/>
      <path d="M-6-12-6 23H0L1 11-2 4-2-12ZM1-12 1 3 4-3V-12" fill="#efa756"/>
      <path d="M-7 4H5V7H-7Z" fill="#623926"/>
    </g>`;
  }
  return `<svg class="picture" viewBox="0 0 360 240" role="img" aria-label="${play.title} 그림자" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <clipPath id="hem-${id}"><path d="${sheet}"/></clipPath>
      <radialGradient id="glow-${id}" cx=".49" cy=".52" r=".68">
        <stop stop-color="#fff7d5"/><stop offset=".39" stop-color="#ffe8ad"/>
        <stop offset=".7" stop-color="#fac575"/><stop offset="1" stop-color="#d48947"/>
      </radialGradient>
      <linearGradient id="hemLight-${id}" x2="1" y2=".03">
        <stop stop-color="#82411e" stop-opacity=".68"/><stop offset=".1" stop-color="#ffd99f" stop-opacity="0"/>
        <stop offset=".19" stop-color="#fffdf1" stop-opacity=".22"/><stop offset=".29" stop-color="#ecdca8" stop-opacity="0"/>
        <stop offset=".8" stop-color="#fff" stop-opacity="0"/>
        <stop offset=".9" stop-color="#d98135" stop-opacity=".19"/><stop offset=".94" stop-color="#fff3c7" stop-opacity=".29"/>
        <stop offset="1" stop-color="#80451b" stop-opacity=".55"/>
      </linearGradient>
    </defs>
    <path d="${sheet}" fill="url(#glow-${id})" stroke="#e5a460" stroke-width="1.4"/>
    <g clip-path="url(#hem-${id})">
      <path d="M-8 192C51 163 110 215 174 195S286 207 370 176L370 239H-7Z" fill="#b06136" opacity=".33"/>
      <path d="M-5 189Q59 209 131 199T244 204T369 188V240H-5Z" fill="#6b4641" opacity=".49"/>
      <path d="M-5 200Q17 189 55 207T123 212Q173 203 217 214Q240 219 303 203Q343 191 370 199V244H-4Z" fill="#283041" opacity=".9"/>
      <g fill="#172336">
        <path d="M24 217Q37 182 17 154Q39 163 37 202Q39 167 53 162Q46 183 45 199Q55 182 67 180Q52 196 50 219Z"/>
        <path d="M300 217Q293 202 288 195Q303 200 307 207Q302 172 313 167Q309 179 317 201Q325 183 320 163Q335 167 327 197Q335 182 346 182L338 207Z"/>
      </g>
      <path d="M2 217Q63 209 101 220Q177 229 216 222Q233 219 268 220T358 209L361 244H0Z" fill="#111f31"/>
      <g opacity=".3" fill="#9a552b">
        <path d="M14 13 32 22 21 107 32 73 9 230ZM49 18 78 199 43 35 25 57Z"/>
        <path d="M360 225 336 32 309 18 337 83 299 48 336 109 343 213Z"/>
        <path d="M0 27Q107 37 184 32Q279 32 351 26L360 13H0Z"/>
      </g>
      <path d="M52 19Q91 53 102 102Q73 46 52 19M298 21Q279 54 271 127Q287 56 298 21M310 23Q342 127 331 197Q331 113 310 23Z" fill="#fff7db" opacity=".36"/>
      <g transform="${inset}">${play.image}</g>
      <path d="${sheet}" fill="url(#hemLight-${id})"/>
      <path d="M17 23Q141 33 343 22M14 226Q53 212 87 225Q170 232 248 223Q323 215 355 225" fill="none" stroke="#fff2b6" stroke-width="1.4" stroke-dasharray="4 2" opacity=".44"/>
    </g>
    ${clip(48, 13, tilt * 7 + 6)}
    ${clip(310, 13, tilt * 4 - 9)}
  </svg>`;
}

// 고정된 씨앗으로 밤하늘과 인쇄 질감을 매번 같은 모습으로 그린다.
function drawNight() {
  let seed = 26307;
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  let stars = '';
  for (let index = 0; index < 280; index++) {
    const x = rand() * 1440;
    const y = rand() * 308;
    if (x > 435 && x < 1000 && y > 23 && y < 196) continue;
    if (Math.hypot(x - 1120, y - 94) < 45) continue;
    const r = rand();
    stars += r < .088
      ? `<use href="#spark" transform="translate(${x} ${y}) scale(${.46 + rand() * .74})"/>`
      : `<circle cx="${x}" cy="${y}" r="${.48 + rand() * 1.35}" opacity="${.25 + r * .67}"/>`;
  }
  byId('stars').innerHTML = stars;

  const ridge = (color, height, scale) => {
    let d = '', trees = '';
    for (let x = -10; x <= 1454; x += 5) {
      const y = height(x) + rand() * 4;
      d += `${x} ${y} `;
      if (scale > 0) {
        const size = (.22 + rand() * .64) * scale;
        trees += `<use href="#spruce" transform="translate(${x} ${y + 2}) scale(${size})"/>`;
      }
    }
    return `<g fill="${color}"><path d="M${d}L1455 565H-15Z"/>${trees}</g>`;
  };
  byId('ridges').innerHTML =
    ridge('#38587a', x => 185 + 117 * Math.sin(x / 462) + 16 * Math.sin(x / 63) + 5 * Math.sin(x / 24), 0)
    + ridge('#254669', x => 231 + 120 * Math.sin(x / 472) + 20 * Math.sin(x / 61) - 5 * Math.sin(x / 15), .39)
    + ridge('#132e4c', x => 268 + 128 * Math.sin(x / 470) + 13 * Math.sin(x / 41), .98);
  let ground = ridge('#0b1b31', x => 366 + 79 * Math.sin(x / 460) + 8 * Math.cos(x / 63), 0);
  ground += ridge('#08172b', x => 392 + 76 * Math.sin(x / 461) - 22 * Math.sin(x / 154), 0);
  // 화면 아래에는 밤풀과 반딧불을 두되 공연명 주위는 비워 둔다.
  for (let i = 0; i < 385; i++) {
    const x = rand() * 1440;
    const edge = Math.pow(Math.abs(x - 720) / 720, 4);
    const h = (25 + rand() * 57) * (1 + edge * 1.55);
    const lean = (rand() - .5) * 62;
    const w = 3 + rand() * 7;
    const tone = ['#234159', '#1d4153', '#173247', '#112739'][i % 4];
    ground += `<path d="M${x} 550q${lean * .25} ${-h * .7} ${lean} ${-h}q${-lean * .72 + w} ${h * .5} ${-lean + w} ${h}Z" fill="${tone}" opacity="${.4 + rand() * .57}"/>`;
    if (i % 7 === 0 && edge > .55) {
      const y = 550 - h;
      ground += `<g transform="translate(${x + lean} ${y}) rotate(${lean * .8})" fill="#dba565">
        <path d="M0 0Q-13-6-9-10Q-5-13 0 0M0 0Q-4-14 2-15Q7-13 0 0M0 0Q8-14 11-8Q12-4 0 0" opacity=".84"/>
        <circle r="2.2" fill="#ffdb90"/></g>`;
    }
    if (i % 5 === 0) {
      const y = 416 + rand() * 93 - edge * 96;
      if (edge > .4 || y < 469) {
        ground += `<circle cx="${x}" cy="${y}" r="${1.15 + rand() * 1.87}" fill="#ffd57c" opacity="${.2 + rand() * .68}"/>`;
      }
    }
  }
  // 운동장 오른편 버드나무
  ground += '<path d="M1447 82Q1402 130 1399 174Q1372 167 1343 196Q1385 180 1397 194Q1398 237 1430 300L1454 309Q1391 194 1447 82Z"/>';
  for (let i = 0; i < 14; i++) {
    const x = 1314 + i * 10;
    const y = 168 - (x - 1314) * .57 + rand() * 28;
    const length = 64 + rand() * 137;
    ground += `<path d="M1450 85Q${x} 126 ${x} ${y}q-11 55 -27 ${length}" fill="none" stroke="#0b1b31" stroke-width="3.2"/>`;
    for (let j = 10; j < length; j += 14) {
      ground += `<path d="M${x - j * 26 / length} ${y + j}q-15 10-16 29q13-11 16-29M${x - j * 26 / length} ${y + j}q9 16 1 28q-4-12-1-28"/>`;
    }
  }
  byId('ground').innerHTML = ground;
  const texture = document.createElement('canvas');
  texture.width = texture.height = 198;
  const ctx = texture.getContext('2d');
  const tile = ctx.createImageData(198, 198);
  for (let i = 0; i < tile.data.length; i += 4) {
    tile.data[i] = tile.data[i + 1] = tile.data[i + 2] = rand() < .5 ? 255 : 0;
    tile.data[i + 3] = rand() * 55;
  }
  ctx.putImageData(tile, 0, 0);
  document.documentElement.style.setProperty('--grain', `url("${texture.toDataURL()}")`);
}

// 화면이 달라져도 실제 집게 위치에 맞춰 줄을 잇는다.
function hangRope() {
  const rope = $('.rope');
  const bounds = rope.getBoundingClientRect();
  const width = bounds.width;
  const pins = [...document.querySelectorAll('.shows .picture')].flatMap(svg => {
    const transform = svg.getScreenCTM();
    return [48, 310].map(x => {
      const pin = new DOMPoint(x, 12).matrixTransform(transform);
      return [pin.x - bounds.left, pin.y - bounds.top];
    });
  });
  const points = [[-4, pins[0][1] - pins[0][0] * .21], ...pins, [width + 4, pins[5][1] - (width - pins[5][0]) * .21]];
  let d = `M${points[0].join(' ')}`;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1];
    const [x, y] = points[i];
    d += `Q${(a + x) / 2} ${(b + y) / 2 + (x - a) * .034} ${x} ${y}`;
  }
  rope.setAttribute('viewBox', `0 0 ${width} ${bounds.height}`);
  [...rope.children].forEach((path, i) => {
    path.setAttribute('d', d);
    path.setAttribute('transform', `translate(0 -${i})`);
  });
}

function lantern(key, color) {
  const body = key === 'whale'
    ? 'M33 55C35 16 96 16 100 53Q103 73 79 80Q43 90 24 62Q10 63 5 46Q16 44 22 51Q20 40 32 37Q35 44 28 55Z'
    : 'M27 49 20 43Q2 45 6 23L17 32 21 20Q35 29 25 40L32 45Q40 40 45 39L44 28H51L52 39 61 39 62 28H69V40L78 43 84 37Q78 25 90 18L92 31 103 21Q109 38 91 41L83 49Q95 69 57 77Q18 72 27 49Z';
  const face = key === 'whale'
    ? '<circle cx="84" cy="48" r="3.4"/><path d="M83 58Q89 66 99 56M65 61Q63 72 51 69L59 60" fill="none" stroke="currentColor" stroke-width="2.6"/>'
    : '<circle cx="47" cy="52" r="3.3"/><circle cx="64" cy="52" r="3.3"/><path d="M49 61Q55 68 62 61" fill="none" stroke="currentColor" stroke-width="2.6"/>';
  const detail = key === 'whale'
    ? '<path d="M62 25Q56 7 48 17M64 25Q69 5 80 16" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : `<path d="M31 55 16 55 11 66M34 61 21 66 21 75M39 67 32 77 33 83M80 55 95 55 100 66M75 62 87 66 89 75M70 67 78 77 76 83" fill="none" stroke="${color.shade}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
  return `<svg class="paper" viewBox="0 0 110 108" aria-hidden="true">
    <defs><clipPath id="lantern-shape"><path d="${body}"/></clipPath></defs>
    <path d="M56 0V54M56 62V98" stroke="currentColor" stroke-width="2" fill="none"/>
    <path d="M52 91 61 91 63 104H49Z" fill="${color.shade}"/>
    <path d="M51 89Q55 84 61 89L60 93H51Z"/>
    ${detail}
    <path d="${body}" fill="${color.hue}" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
    <g clip-path="url(#lantern-shape)" fill="none" stroke="${color.shade}" stroke-width="1.7" opacity=".78">
      <path d="M18 13Q-2 54 19 90M29 14Q9 54 39 89M48 14Q20 54 50 90M57 14Q36 54 57 90M63 16Q55 53 64 88M72 14Q83 53 71 89M87 14Q103 58 80 89"/>
      <path stroke="#fff8ce" d="M31 41Q50 20 83 36" stroke-width="5" opacity=".6"/>
    </g>
    <g fill="currentColor">${face}</g>
  </svg>`;
}

const form = $('form');
const pad = n => String(n).padStart(2, '0');
const time = n => `${pad(Math.floor(n / 60))}:${pad(n % 60)}`;

function trip() {
  const start = Number(form.elements.start.value);
  const route = form.elements.route.value;
  const order = route === 'whale' ? ['whale', 'octopus', 'crab'] : ['crab', 'octopus', 'whale'];
  const stops = order.map((key, i) => {
    const minutes = start + 15 * i;
    return {
      title: plays[key].title,
      place: plays[key].place,
      from: time(minutes),
      to: time(minutes + 10),
    };
  });
  return {
    start, route, stops,
    color: colors[start],
    heading: `${time(start)} 출발 · ${routeNames[route]}`,
    meet: time(start - 10),
    light: `${colors[start].name} ${route === 'whale' ? '고래' : '꽃게'} 모양 종이등`
  };
}

function update(announce = true) {
  const plan = trip();
  byId('trip-title').textContent = plan.heading;
  $('.lantern').innerHTML = lantern(plan.route, plan.color);
  byId('meet').innerHTML = `<strong>${plan.meet}</strong> 정문 <b>${plan.light}</b> 아래에서 만나요.`;
  byId('schedule').innerHTML = plan.stops.map((stop, index) => `
    <li>
      <span class="range">${stop.from}<span>–</span>${stop.to}</span>
      <strong>${stop.title}</strong>
      <span class="location">${stop.place}${index === 1 ? '<span class="together">함께 관람</span>' : ''}</span>
    </li>`).join('');
  if (announce) byId('announce').textContent = `${plan.heading}. ${byId('meet').textContent} ${plan.stops.map(stop => stop.title).join(', ')} 순서로 봐요.`;
  if (history.state?.start !== plan.start || history.state?.route !== plan.route) {
    history.replaceState({start: plan.start, route: plan.route}, '');
  }
}

function restoreSelection() {
  const snapshot = history.state;
  if (snapshot && Object.hasOwn(colors, snapshot.start) && Object.hasOwn(routeNames, snapshot.route)) {
    form.elements.start.value = String(snapshot.start);
    form.elements.route.value = snapshot.route;
  }
  update(false);
}

function saveItinerary() {
  const plan = trip();
  const content = [
    '빨랫줄 바다 · 다래울 마을 그림자 축제',
    '2027년 9월 18일 토요일',
    '다래울 옛 분교 운동장 | 무료 입장 · 예약 없음',
    '',
    plan.heading,
    `${plan.meet} 정문 ${plan.light} 아래에서 만나요.`,
    '',
    ...plan.stops.map((stop, index) =>
      `${index + 1}. ${stop.from}–${stop.to}  ${stop.title} | ${stop.place}${index === 1 ? ' (두 길 함께 관람)' : ''}`),
    '',
    '공연 사이에는 5분씩 이동해요.',
    `마지막 공연이 끝나면 ${plan.stops[2].place}에서 헤어져요.`,
    ''
  ].join('\r\n');
  const blob = new Blob(['\uFEFF', content], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = `빨랫줄바다_20270918_${time(plan.start).replace(':', '')}_${routeNames[plan.route]}.txt`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

const dialog = $('dialog');
const keys = Object.keys(plays);
let current = 0;
function tellStory(index) {
  current = (index + keys.length) % keys.length;
  const key = keys[current];
  $('.scene').innerHTML = renderStage(key, 'story');
  byId('story-title').textContent = plays[key].title;
  byId('story-place').textContent = plays[key].place;
  byId('story-text').textContent = plays[key].story;
  if (!dialog.open) dialog.showModal();
}

drawNight();
document.querySelectorAll('.show').forEach(button => {
  const key = button.dataset.play;
  button.querySelector('.sheet').innerHTML = renderStage(key, key);
  button.addEventListener('click', () => tellStory(keys.indexOf(key)));
});
new ResizeObserver(hangRope).observe($('.lineup'));
hangRope();
$('.close').addEventListener('click', () => dialog.close());
byId('prev').addEventListener('click', () => tellStory(current - 1));
byId('next').addEventListener('click', () => tellStory(current + 1));
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
form.addEventListener('change', () => update());
form.addEventListener('submit', event => event.preventDefault());
byId('download').addEventListener('click', saveItinerary);
restoreSelection();
window.addEventListener('pageshow', () => {
  restoreSelection();
  requestAnimationFrame(restoreSelection);
});
