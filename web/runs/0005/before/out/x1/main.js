"use strict";

const sizes = new Map([[50, 4], [70, 6], [90, 8]]);
const patterns = [
  { name: "물수제비", repeat: [
    ["청록", "왼쪽", 10], ["주홍", "오른쪽", 20],
    ["주홍", "왼쪽", 20], ["청록", "오른쪽", 10]
  ]},
  { name: "물장구", repeat: [
    ["청록", "오른쪽", 10], ["주홍", "왼쪽", 20],
    ["주홍", "오른쪽", 20], ["청록", "왼쪽", 10]
  ]},
  { name: "윤슬", repeat: [
    ["청록", "왼쪽", 20], ["주홍", "오른쪽", 10],
    ["주홍", "왼쪽", 10], ["청록", "오른쪽", 10]
  ]},
  { name: "여울", repeat: [
    ["주홍", "오른쪽", 10], ["청록", "오른쪽", 20],
    ["청록", "왼쪽", 20], ["청록", "오른쪽", 20]
  ]}
];

const byId = id => document.getElementById(id);
const colorClass = color => color === "청록" ? "teal" : "red";

function miniature([color, direction, length], index) {
  const x = 12.5 + index * 25;
  const turn = direction === "왼쪽" ? 1 : -1;
  return `<g transform="translate(${x} 4)">
    <path d="M0 0v${length * 1.4}" stroke="#73654c" stroke-width="1.7"/>
    <use class="${colorClass(color)}" href="#fish" width="23" height="14" x="-11.5"
      y="${length * 1.4 - 2}" transform="scale(${turn} 1)"/>
  </g>`;
}

function makeOptions(group, entries) {
  byId(group).innerHTML = entries.map(([value, html], i) => `
    <label>
      <input type="radio" name="${group}" value="${value}" ${i === 0 ? "checked" : ""}>
      <span class="option">${html}</span>
    </label>`).join("");
}

makeOptions("sizes", Array.from(sizes, ([cm, count]) => [
  cm, `<strong>${cm}cm</strong> <small>고리 ${count}개</small>`
]));
makeOptions("patterns", patterns.map(({name, repeat}, i) => [
  i, `<svg class="sample" viewBox="0 0 100 49" aria-hidden="true">
    <path d="M3 4H97" stroke="#b08151" stroke-width="3.6" stroke-linecap="round"/>
    ${repeat.map(miniature).join("")}
  </svg><strong>${name}</strong>`
]));

// 작은 천 조각의 색과 바느질 선을 같은 윤곽에 겹친다.
function sewnFish(id, face, fin, lining) {
  const needle = `fill="none" stroke="#fff2d3" stroke-linecap="round"`;
  return `<g id="${id}-sewn">
    <path fill="${fin}" d="M51 19Q73 -1 85 2Q97 5 96 26L80 38ZM53 71Q68 96 86 96Q91 93 92 70Z"/>
    <path ${needle} d="M61 15Q84 -3 90 12M64 83Q82 98 86 88" stroke-width="2" stroke-dasharray="3.5 5"/>
    <path fill="${face}" stroke="${fin}" stroke-width="1.3"
      d="M107 46C126 39 148 15 157 16Q163 19 151 49Q161 76 157 82C146 83 122 62 107 56Z"/>
    <path fill="${fin}" opacity=".7" d="M115 49 157 17Q154 27 135 44L150 50 136 54 157 81Z"/>
    <path ${needle} stroke-width="2.3" stroke-dasharray="4.5 5"
      d="M122 43Q144 26 153 22L146 49 153 75Q139 68 121 55"/>
    <path fill="${face}" stroke="${fin}" stroke-width="1.4" d="${bodyShape}"/>
    <g clip-path="url(#fish-body)">
      <path fill="${lining}" d="M43 7Q68 49 44 92H135V5Z"/>
      <path fill="url(#${id}-fabric)" d="M43 7Q68 49 44 92H135V5Z"/>
      <path fill="url(#satin)" d="M-2 4H141V95H-2Z"/>
      <path ${needle} stroke-width="2.7" d="M45 10Q68 49 46 90"/>
      <path ${needle} stroke-width="1.8" stroke-dasharray="3 5" d="M38 11Q61 48 39 90"/>
      <path fill="none" stroke="${fin}" opacity=".3" stroke-width="7"
        d="M2 58Q55 116 120 56"/>
    </g>
    <path ${needle} stroke-width="2.15" stroke-dasharray="4.4 5.6"
      d="M5 47Q19 14 55 15C89 13 106 33 120 44M119 55C99 77 72 87 44 82Q20 78 9 61"/>
    <path fill="${fin}" d="M53 56Q71 45 87 50Q92 62 79 69Q65 74 53 56"/>
    <path fill="${face}" d="M52 54Q70 42 88 47Q84 66 77 66Q63 66 52 54"/>
    <path ${needle} stroke-width="1.9" d="M62 54 77 51M63 57 75 59"/>
    <circle cx="28" cy="42" r="10.8" fill="#fff9de"/>
    <circle cx="26.5" cy="42" r="7.2" fill="#14232c"/>
    <circle cx="24" cy="39.4" r="2.4" fill="white"/>
    <ellipse cx="35.5" cy="58" rx="6.2" ry="4" fill="#ffae86" opacity=".85"/>
    <path fill="none" stroke="#162b31" stroke-width="2.9" stroke-linecap="round" d="M2 54q7 8 15-.3"/>
  </g>`;
}

const bodyShape = "M1 51C6 29 29 9 58 10C89 10 106 25 125 42L125 57C109 74 84 91 53 88C22 85 1 66 1 51Z";
const cloth = `
  <clipPath id="fish-body"><path d="${bodyShape}"/></clipPath>
  <linearGradient id="satin" x2=".2" y2="1">
    <stop stop-color="#ffefb8" stop-opacity=".27"/>
    <stop offset=".32" stop-color="#fffbe4" stop-opacity=".02"/>
    <stop offset=".66" stop-color="#ffefce" stop-opacity="0"/>
    <stop offset="1" stop-color="#0b2234" stop-opacity=".27"/>
  </linearGradient>
  <pattern id="teal-fabric" width="28" height="24" patternUnits="userSpaceOnUse">
    <path d="M-14 0Q0 23 14 0Q28 23 42 0M0 12Q14 35 28 12"
      fill="none" stroke="#a6f0d7" stroke-width="2.5"/>
    <g fill="#edfad9"><circle cx="14" cy="16" r="2"/><circle cy="4" r="2"/><circle cx="28" cy="4" r="2"/></g>
  </pattern>
  <pattern id="red-fabric" width="23" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(15)">
    <g fill="#ffefcc">
      <circle cx="6" cy="6.5" r="3.8"/><circle cx="17" cy="19.5" r="3.8"/>
    </g>
  </pattern>
  ${sewnFish("teal", "#008a87", "#005955", "#069e9a")}
  ${sewnFish("red", "#f95332", "#b63a22", "#fe7346")}`;

const hardware = `
  <linearGradient id="oak" x2="0" y2="1">
    <stop stop-color="#ffc57b"/><stop offset=".15" stop-color="#f8d497"/>
    <stop offset=".45" stop-color="#db9553"/><stop offset=".76" stop-color="#bd6a30"/>
    <stop offset="1" stop-color="#8b4c27"/>
  </linearGradient>
  <linearGradient id="brass">
    <stop stop-color="#965726"/><stop offset=".25" stop-color="#f1bf72"/>
    <stop offset=".44" stop-color="#fff2cd"/><stop offset=".65" stop-color="#ebb567"/>
    <stop offset="1" stop-color="#94511d"/>
  </linearGradient>
  <pattern id="grain-lines" width="256" height="25" patternUnits="userSpaceOnUse">
    <path fill="none" stroke="#733921" stroke-linecap="round" stroke-width=".85" opacity=".55"
      d="M-4 10q29 1 60-2M138 8l35 2M200 10h60M10 18q98 3 118-1 33-7 50 0t51 0M65 12q18-4 50 0M96 20 40 21M182 14l54-1"/>
    <ellipse cx="153" cy="17.5" rx="10" ry="1.4" fill="#682f10" opacity=".45"/>
    <path d="M22 6q25-3 116-1M168 5l61 1M16 13l23 .3" stroke="#fff3bf" stroke-width="1.7" opacity=".68"/>
  </pattern>
  <g id="loop" fill="none" stroke-linecap="round">
    <path d="M-1-10c-3 3-3 25 1 29 6 5 8-2 8-6" stroke="#703b18" stroke-width="8.5"/>
    <path d="M-1-10c-3 3-3 25 1 29 5 5 8-2 8-6" stroke="url(#brass)" stroke-width="6.5"/>
    <path d="M-4 3q0-6 1-10" stroke="#fff3b3" stroke-width="2"/>
    <ellipse cx="2" cy="24" rx="4" ry="5" stroke="#85471f" stroke-width="2.8"/>
  </g>`;

function rodDrawing(cm, slots) {
  // 봉마다 화면 배율을 바꾼다. 한 화면에서 물고기, 끈, 봉은 모두 같은 축척이다.
  const width = { 50: 692, 70: 746, 90: 796 }[cm];
  const unit = width / cm;
  const x0 = (900 - width) / 2;
  const step = 10 * unit;
  const positions = slots.map((_, i) => 450 + (i - (slots.length - 1) / 2) * step);
  const ends = [x0 + 22, 900 - x0 - 22];
  return `<svg class="school" viewBox="0 0 900 ${54 + unit * 25}" xmlns="http://www.w3.org/2000/svg">
    <defs>${cloth}${hardware}</defs>
    <g transform="translate(0 15)">
      ${ends.map(x => `<g transform="translate(${x} 0)">
        <path d="M0 1V-500" stroke="#835731" stroke-width="7"/>
        <path d="M0 1V-500" stroke="#eed8a9" stroke-width="5.4"/>
        <path d="M0 1V-500" stroke="#c19866" stroke-width="5.4" stroke-dasharray="2 4"/>
        </g>`).join("")}
      <rect x="${x0 + 1}" y="-6" width="${width}" height="22" rx="8" fill="#214c6a" opacity=".16"/>
      <rect x="${x0}" y="-11" width="${width}" height="22" rx="8"
        fill="url(#oak)" stroke="#99592c" stroke-width="1.6"/>
      <rect x="${x0}" y="-11" width="${width}" height="22" rx="8" fill="url(#grain-lines)"/>
      ${ends.map(x => `<g transform="translate(${x} 0)">
        <path d="M-6-10 0-19 6-10" fill="none" stroke="#a87543" stroke-width="5"/>
        ${[-5.8, 0, 5.8].map(n => `<rect x="${n - 3}" y="-13" width="6.6" height="26"
          rx="3.3" fill="#edd2a0" stroke="#996b3d" stroke-width="1.3"/>`).join("")}
        <rect x="-5" y="-25" width="10" height="9" rx="2" fill="#e7c997" stroke="#98613b" stroke-width="1.6"/>
        <path d="M-5-20.5h10" stroke="#ac7645" stroke-width="1.8"/>
      </g>`).join("")}
      ${slots.map(([color, direction, length], i) => {
        const h = unit * length;
        const scale = 8 * unit / 160;
        const side = direction === "왼쪽" ? 1 : -1;
        return `<g transform="translate(${positions[i]} 0)">
          <use href="#loop" x="-1.8"/>
          <g transform="translate(0 29)">
            <g class="floating" style="animation-delay:${i * .035}s">
              <path d="M0-4V${h}" stroke="#674827" stroke-width="3.8"/>
              <path d="M0-3V${h}" stroke="#f0c589" stroke-width="1.9" stroke-dasharray="3.5 1.5"/>
              <rect x="-3.5" y="-3" width="7" height="9.5" rx="2" fill="#b4814b" stroke="#683916"/>
              <path d="M-3 0h6M-3 3h6" stroke="#ffdfaa" stroke-width="1.5"/>
              <ellipse cy="${h - 1}" rx="4" ry="6" fill="none" stroke="#80502b" stroke-width="2.7"/>
              <g transform="translate(0 ${h}) scale(${side * scale} ${scale}) translate(-80 0)">
                <path d="${bodyShape}M116 45 157 17 151 49 157 82 110 54Z"
                  transform="translate(1 6)" fill="#1a3f59" opacity=".17"/>
                <use href="#${colorClass(color)}-sewn"/>
              </g>
            </g>
          </g>
        </g>`;
      }).join("")}
    </g>
  </svg>`;
}

// 유리의 구름과 집 안의 옅은 커튼 위에 창틀과 화분을 포갠다.
const glass = `
  <svg viewBox="0 0 900 800" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sky" x2=".25" y2="1">
        <stop stop-color="#73bae7"/><stop offset=".44" stop-color="#99d6f6"/>
        <stop offset="1" stop-color="#d6f4fb"/>
      </linearGradient>
      <linearGradient id="cloud" x2="0" y2="1">
        <stop stop-color="#fffefa"/><stop offset=".6" stop-color="#f8fcfa" stop-opacity=".76"/>
        <stop offset="1" stop-color="#d8f0f7" stop-opacity=".44"/>
      </linearGradient>
      <linearGradient id="drape">
        <stop stop-color="#f6fcfb"/><stop offset=".24" stop-color="#d3e9f3"/>
        <stop offset=".44" stop-color="#fffef4"/><stop offset=".66" stop-color="#daecf1"/>
        <stop offset=".95" stop-color="#fffefa"/>
      </linearGradient>
      <g id="curtain">
        <path fill="#6d9db6" opacity=".13" d="M42 25H235Q171 207 104 438L156 732H42Z"/>
        <path fill="url(#drape)" opacity=".91" d="M42 25H217Q172 211 96 438L139 732H42Z"/>
        <path fill="#fffdf4" opacity=".51" d="M73 25H133Q96 203 82 438L94 732H65Z"/>
        <g fill="none" stroke="#99c2ce" opacity=".61">
          <path d="M198 30Q158 237 92 434L121 732" stroke-width="2.2"/>
          <path d="M190 30Q151 237 89 434L115 732" stroke-width="1.6" stroke-dasharray="6 6"/>
          <path d="M127 30Q97 241 78 434L92 732M70 32V430" stroke-width="4"/>
        </g>
        <path d="M114 19Q98 121 90 217M172 18Q157 113 141 167" stroke="white" stroke-width="6" fill="none" opacity=".75"/>
        <path d="M50 404Q73 416 102 409L97 441Q74 447 50 439Z" fill="#73adb3"/>
        <path d="M53 414Q80 422 101 417M53 430Q80 438 98 432" stroke="#d8eee4" stroke-width="3" fill="none"/>
      </g>
      <g id="frame">
        <path d="M0 0H63V739H0Z" fill="#fff3d9"/>
        <path d="M0 0H17V744H0Z" fill="#c0d6ce"/>
        <path d="M17 0H24V744H17Z" fill="#92b3b9"/>
        <path d="M25 0H34V739H25Z" fill="#fffcee"/>
        <path d="M54 0H67V739H54Z" fill="#e6d8b7"/>
        <path d="M60 0H70V739H60Z" fill="#d9c6a1"/>
        <path d="M50 0V735M26 0V735" stroke="#af9c78" stroke-width="1.5" opacity=".68"/>
        <path d="M70 53 85 65 83 730H70Z" fill="#7e8b91" opacity=".32"/>
      </g>
    </defs>
    <path fill="url(#sky)" d="M0 0H900V800H0Z"/>
    <path fill="url(#cloud)" opacity=".93"
      d="M53 224Q72 184 127 200C147 160 194 160 218 196Q247 196 262 218Q303 207 318 229L390 237Q349 250 216 254L51 277Z"/>
    <path fill="url(#cloud)" opacity=".81"
      d="M904 228Q862 180 814 218C749 191 733 247 720 276Q691 255 663 295Q639 287 617 306L554 317Q653 347 882 299Z"/>
    <path fill="#f4fbfb" opacity=".67"
      d="M124 277Q266 258 310 267L183 286ZM596 344Q719 325 723 333L649 350ZM441 113Q477 94 618 105ZM263 97Q339 81 385 85Z"/>
    <path fill="url(#cloud)"
      d="M32 546Q60 490 115 499Q138 448 185 483Q219 474 243 511Q272 496 293 540Q338 523 367 568Q379 553 411 573Q455 554 511 602Q556 598 572 566Q587 551 616 555Q628 531 655 534Q679 487 738 506Q764 465 804 497Q872 463 899 535V795H45Z"/>
    <path d="M42 617Q96 554 161 574Q199 539 232 576Q257 554 295 601Q360 585 392 628Q440 619 446 637Q525 602 554 619Q596 585 635 615Q696 554 730 584Q797 543 848 591L848 745H43Z" fill="#eaf8f8" opacity=".64"/>
    <use href="#curtain"/>
    <use href="#curtain" transform="translate(900) scale(-1 1)"/>
    <g fill="#fffef7">
      <path d="M335 21H440L72 611V438ZM471 21H496L73 695V658ZM768 23H832L397 742H311Z" opacity=".15"/>
      <path d="M835 307V389L614 735H556ZM65 289V234L206 23H238Z" opacity=".21"/>
    </g>
    <use href="#frame"/>
    <use href="#frame" transform="translate(900) scale(-1 1)"/>
    <path d="M0 0H900V57H0Z" fill="#fff4dc"/>
    <path d="M0 0H900V10H0Z" fill="#e7d6b5"/>
    <path d="M0 15H900V22H0Z" fill="#fffef4"/>
    <path d="M56 42H844V56H56Z" fill="#dbc7a5"/>
    <path d="M70 55H830V70H70Z" fill="#516171" opacity=".16"/>
    <path d="M0 0 68 56M900 0 832 56M53 42H847" stroke="#ac9978" stroke-width="1.6" fill="none" opacity=".73"/>
    <path d="M0 734 70 713H830L900 734V800H0Z" fill="#ddccb2"/>
    <path d="M0 754 65 725H836L900 754V800H0Z" fill="#fff5dc"/>
    <path d="M0 754H900V768H0Z" fill="#fffef3"/>
    <path d="M0 768H900V800H0Z" fill="#ead5b2"/>
    <path d="M0 775H900V787H0Z" fill="#fff0d2"/>
    <path d="M0 781H900" stroke="#d4bc95" stroke-width="3"/>
    <path fill="#806c4f" opacity=".24" d="M0 727 222 734 396 750 347 755 0 754ZM697 746 900 727V751Z"/>
  </svg>`;

const greens = [
  ["#286b58", "#225846", "#92ac70"], ["#5d985e", "#357b50", "#b7ca76"],
  ["#97bb62", "#71a559", "#d5d87a"], ["#38816a", "#2b715e", "#89be83"],
  ["#81ad5d", "#599252", "#cbd67e"]
];

function leaf(x, y, angle, size, shade, width = 1) {
  const [sun, dark, vein] = greens[shade];
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${width * size} ${size})">
    <path d="M0 1C-30-12-30-55 2-88C31-60 36-17 0 1Z" fill="${sun}"/>
    <path d="M0 1Q6-40 2-88C31-60 36-17 0 1Z" fill="${dark}"/>
    <path d="M-2 3Q6-22 2-74M2-30Q-9-38-12-49M3-48 12-59" stroke="${vein}"
      stroke-width="2" fill="none" stroke-linecap="round"/>
  </g>`;
}

function flower(x, y, scale, petals, fill, center) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    ${Array.from({length: petals}, (_, i) => `<path transform="rotate(${i * 360 / petals})"
      fill="${fill}" d="M0 3C-6-.4-16-14-9-22Q-2-27 4-24Q11-23 9-13T0 3Z"/>`).join("")}
    <circle r="8" fill="${center}"/><circle cx="-2" cy="-2" r="4" fill="#ffda61"/>
  </g>`;
}

function garden() {
  const branch = `fill="none" stroke="#417755" stroke-linecap="round"`;
  const left = [
    [113,649,-79,1.1,0], [136,643,38,1.4,1], [151,590,23,.75,2],
    [137,607,-49,1,1], [94,586,-67,1.18,2], [82,540,14,.8,1],
    [207,618,66,.78,2], [123,652,77,1.3,3], [179,654,87,.79,4],
    [130,630,-140,1.23,3], [149,622,-117,1.12,4], [125,625,-32,.77,2],
    [36,626,-52,.81,1], [70,678,-138,.78,2], [60,670,153,.83,0]
  ];
  const right = [
    [878,765,36,1.56,0], [863,705,-44,1.3,4], [828,696,67,1.25,1],
    [824,621,16,.73,1], [799,595,-45,.85,2], [825,680,-91,1.06,2],
    [859,784,-64,1.81,3], [812,756,-91,1.35,1], [750,738,-43,.78,1],
    [727,738,-77,.74,2], [882,620,-22,1,0], [896,630,40,1.3,3],
    [898,664,-68,.94,2], [844,813,-96,1.45,4], [865,794,-32,1.26,2],
    [893,789,-62,1.3,1], [885,747,32,1.15,0], [783,815,-67,1.05,3],
    [762,800,-104,1.04,1], [690,795,-65,.98,2], [637,795,-85,.69,3]
  ];
  const climbing = [
    [896,4,-102,1.3,0], [847,14,-67,1.05,1], [796,10,-110,.88,2],
    [766,21,-60,.69,1], [722,7,-100,.76,4], [690,10,-71,.62,1],
    [661,12,-116,.57,2], [808,33,-143,.69,3], [809,34,-190,.66,4],
    [900,43,-119,1.14,3], [852,136,147,.72,1], [866,154,-157,.76,2],
    [870,186,121,.87,1], [876,230,158,.82,2], [881,246,-150,.56,3]
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="pot">
        <stop stop-color="#d2e3dc"/><stop offset=".38" stop-color="#fffdf4"/>
        <stop offset="1" stop-color="#a6bcc1"/>
      </linearGradient>
    </defs>
    <svg viewBox="0 0 900 800" preserveAspectRatio="xMinYMax meet">
    <g class="plant-left" transform="translate(-27 123) scale(.84)">
    <g ${branch}>
      <path d="M143 673Q173 605 146 528M123 671Q98 571 65 506M167 666Q186 612 228 584M116 649Q99 615 43 583" stroke-width="5"/>
      <path d="M138 628Q31 601 59 711M78 629Q26 629 3 671" stroke-width="4"/>
    </g>
    ${left.slice(0,9).map(l => leaf(...l)).join("")}
    <ellipse cx="169" cy="742" rx="108" ry="11" fill="#957c52" opacity=".35"/>
    <path d="M73 627H218L201 733Q153 753 91 734Z" fill="url(#pot)"/>
    <path d="M78 659Q138 678 214 660L211 679Q144 693 81 678ZM87 710Q153 727 205 709L203 719Q147 737 89 718Z" fill="#346b9c"/>
    <path d="M71 621Q135 611 221 621L220 645Q150 660 71 644Z" fill="#225481"/>
    <path d="M73 623Q136 636 219 623" fill="none" stroke="#517faa" stroke-width="7"/>
    ${left.slice(9).map(l => leaf(...l)).join("")}
    ${flower(65,515,.87,5,"#fd7047","#ec9924")}
    ${flower(141,531,1.25,5,"#ed4e30","#ffa52c")}
    ${flower(121,504,.73,6,"#ff7851","#fdb22b")}
    ${flower(39,583,1.02,6,"#ed5239","#c7481e")}
    ${flower(232,576,.76,5,"#ff7141","#cc3928")}
    ${flower(195,595,.92,5,"#e75638","#fe973a")}
    </g>
    </svg>
    <svg viewBox="0 0 900 800" preserveAspectRatio="xMaxYMax meet">
    <g transform="translate(93 71) scale(.92)">
    <g ${branch}>
      <path d="M920 808Q749 731 614 803M901 776Q761 722 723 711M882 819Q764 721 828 550M902 721Q855 671 900 488" stroke-width="5"/>
      <path d="M817 681Q792 625 790 578M796 764Q765 724 703 730" stroke-width="3.5"/>
    </g>
    ${right.map(l => leaf(...l)).join("")}
    ${flower(718,711,.8,8,"#fffdf0","#fcaa30")}
    ${flower(867,658,.93,8,"#fffef2","#f6a424")}
    ${flower(787,603,.64,8,"#fffce8","#ef9f02")}
    ${flower(756,779,.88,8,"#fffef2","#f6a424")}
    </g>
    </svg>
    <svg viewBox="0 0 900 800" preserveAspectRatio="xMaxYMin meet">
    <path d="M925-11Q853 21 769 12T642 17M840 1Q798 7 803 39M916-12Q842 92 878 253"
      ${branch} stroke-width="5"/>
    ${climbing.map(l => leaf(...l)).join("")}
    </svg>
  </svg>`;
}

function paperTexture() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 180;
  const ctx = tile.getContext("2d");
  const noise = ctx.createImageData(180, 180);
  let value = 15663;
  for (let i = 0; i < noise.data.length; i += 4) {
    value = (value * 16807) % 2147483647;
    noise.data[i] = noise.data[i+1] = noise.data[i+2] = 117 + (value % 139);
    noise.data[i+3] = 155;
  }
  ctx.putImageData(noise, 0, 0);
  return `url(${tile.toDataURL()})`;
}

const artwork = byId("landscape");
artwork.style.setProperty("--grain", paperTexture());
artwork.innerHTML = glass + garden();

function materialIcon(color) {
  return `<svg class="material-icon ${color}" viewBox="0 0 40 28" aria-hidden="true">
    <use href="#${color === "cord" ? "string" : "fish"}"/>
  </svg>`;
}

function assemblyFish(color, side) {
  const turn = side === "오른쪽" ? ' transform="translate(160) scale(-1 1)"' : "";
  return `<svg viewBox="0 0 160 96" aria-hidden="true">
    <use href="#${colorClass(color)}-sewn"${turn}/>
  </svg>`;
}

function arrangement(cm, pattern) {
  const {name, repeat} = patterns[pattern];
  const slots = Array.from({length: sizes.get(cm)}, (_, i) => repeat[i % repeat.length]);
  const count = (field, value) => slots.filter(item => item[field] === value).length;
  const items = [
    ["teal", "청록", count(0, "청록") + "마리"],
    ["red", "주홍", count(0, "주홍") + "마리"],
    ["cord", "10cm", count(2, 10) + "개"],
    ["cord", "20cm", count(2, 20) + "개"]
  ];
  const steps = slots.map(([color, side, length], i) =>
    `${i+1}번  ${color} / 머리 ${side} / 끈 ${length}cm`);
  return {cm, name, slots, items, steps};
}

function memo({cm, name, slots, items, steps}) {
  const totals = items.map(([, label, total]) => `${label} ${total}`);
  return [
    "헤엄집 · 우산천 물고기 발 조립 메모",
    "",
    `무늬  ${name}`,
    `봉 길이  ${cm}cm (고리 ${slots.length}개)`,
    "",
    "[준비물]",
    `봉  ${cm}cm 1개`,
    `물고기 (한 마리 8cm)  ${totals[0]} / ${totals[1]}`,
    `완성된 끈  ${totals[2]} / ${totals[3]}`,
    "",
    "[조립 순서]",
    "길에서 창을 바라볼 때 맨 왼쪽부터 오른쪽 끝까지 달아요.",
    "고리마다 끈 하나로 물고기 한 마리를 달고, 머리 방향에 맞게 뒤집어 주세요.",
    "",
    ...steps,
    ""
  ].join("\r\n");
}

function render() {
  const selected = name => Number(document.querySelector(`[name="${name}"]:checked`).value);
  const design = arrangement(selected("sizes"), selected("patterns"));
  const {cm, name, slots, items, steps} = design;
  const summary = `${name} · ${cm}cm · 고리 ${slots.length}개`;
  const drawing = rodDrawing(cm, slots);
  artwork.querySelector(".school")?.remove();
  artwork.insertAdjacentHTML("beforeend", drawing);
  byId("description").textContent = `${summary}. 왼쪽부터 ${steps.join(". ")}.`;
  byId("supplies").innerHTML = items.map(([kind, label, count]) => `
    <div>
      <dt>${materialIcon(kind)}${label}${kind === "cord" ? " 끈" : ""}</dt><dd>${count}</dd>
    </div>`).join("");
  byId("preview-title").textContent = summary;
  byId("assembly").innerHTML = slots.map(([color, side, length], i) => `
    <li><strong>${i+1}번</strong>${assemblyFish(color, side)}
    <span>${color}</span><span>머리 ${side}</span><span>끈 ${length}cm</span></li>`).join("");
  const save = byId("save");
  if (save.href) URL.revokeObjectURL(save.href);
  const blob = new Blob(["\uFEFF", memo(design)], {type:"text/plain;charset=utf-8"});
  save.href = URL.createObjectURL(blob);
  save.download = `헤엄집_${name}_${cm}cm_조립메모.txt`;
  byId("status").textContent = `${summary}. 준비물 ${items.map(([kind, label, count]) =>
    `${label} ${kind === "cord" ? "끈" : "물고기"} ${count}`).join(", ")}.`;
}

for (const button of document.querySelectorAll("[aria-controls]")) {
  const modal = byId(button.getAttribute("aria-controls"));
  button.addEventListener("click", () => {
    if (modal.id === "preview") byId("detail").append(artwork);
    modal.showModal();
    modal.scrollTop = 0;
  });
  modal.querySelector("button").addEventListener("click", () => modal.close());
  modal.addEventListener("click", event => {
    if (event.target !== modal) return;
    const {left, right, top, bottom} = modal.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right ||
        event.clientY < top || event.clientY > bottom) modal.close();
  });
  if (modal.id === "preview") modal.addEventListener("close", () => {
    document.querySelector(".window").prepend(artwork);
  });
}

document.querySelector(".choices").addEventListener("change", render);
render();

