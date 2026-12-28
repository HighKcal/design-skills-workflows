'use strict';

const byId = id => document.getElementById(id);
const rods = [[50, 4], [70, 6], [90, 8]];
const patterns = {
  물수제비: [['청록', '왼쪽', 10], ['주홍', '오른쪽', 20], ['주홍', '왼쪽', 20], ['청록', '오른쪽', 10]],
  물장구:   [['청록', '오른쪽', 10], ['주홍', '왼쪽', 20], ['주홍', '오른쪽', 20], ['청록', '왼쪽', 10]],
  윤슬:     [['청록', '왼쪽', 20], ['주홍', '오른쪽', 10], ['주홍', '왼쪽', 10], ['청록', '오른쪽', 10]],
  여울:     [['주홍', '오른쪽', 10], ['청록', '오른쪽', 20], ['청록', '왼쪽', 20], ['청록', '오른쪽', 20]]
};

function selected() {
  const length = Number(document.querySelector('[name=rod]:checked').value);
  const [, rings] = rods.find(([cm]) => cm === length);
  const name = document.querySelector('[name=pattern]:checked').value;
  const cycle = patterns[name];
  const places = Array.from({ length: rings }, (_, i) => cycle[i % cycle.length]);
  const teal = places.filter(([color]) => color === '청록').length;
  const short = places.filter(([, , string]) => string === 10).length;
  return { length, rings, name, places, teal, orange: rings - teal, short, long: rings - short };
}

const fishColor = color => color === '청록' ? 'teal' : 'orange';
const facing = head => head === '왼쪽' ? 1 : -1;

function sample(cycle) {
  return `<svg class="sample" aria-hidden="true" viewBox="0 0 92 42">
    <path d="M1 4H91" stroke="#957654" stroke-width="2.7" stroke-linecap="round"/>
    ${cycle.map(([color, head, string], i) => `
      <g class="${fishColor(color)}" transform="translate(${11.5 + 23 * i} 4) scale(${facing(head)} 1)">
        <path d="M0 0v${string}" stroke="#795839" stroke-width="1.4"/>
        <g transform="translate(0 ${string + 6})">
          <path d="M-10 0C-7-7 1-8 5-2L10-5 9 0 10 5 5 2C1 8-7 7-10 0Z" fill="currentColor"/>
          <circle cx="-5.4" cy="-1" r="1.5" fill="#fff8dc"/>
        </g>
      </g>`).join('')}
  </svg>`;
}

function option(group, value, label, checked) {
  return `<label>
    <input type="radio" name="${group}" value="${value}" ${checked ? 'checked' : ''}>
    <span class="choice">
      ${label}
      <svg class="check" aria-hidden="true" viewBox="0 0 20 20">
        <circle cx="10" cy="10" r="10" fill="currentColor"/>
        <path d="m5.5 10 3 3 6-6" fill="none" stroke="white" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </span>
  </label>`;
}

function drawControls() {
  byId('lengths').innerHTML = rods.map(([length, rings]) =>
    option('rod', length, `<b>${length}cm</b> <small>고리 ${rings}개</small>`, length === 70)
  ).join('');
  byId('patterns').innerHTML = Object.entries(patterns).map(([name, cycle], index) =>
    option('pattern', name, sample(cycle) + name, index === 0)
  ).join('');
}

// All lengths in the hanging piece share one scale, even when the rod changes.
const cm = 9.4;
function hangingFish([color, head, string], x, index) {
  const line = string * cm;
  return `<g transform="translate(${x} 0)">
    <title>${index + 1}번 · ${color} · 머리 ${head} · 끈 ${string}cm</title>
    <path d="M0 18v${line}" stroke="#533b2e" stroke-width="3.15"/>
    <path d="M-.5 18v${line}" stroke="#f3d593" stroke-width="1.4" stroke-dasharray="3 3"/>
    <path d="M-3 10C-11-16 6-22 6 0 6 22 0 21-3 10Z" fill="none" stroke="#6f471f" stroke-width="3"/>
    <rect x="-4" y="-12" width="8" height="25" rx="3" fill="url(#brass)" stroke="#8c602d" stroke-width="1"/>
    <circle cx="0" cy="16" r="4.3" fill="none" stroke="#865b27" stroke-width="2.5"/>
    <g transform="translate(0 ${18 + line})">
      <path d="M-3 -3H3L0 2Z" fill="#785937"/>
      <g transform="translate(0 ${cm * 2.09}) scale(${facing(head) * cm / 10} ${cm / 10})">
        <use href="#fish" class="${fishColor(color)}"/>
      </g>
    </g>
  </g>`;
}

function support(x, side) {
  return `<g transform="translate(${x} 0) scale(${side} 1)">
    <path d="M0-6 32-145" stroke="#56452c" stroke-width="5"/>
    <path d="M-1-6 31-145" stroke="#bd975d" stroke-width="2.9"/>
    <path d="M0-6 32-145" stroke="#fbdfa0" stroke-width="3" stroke-dasharray="1 5"/>
    <circle cx="32" cy="-145" r="8.5" fill="#684a34"/>
    <circle cx="31" cy="-147" r="7.5" fill="#d5a650" stroke="#9a6829" stroke-width="1.5"/>
    <path d="m28-144 6-6" stroke="#896938" stroke-width="2"/>
  </g>`;
}

function hangingPiece({ length, places }) {
  const width = length * cm;
  const left = (1000 - width) / 2;
  return `<g transform="translate(${left} 176)">
    ${support(15, 1)}${support(width - 15, -1)}
    <rect x="0" y="-9.5" width="${width}" height="19" rx="8" fill="url(#wood)" stroke="#7c4221" stroke-width="2.1"/>
    <path d="M9-5H${width - 8}" stroke="#ffd791" stroke-width="2" opacity=".8"/>
    <path d="M8 4H${width - 8}" stroke="#8e4a2d" opacity=".5"/>
    ${[15, width - 15].map(x => `
      <rect x="${x - 5}" y="-12" width="10" height="24" rx="3" fill="url(#brass)" stroke="#7b4d24" stroke-width="1.4"/>
    `).join('')}
    ${places.map((place, i) => hangingFish(place, (i + .5) * width / places.length, i)).join('')}
  </g>`;
}

// A fixed paper grain keeps the view still while the design is being compared.
let seed = 164;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}

function paperGrain() {
  const paper = document.createElement('canvas');
  paper.width = paper.height = 192;
  const ctx = paper.getContext('2d');
  if (!ctx) return;
  const pixels = ctx.createImageData(paper.width, paper.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const tone = Math.floor(random() * 256);
    pixels.data.set([tone, tone, tone, 240], i);
  }
  ctx.putImageData(pixels, 0, 0);
  document.querySelector('.print').style.setProperty('--paper-grain', `url('${paper.toDataURL()}')`);
}

const gradients = `
  <linearGradient id="glass" x2="0" y2="1">
    <stop stop-color="#68b2d5"/>
    <stop offset=".56" stop-color="#a7d9e8"/>
    <stop offset="1" stop-color="#d7e9df"/>
  </linearGradient>
  <linearGradient id="wood" x2="0" y2="1">
    <stop stop-color="#df9553"/>
    <stop offset=".3" stop-color="#efb563"/>
    <stop offset=".55" stop-color="#cb7937"/>
    <stop offset="1" stop-color="#944d27"/>
  </linearGradient>
  <linearGradient id="brass">
    <stop stop-color="#926029"/>
    <stop offset=".3" stop-color="#ffe198"/>
    <stop offset=".7" stop-color="#d89e44"/>
    <stop offset="1" stop-color="#a46b2a"/>
  </linearGradient>
  <linearGradient id="linen">
    <stop stop-color="#e4cda1"/>
    <stop offset=".5" stop-color="#fcf4d9"/>
    <stop offset="1" stop-color="#fffbdf"/>
  </linearGradient>
  <linearGradient id="sash" x2="0" y2="1">
    <stop stop-color="#e6cca0"/>
    <stop offset="1" stop-color="#fff1cb"/>
  </linearGradient>
  <linearGradient id="clay">
    <stop stop-color="#f59662"/>
    <stop offset=".5" stop-color="#e56c43"/>
    <stop offset="1" stop-color="#b04431"/>
  </linearGradient>
  <linearGradient id="ceramic">
    <stop stop-color="#4c96ba"/>
    <stop offset=".55" stop-color="#24618f"/>
    <stop offset="1" stop-color="#204464"/>
  </linearGradient>
  <linearGradient id="shade" x2="0" y2="1">
    <stop stop-color="#10294c" stop-opacity=".36"/>
    <stop offset="1" stop-color="#10294c" stop-opacity="0"/>
  </linearGradient>
  <filter id="lift" x="-6%" y="-4%" width="115%" height="115%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="2.8"/>
  </filter>`;

const curtain = `
  <g id="curtain">
    <path d="M41 16H268C245 179 171 353 116 431 156 486 180 557 189 623H38Z" fill="#547990" opacity=".25" transform="translate(10 10)"/>
    <path d="M42 15H268C245 173 177 349 115 431 155 490 180 557 189 623H38Z" fill="url(#linen)"/>
    <path d="M206 33C186 147 174 243 104 402 183 246 208 133 225 33" fill="#e1cba2"/>
    <path d="M50 23H111C124 208 97 322 104 431 91 372 81 245 88 123L68 300Z" fill="#fff9dd"/>
    <path d="M143 41Q134 219 101 407 169 215 172 41" fill="#ddc5a0"/>
    <path d="M67 413Q88 235 72 50 52 222 67 413M93 423Q155 235 155 50 99 285 93 423" fill="#c1b193" opacity=".6"/>
    <path d="M195 43Q168 255 102 414 187 249 206 43" fill="#fff9df"/>
    <path d="M86 428C114 510 126 562 127 621H82Q106 529 86 428M103 431Q160 520 167 616H145Q152 572 103 431" fill="#d5bc8c" opacity=".8"/>
    <path d="M58 429Q91 533 70 613M106 447C114 488 147 583 135 617" stroke="#fffbe1" stroke-width="9" fill="none"/>
    <path d="M249 42Q194 301 106 429 153 512 173 613" stroke="#ca9f61" stroke-width="3" stroke-dasharray="8 7" fill="none"/>
    <path d="M257 40C227 212 172 334 111 430Q167 522 182 614" stroke="#d7b680" stroke-width="5" fill="none"/>
    <path d="M45 422Q90 447 122 414L126 429Q91 459 43 435Z" fill="#de9e44" stroke="#b97731" stroke-width="2"/>
    <path d="M50 425Q86 447 120 419" stroke="#fce0a1" stroke-width="3" fill="none"/>
    <path d="M119 426Q135 443 128 466L141 489 119 493 124 466Q127 441 116 430Z" fill="#c07b31"/>
    <ellipse cx="126" cy="465" rx="5" ry="6" fill="#f2bf59"/>
  </g>`;


function treeLine() {
  return `<g opacity=".78">
    <path d="M70 516Q128 460 185 509 211 500 235 542 258 534 268 557 299 555 307 568 349 540 398 575 462 557 498 579 548 565 579 567 622 552 658 556 688 520 729 536 750 506 789 513Q840 456 960 480V614H70Z" fill="#96c5b0"/>
    <path d="M60 558Q178 513 257 571 293 562 314 583 374 566 392 603H636Q670 569 696 573 713 543 742 552 769 524 820 538 857 509 975 509V627H60Z" fill="#78ae9a"/>
    <path d="M100 512Q150 485 181 508T233 539Q207 522 182 524T100 512M668 550Q698 516 730 538 752 510 802 515 758 516 734 545L713 541Z" fill="#bed396"/>
  </g>`;
}

function pane() {
  return `<rect width="1000" height="700" fill="url(#glass)"/>
    <g fill="#ffffed" opacity=".77">
      <path d="M-8 283Q10 226 45 239C42 194 101 169 137 187 142 150 185 148 206 172 252 146 281 186 284 221 311 209 337 224 341 246 363 233 390 247 396 259 348 256 199 294-8 283Z" opacity=".56"/>
      <path d="M581 141Q604 119 625 130C637 105 663 115 675 118 684 76 728 75 749 96 770 62 824 75 843 91L861 114Q756 138 581 141Z" opacity=".55"/>
      <path transform="translate(0 68)" d="M551 493C564 470 586 461 617 465Q625 441 657 445C657 407 696 395 722 405 731 375 776 354 805 379 836 359 886 363 909 402L930 492Q765 475 551 493Z"/>
      <path transform="translate(0 30)" d="M228 503C257 478 283 490 287 483 300 461 317 456 339 465 346 407 418 414 430 453 461 438 489 453 496 477Q519 464 536 482L228 503Z"/>
      <path d="M464 382Q481 369 518 365L587 360Q567 369 538 371Z" opacity=".47"/>
      <path transform="translate(0 26)" d="M169 522Q223 498 284 518L362 515 351 524Q286 518 169 522Z"/>
    </g>
    ${treeLine()}
    <use href="#curtain"/>
    <use href="#curtain" transform="translate(1000 0) scale(-1 1)"/>
    <g fill="#fffee2">
      <path d="M408 38H488L168 598H93Z" opacity=".09"/>
      <path d="M503 38H525L203 598H182Z" opacity=".12"/>
      <path d="M761 30H800L477 612H439Z" opacity=".09"/>
    </g>
    <path d="M17 38H971V110L32 76Z" fill="#1b3d59" opacity=".13"/>
    <path d="M0 59H1000V135H0Z" fill="url(#shade)" opacity=".56"/>
  `;
}

function woodGrain(count, length, depth) {
  let marks = '';
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * length);
    const y = Math.floor(random() * depth);
    const w = Math.floor(6 + random() * 119);
    marks += `<path d="M${x} ${y}q${w / 2} ${i % 4 - 2} ${w} 0" stroke="${i % 2 ? '#967447' : '#fffbee'}" opacity=".31" stroke-width="${i % 3 ? 1 : 2}" fill="none"/>`;
  }
  return marks;
}

function frame() {
  return `<g>
    <path d="M0 0H1000V73H0Z" fill="#907449"/>
    <path d="M0 0H1000V52H0Z" fill="url(#sash)"/>
    <path d="M0 0H1000V8H0ZM0 47H1000V52H0Z" fill="#fffae0"/>
    <path d="M0 52H1000V66H0Z" fill="#c7a671"/>
    <path d="M0 65H1000V69H0Z" fill="#f2d8a9"/>
    ${woodGrain(55, 1000, 48)}
    ${[0, 1000].map((x, i) => `
      <g transform="translate(${x} 0) scale(${i ? -1 : 1} 1)">
        <path d="M0 0 69 72V605H0Z" fill="#9c7947"/>
        <path d="M0 0 52 51V604H0Z" fill="url(#sash)"/>
        <path d="M49 48 56 56V605H49ZM9 8 13 13V603H9Z" fill="#fff8d6"/>
        <path d="M55 55 65 65V605H55Z" fill="${i ? '#d7b983' : '#bc9d6d'}"/>
        <path d="M0 0 69 72" stroke="#9f8256" opacity=".65" stroke-width="2"/>
        <g transform="translate(49 51) rotate(90)">${woodGrain(37, 550, 47)}</g>
      </g>`).join('')}
    <path d="M0 610 67 588H932L1000 612V688H0Z" fill="#b29261"/>
    <path d="M45 605 67 588H932L955 605Z" fill="#dac297"/>
    <path d="M53 600H947L1000 640V658H0V640Z" fill="#f9e7bc"/>
    <path d="M0 640 947 600 1000 640V660H0Z" fill="#fff3cf"/>
    <path d="M0 642 1000 639V652H0Z" fill="#fff8df"/>
    <path d="M0 658H1000V700H0Z" fill="#dbba85"/>
    <path d="M0 654H1000V663H0ZM0 683H1000V687H0Z" fill="#ae8c5a"/>
    <path d="M0 664H1000V670H0ZM0 690H1000V700H0Z" fill="#ebcf9d"/>
    <g transform="translate(0 602)">${woodGrain(42, 972, 47)}</g>
  </g>`;
}

const greens = ['#276951', '#619743', '#36845b', '#145c53', '#92b544', '#43824c', '#307969'];

function leaf(x, y, endX, endY, breadth, color, bend = 1) {
  const w = Math.hypot(endX - x, endY - y);
  const angle = Math.atan2(endY - y, endX - x) * 180 / Math.PI;
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${w / 100} ${bend * breadth / 40})">
    <path d="M0 0C14-16 54-44 100 0 66-2 39 38 0 0Z" fill="${greens[color]}"/>
    <path d="M0 0Q43-12 100 0C71 0 33 34 0 0Z" fill="#173d42" opacity=".24"/>
    <path d="M0 0Q38-12 90-1M36-6Q50 1 54 8M50-6 64-15" fill="none" stroke="#d8e588" stroke-width="1.9" opacity=".7"/>
  </g>`;
}

function daisy(x, y, size, tilt) {
  let petals = '';
  for (let i = 0; i < 9; i++) {
    const theta = (40 * i + random() * 8).toFixed(2);
    const scale = (.75 + random() / 3).toFixed(2);
    petals += `<path transform="rotate(${theta}) scale(1 ${scale})" d="M0-1C-12-13-5-27 1-25 11-27 10-9 0-1Z" fill="${i % 2 ? '#fffae7' : '#fffdf1'}" stroke="#e9dec0" stroke-width=".8"/>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${size} ${size * .88})">
    ${petals}
    <ellipse rx="8" ry="7" fill="#d78226"/>
    <ellipse cx="-1.1" cy="-1.5" rx="6.8" ry="6" fill="#f8bb2d"/>
    <path d="M-5 0 -4-3 -1-4M1-4 4-2" fill="none" stroke="#ffde6d" stroke-width="2.5"/>
  </g>`;
}

function daisyPot() {
  const blooms = [[40, 510, .66, 12], [74, 463, .86, -17], [143, 480, 1, 19], [208, 459, .9, -25], [244, 510, .74, 32], [176, 524, .74, 4], [115, 525, .59, 8]];
  let stems = '';
  for (const [i, [x, y]] of blooms.entries()) {
    const bend = (x - 144) * .45;
    stems += `<path d="M144 563Q${144 + bend} ${y} ${x} ${y}" fill="none" stroke="${greens[i]}" stroke-width="4"/>`;
    const sx = 144 + (x - 144) * .65;
    const sy = y + (563 - y) * .22;
    stems += leaf(sx, sy, sx - 42, sy - (i % 2 ? 18 : 5), 28, (i + 2) % 7, -1);
    stems += leaf(sx + 3, sy + 6, sx + 32, sy - 19, 23, (i + 3) % 7);
  }
  return `<g>
    <ellipse cx="181" cy="634" rx="119" ry="13" fill="#776643" opacity=".36"/>
    <path d="M71 559 90 632Q151 648 207 632L222 559Z" fill="url(#clay)"/>
    <path d="M83 586Q155 596 214 583L222 559H71Z" fill="#8a3c2d" opacity=".51"/>
    <path d="M84 595Q152 607 215 593M86 604Q155 617 212 602" fill="none" stroke="#ffe4b5" stroke-width="4"/>
    <path d="M64 550Q147 561 229 550L227 575Q140 585 65 575Z" fill="url(#clay)"/>
    <ellipse cx="146" cy="550" rx="82" ry="9" fill="#6d492e" stroke="#e0824c" stroke-width="4"/>
    ${stems}
    ${leaf(109, 550, 42, 533, 44, 1, -1)}
    ${leaf(124, 557, 70, 572, 32, 2)}
    ${leaf(194, 548, 264, 537, 29, 5)}
    ${leaf(175, 554, 140, 509, 32, 3)}
    ${leaf(149, 551, 141, 485, 42, 1)}
    ${leaf(190, 543, 215, 502, 32, 2)}
    ${leaf(120, 549, 105, 493, 45, 6)}
    ${leaf(99, 554, 56, 504, 27, 4)}
    ${leaf(191, 549, 234, 571, 37, 0)}
    ${leaf(161, 551, 120, 565, 28, 4, -1)}
    ${leaf(143, 548, 196, 553, 39, 2, -1)}
    ${blooms.map(args => daisy(...args)).join('')}
  </g>`;
}

function greenPot() {
  const branches = [
    [875, 569, 852, 468], [874, 571, 794, 480], [891, 576, 941, 472],
    [872, 570, 773, 541], [882, 561, 950, 508]
  ];
  let plant = '';
  for (const [i, [x, y, x2, y2]] of branches.entries()) {
    const dx = x2 - x;
    const dy = y2 - y;
    plant += `<path d="M${x} ${y}Q${x2} ${(y + y2) / 2} ${x2} ${y2}" fill="none" stroke="#38654b" stroke-width="4"/>`;
    for (let j = 0; j < 5; j++) {
      const p = .22 + j * .16;
      const sx = x + dx * (2 * p - p * p);
      const sy = y + dy * p;
      const flip = j % 2 ? 1 : -1;
      const run = (j === 4 ? 26 : 41) * flip;
      plant += leaf(sx, sy, sx + dx * .14 + run, sy + dy * .18 - j * 3 + (random() - .5) * 16, 32 - j, (i * 2 + j + 1) % 7, flip);
    }
  }
  return `<g>
    <ellipse cx="898" cy="633" rx="109" ry="12" fill="#8b683c" opacity=".37"/>
    <path d="M819 559Q804 585 825 631 878 646 929 631 950 582 933 559Z" fill="url(#ceramic)"/>
    <path d="M816 580Q864 597 938 580M819 610Q863 624 934 610" fill="none" stroke="#f6e7b6" stroke-width="4"/>
    <path d="M814 595Q819 584 828 596T845 599 862 601 879 601 896 601 913 598 930 596 940 592" stroke="#f5e7b9" stroke-width="3" fill="none"/>
    <ellipse cx="876" cy="560" rx="57" ry="8" fill="#4b3928" stroke="#326289" stroke-width="6"/>
    ${plant}
    ${leaf(872, 562, 802, 576, 43, 6)}
    ${leaf(865, 557, 916, 572, 32, 1, -1)}
    ${leaf(872, 558, 881, 505, 42, 4)}
    ${leaf(884, 550, 833, 532, 39, 2)}
    ${leaf(861, 558, 835, 575, 19, 0)}
  </g>`;
}

function drawWindow() {
  byId('scene').innerHTML = `<defs>${gradients}${curtain}</defs>
    <g aria-hidden="true">${pane()}${frame()}</g>
    <use href="#piece" aria-hidden="true" pointer-events="none" opacity=".15" transform="translate(3.5 6)" filter="url(#lift)"/>
    <g id="piece"></g>
    <g aria-hidden="true">${daisyPot()}${greenPot()}</g>`;
  paperGrain();
}


const placeText = ([color, head, string], index) =>
  `${index + 1}번  ${color}  /  머리 ${head}  /  끈 ${string}cm`;

function render() {
  const design = selected();
  const { name, length, rings, places, teal, orange, short, long } = design;
  const summary = `${name} · ${length}cm`;
  byId('piece').innerHTML = hangingPiece(design);
  byId('scene').setAttribute('aria-label',
    `${summary}. 길에서 창을 바라보고 왼쪽부터 ${places.map(placeText).join(', ')}`);
  byId('selection').textContent = summary;
  byId('teal-count').textContent = teal;
  byId('orange-count').textContent = orange;
  byId('short-count').textContent = short;
  byId('long-count').textContent = long;
  byId('guide-summary').textContent = `${summary} · 고리 ${rings}개`;
  byId('order').innerHTML = places.map(([color, head, string], i) => `
    <tr><th scope="row">${i + 1}번</th>
      <td><svg class="${fishColor(color)}" viewBox="-40 -24 80 48" aria-hidden="true">
        <use href="#fish" transform="scale(${facing(head)} 1)"/>
      </svg>${color}</td>
      <td>${head}</td><td>${string}cm</td>
    </tr>`).join('');
  byId('announcement').textContent = `${summary}, 청록 ${teal}마리, 주홍 ${orange}마리, 10cm 끈 ${short}개, 20cm 끈 ${long}개.`;
}

function downloadMemo(event) {
  const { name, length, rings, places, teal, orange, short, long } = selected();
  const memo = [
    '헤엄집 · 우산천 물고기 발 조립 메모',
    '',
    `무늬: ${name}`,
    `봉 길이: ${length}cm (고리 ${rings}개)`,
    '보는 쪽: 길에서 창을 바라본 모습',
    '',
    '준비물',
    `물고기(한 마리당 8cm): 청록 ${teal}마리, 주홍 ${orange}마리`,
    `끈: 10cm ${short}개, 20cm ${long}개`,
    '',
    '왼쪽 첫 자리부터 오른쪽 끝까지',
    ...places.map(placeText),
    '',
    '고리마다 끈 하나와 물고기 한 마리를 달아요.',
    '물고기는 양면이니 머리 방향에 맞춰 뒤집어 주세요.',
    ''
  ].join('\r\n');
  const file = new Blob(['\uFEFF', memo], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `헤엄집_${name}_${length}cm_조립메모.txt`;
  event.currentTarget.after(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

drawControls();
drawWindow();
render();
document.querySelector('.choices').addEventListener('change', render);
window.addEventListener('pageshow', event => { if (event.persisted) render(); });
document.querySelectorAll('.download').forEach(button =>
  button.addEventListener('click', downloadMemo));
const guide = document.querySelector('dialog');
byId('how-to').addEventListener('click', () => {
  guide.showModal();
  guide.scrollTop = 0;
});
guide.querySelector('.close').addEventListener('click', () => guide.close());
guide.addEventListener('click', event => {
  if (event.target === guide) guide.close();
});

