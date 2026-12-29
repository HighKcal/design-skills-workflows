"use strict";

const one = (selector) => document.querySelector(selector);
const symbol = (id, x, y, width, height) =>
  `<use href="#${id}" x="${x}" y="${y}" width="${width}" height="${height}"/>`;
const place = (id, transform) => `<use href="#${id}" transform="${transform}"/>`;
const stars = (points) => points.map(([x,y,s]) => symbol("glint", x, y, s, s * 1.4)).join("");
const icon = (name) => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;

// Deterministic pinpricks of light on a painted mountainside.
let seed = 818;
function scatter(n, x, y, width, height, scale = 1) {
  function pick() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  return Array.from({length:n}, () => {
    const r = (pick() * 1.45 + .45) * scale;
    return `<circle cx="${(x + pick() * width).toFixed(1)}" cy="${(y + pick() * height).toFixed(1)}" r="${r.toFixed(1)}" opacity="${(.28 + pick() * .7).toFixed(2)}"/>`;
  }).join("");
}
const houses = (points) => points.map(([x,y,s]) => `<g transform="translate(${x},${y}) scale(${s})">
  <path fill="#14244b" d="M-5 3 21-12 44 4 39 4 39 25 0 25 0 3Z"/>
  <path fill="#ffcb67" d="M5 7h7v7H5Zm10 0h5v7h-5Zm15 0h4v6h-4Z"/>
</g>`).join("");
one("#sky").innerHTML = `<svg viewBox="0 0 1600 800" preserveAspectRatio="none">
  <defs>
    <linearGradient id="dusk" x2="0" y2="1">
      <stop stop-color="#101d46"/><stop offset=".45" stop-color="#192f62"/>
      <stop offset=".77" stop-color="#32598c"/><stop offset=".97" stop-color="#cf9384"/>
    </linearGradient>
    <g id="tree"><path d="M0 0-7-14-4-17-17-50-14-53-9-80-6-81 0-108 8-74 7-71 16-37 13-36 8-17 5-18 5 0Z"/></g>
  </defs>
  <path fill="url(#dusk)" d="M0 0h1600v800H0Z"/>
  <g class="pinpricks" fill="#ffeba2">${scatter(154,0,0,1600,575)}
    ${stars([[59,262,12],[374,99,9],[627,166,16],[688,473,11],[60,501,8],[1320,161,12],[1523,245,15],[918,89,9],[927,523,10],[464,520,9]])}
  </g>
  <path d="M0 485 50 496 99 526 160 533 205 559 311 580 349 600 392 594 438 574 506 576 542 563 582 565 660 514 698 525 740 523 800 563 856 544 912 600 998 580 1084 563 1154 614 1257 580 1296 568 1389 480 1461 489 1570 414 1600 421V800H0Z" fill="#294675"/>
  <path d="M0 546 41 564 121 603 184 606 246 635 379 633 457 617 515 598 602 586 709 603 810 571 852 595 929 612 1095 559 1239 633 1320 578 1395 540 1445 552 1517 518 1580 496 1600 491V800H0Z" fill="#203762"/>
  ${houses([[0,596,.96],[49,610,.8],[113,637,.5],[545,647,.76],[590,655,.68],[631,637,1.15],[691,655,.63],[1450,621,.74],[1521,585,.92],[1570,573,.9]])}
  <path d="M0 611 78 633 120 641 219 665 358 679 424 663 516 654 589 670 662 660 805 654 1121 662 1399 651 1459 626 1512 612 1576 589 1600 570V800H0Z" fill="#14244b"/>
  <g fill="#101c3d">
    ${[[0,707,1.4],[29,686,.96],[55,683,.65],[128,715,.44],[477,721,.35],[506,719,.6],[527,706,.45],[695,694,.61],[728,698,.83],[1408,673,1],[1438,682,.86],[1505,694,1.4],[1540,676,1],[1563,667,1.6],[1592,663,1.94]].map(([x,y,s]) => place("tree",`translate(${x} ${y}) scale(${s})`)).join("")}
    <path d="M0 638 Q263 746 472 691T948 715L1397 658 1600 620V800H0Z"/>
  </g>
  <g fill="#ffdc8f">${scatter(32,0,656,800,109,1.3)}${scatter(20,1360,624,240,118,1.3)}</g>
</svg>`;

// The sheet, lamps and foreground share the same coordinate system on every screen.
one("#stage").innerHTML = `<svg viewBox="0 0 800 700" class="scene">
  <defs>
    <path id="sheet" d="M105 115Q403 217 711 94C712 173 737 243 727 302Q718 349 733 398T737 503Q734 553 749 576C701 571 670 606 618 595 571 588 543 598 506 613 456 629 409 605 372 608Q303 625 208 602T87 605Q108 547 95 468C82 389 123 328 110 276Q94 221 105 115Z"/>
    <clipPath id="sheet-clip"><use href="#sheet"/></clipPath>
    <linearGradient id="wood" x2="1" y2="0"><stop stop-color="#141830"/><stop offset=".7" stop-color="#352035"/><stop offset="1" stop-color="#a45636"/></linearGradient>
    <g id="youth">
      <path d="M-24 27Q-33 3-15-11q23-17 39 2c7 11 6 22 4 32Q26 36 14 38L13 47Q27 48 33 62L47 118H-42L-31 66Q-28 56-9 50L-10 39Z"/>
      <path d="M-28 20Q-37-19-5-18 13-34 22-24L12-19Q36-20 33 2L29-3Q17 17-28 20Z"/>
    </g>
    <g id="parent">
      <path d="M-31 17C-42-2-34-29-15-33-3-43 26-29 32-13L30-15Q41 1 31 20L25 32 15 37 17 53Q46 56 58 81L68 177H-73L-59 73Q-51 56-17 52L-17 36Z"/>
      <path d="M-35-1Q-49-23-26-33L-35-37-17-37Q-13-42-16-46-1-45 3-41T20-38L15-35 23-35Q44-23 33-4Z"/>
    </g>
    <g id="grass">
      <path d="M0 100Q-8 44-57 31q36 1 51 25-3-32-22-50 18 4 28 29-5-25 7-53 8 62 9 63Q31 1 63-3 19 36 24 66q19-28 47-24-26 14-29 57Z"/>
      <path d="M8 104Q1-8-45-43 0-22 14 86L42-41 22 100Z"/>
      <path d="M-42-36q-19-3-30-36 26 4 30 36ZM40-24q-7-31 15-53 1 29-15 53Z"/>
    </g>
  </defs>
  <g fill="#ffdd78">
    <circle cx="576" cy="50" r="79" fill="url(#halo)" opacity=".43"/>
    <path d="M582 21a32 32 0 1 0 29 45Q570 68 582 21Z"/>
    ${stars([[521,39,8],[611,24,13],[700,32,6],[150,51,12],[245,90,7],[407,88,10],[756,253,11],[30,380,12],[66,234,7]])}
  </g>
  <ellipse cx="420" cy="360" rx="441" ry="368" fill="url(#halo)" opacity=".72"/>
  <path fill="url(#wood)" d="M50 65 71 62 94 696 66 694Z"/>
  <path fill="#a76d48" d="M47 65 69 60 75 64 53 70Z"/>
  <path d="M73 112 37 443-19 641M709 84Q821 41 1100-53M57 96C250 175 498 192 711 89" fill="none" stroke="#11162c" stroke-width="4.7"/>
  <path d="M59 99Q304 179 518 144T840 42" fill="none" stroke="#ef9a47" stroke-width="1.5"/>
  <g stroke="#9f6543" stroke-width="3.7" fill="none" stroke-linecap="round"><path d="M50 90 73 94M50 97 74 101M49 104 73 106M54 108 71 89"/></g>
  <use href="#sheet" fill="url(#linen)"/>
  <g clip-path="url(#sheet-clip)">
    <ellipse cx="408" cy="376" rx="353" ry="277" fill="url(#light)"/>
    <path fill="#a44723" opacity=".26" d="M95 114q59 49 28 251-10-120-28-251Zm6 386Q147 414 137 290q31 123-36 210Zm49-387 23 93L203 154ZM707 99 691 266Q684 142 707 99ZM720 264q-59 159-15 290L737 479ZM626 126 599 249 646 140ZM392 151q10 63 47 76l-20-74Z"/>
    <path d="M110 118 163 194 132 125M691 98 633 165 659 118M622 118 586 222 609 123M218 149 159 261 191 150M720 470 691 578 738 512" fill="#fff7be" opacity=".42"/>
    <path fill="none" stroke="#b3532c" opacity=".47" stroke-width="2" d="M99 128Q405 232 719 107M122 125Q111 221 124 276C137 328 96 389 109 468Q122 547 101 605M700 91C701 173 726 243 716 302Q707 349 722 398T726 503Q723 553 738 576"/>
    <g fill="#ac5327" opacity=".42">${scatter(194,92,110,643,496,.57)}</g>
    <g fill="#995325" opacity=".72">${stars([[159,283,14],[263,385,12],[498,231,20],[534,319,13],[657,295,15],[583,450,12],[178,478,15],[351,553,13]])}</g>
    <g fill="none" stroke="#352034" stroke-width="3" opacity=".8">
      <circle cx="194" cy="347" r="11"/><circle cx="210" cy="315" r="5"/><circle cx="175" cy="320" r="4"/>
      <circle cx="532" cy="264" r="8"/><circle cx="572" cy="253" r="4"/><circle cx="562" cy="229" r="4"/>
    </g>
    <g fill="#252034">
      ${symbol("fish",586,413,45,23)}${symbol("fish",610,443,38,19)}${symbol("fish",627,393,31,16)}
      <g transform="translate(226 238) scale(-.86 .86) rotate(-16)">
        ${symbol("fish",0,0,52,26)}${symbol("fish",47,-12,29,15)}
      </g>
    </g>
    <g style="--shine:#ffe6a1;--shade:#15182d">${place("whale-body","translate(167 209) rotate(-9 235 166) scale(1.02)")}</g>
    <path d="M92 533Q163 502 257 555T446 557Q589 506 646 531T764 520V649H82Z" fill="#ab5c35" opacity=".67"/>
    <g fill="#503039">
      ${place("kelp","translate(698 424) scale(1.16) rotate(6)")}${place("kelp","translate(133 446) rotate(-9) scale(.8)")}
      <path d="M81 572Q245 514 413 579T718 569L766 513 747 654H77Z"/>
    </g>
    <g fill="#191b32">
      ${place("kelp","translate(173 518) scale(.78)")}${place("kelp","translate(677 507) rotate(18) scale(.84)")}${place("kelp","translate(613 561) scale(.45)")}
      <path d="M53 591Q167 518 320 597T657 581L757 545 804 650H62Z"/>
    </g>
    <path d="M117 116Q98 198 121 276T100 451q22-88 34-132L151 610H237L177 146ZM609 122 672 605H554ZM390 167 368 617H334Z" fill="#ffad52" opacity=".072"/>
  </g>
  ${[[116,116,-16],[182,136,-9],[609,128,13],[699,98,12]].map(([x,y,r]) => place("peg",`translate(${x} ${y}) rotate(${r}) scale(.86)`)).join("")}
  <path d="M60 93Q314 226 743 78" stroke="#19192b" stroke-width="3.4" fill="none"/>
  ${[[82,104,-12],[230,148,-5],[315,155,2],[410,153,3],[499,141,6],[571,126,-4],[661,103,10],[754,72,12]].map(([x,y,r]) => place("bulb",`translate(${x} ${y}) rotate(${r}) scale(.78)`)).join("")}
  <g fill="#0a1430">
    <path d="M-422 801Q136 590 398 634T1011 561V1050H-422Z"/>
    ${place("grass","translate(34 571) rotate(-5) scale(1.1)")}${place("grass","translate(123 600) scale(.86)")}
    ${place("grass","translate(769 529) rotate(8) scale(1.45)")}${place("grass","translate(710 606) rotate(-18)")}
    ${place("parent","translate(354 560) rotate(4)")}${place("parent","translate(648 547) rotate(-7) scale(.98)")}
    ${place("youth","translate(239 565) rotate(6)")}${place("youth","translate(468 579) rotate(-8) scale(.92)")}
    <path d="M233 593Q208 612 197 581L184 529Q180 514 170 514 162 518 156 512 150 503 156 498L151 483Q155 476 160 483L169 493Q176 489 178 497L192 519 219 572 233 574Z"/>
    <path d="M240 557Q241 521 212 535 200 540 195 567L207 562 203 575Q225 567 223 554Z"/>
    <path d="M653 563Q679 562 685 579t16 42q7 28 37 30l-51 3Z"/>
    <circle cx="663" cy="509" r="19"/>
    ${place("youth","translate(551 555) rotate(-9) scale(1.13)")}
    <path d="M528 584 492 536 496 513Q500 500 486 500L480 486Q472 481 473 493L475 503Q463 502 468 515L470 534Q501 599 524 622L545 598Z"/>
    <path d="M197 653 212 620 271 626 307 669Z"/>
  </g>
  <g fill="#ffdf81">${scatter(28,24,588,759,94,1.17)}
    ${stars([[24,507,8],[169,611,9],[420,601,9],[716,518,7]])}
  </g>
</svg>`;

// Each print has its own backlight and the same clothesline as its neighbours.
const prints = [
  ["whale-body","translate(36 50) scale(.65) rotate(-7 225 150)","#efad56","#fff0b8","#18233b"],
  ["octopus-body","translate(76 48) scale(.675) rotate(8 170 150)","#6eadad","#cef4d8","#102c40"],
  ["crab-body","translate(62 71) scale(.692) rotate(-6 168 130)","#d9866d","#ffe0ac","#302237"]
];
document.querySelectorAll(".print").forEach((container, i) => {
  const [subject, transform, edge, light, shade] = prints[i];
  const bend = i === 1 ? 11 : 24;
  const sheet = `M13 20Q181 ${20 + bend} 350 20 346 86 354 153T352 270Q316 279 269 272 205 265 144 278 89 285 10 272L16 216Q20 191 12 136T13 20Z`;
  const drift = [[210,72,29],[250,66,25],[146,72,33]][i];
  container.innerHTML = `<svg viewBox="0 0 364 291" aria-hidden="true" style="--shine:${light};--shade:${shade}">
    <defs>
      <clipPath id="edges${i}"><path d="${sheet}"/></clipPath>
      <radialGradient id="tint${i}" r=".65"><stop stop-color="${light}"/><stop offset=".48" stop-color="${light}"/><stop offset="1" stop-color="${edge}"/></radialGradient>
    </defs>
    <path fill="url(#tint${i})" d="${sheet}"/>
    <g clip-path="url(#edges${i})">
      <path fill="${edge}" d="M10 233Q55 211 117 244T251 245Q291 212 361 237V300H10Z"/>
      <path transform="translate(6 8) scale(.967 .946)" fill="none" stroke="${shade}" stroke-width="1" opacity=".23" d="${sheet}"/>
      <g fill="${shade}" opacity=".26">${scatter(124,8,30,350,245,.52)}</g>
      <g fill="${shade}">
        <path d="M-10 239Q61 224 112 254T241 259Q303 225 365 250V300H0Z"/>
        ${place("kelp","translate(30 175) rotate(-10) scale(.7)")}${place("kelp","translate(330 184) rotate(10) scale(.64)")}${place("kelp","translate(72 235) scale(.3)")}
      </g>
      <g fill="${shade}" opacity=".65">
        ${stars([[63,76,10],[89,124,8],[321,141,9],[262,167,7],[135,63,6]])}
        ${symbol("fish",drift[0],drift[1],drift[2],drift[2]/2)}
        ${symbol("fish",drift[0]+34,drift[1]-9,19,10)}
      </g>
      <g stroke="${shade}" fill="none" stroke-width="1.7" opacity=".68">
        <circle cx="51" cy="125" r="5"/><circle cx="57" cy="111" r="2"/><circle cx="308" cy="169" r="4"/><circle cx="295" cy="154" r="2"/>
      </g>
      ${place(subject,transform)}
      <path fill="${shade}" opacity=".065" d="M20 23 45 198 70 26 44 97ZM337 15 301 30 307 134ZM32 274 59 148 41 198Z"/>
    </g>
    <path d="M-25 17Q181 ${21+bend} 389 17" stroke="#202943" stroke-width="2" fill="none"/>
    ${place("peg","translate(36 22) rotate(-9) scale(.64)")}${place("peg","translate(324 22) rotate(8) scale(.64)")}
  </svg>`;
});

const shows = [
  ["재채기 고래","우물가"],
  ["단추 문어","모래밭"],
  ["옆걸음 꽃게","버드나무 아래"]
];
const colors = [["노란색","#ffd452"],["초록색","#69d9a2"],["보라색","#c5a0ff"]];
const venue = "다래울 옛 분교 운동장";
const day = "2027년 9월 18일 토요일";
const clock = minutes => [Math.floor(minutes / 60), minutes % 60]
  .map(n => String(n).padStart(2,"0")).join(":");

function updatePlan() {
  const slot = Number(one("input[name=time]:checked").value);
  const reverse = one("input[name=route]:checked").value === "1";
  const [color, paint] = colors[slot];
  const animal = reverse ? "꽃게" : "고래";
  const route = animal + "길";
  const start = 19 * 60 + slot * 40;
  const meet = clock(start - 10);
  const lamp = `${color} ${animal} 모양 종이등`;
  const performances = (reverse ? shows.slice().reverse() : shows).map(([title, place], i) => ({
    title, place, range: `${clock(start + 15*i)}–${clock(start + 15*i + 10)}`
  }));
  const finish = `${clock(start+40)} ${performances[2].place}에서 헤어져요.`;
  one("#summary").innerHTML = `
    <div class="ticket-head"><h3>${clock(start)} 출발 · ${route}</h3><p>2027. 9. 18. (토)</p></div>
    <div class="meet">
      <div class="lantern" style="color:${paint}">${icon(reverse ? "crab-small" : "whale-small")}</div>
      <div><strong>${meet} 정문에서 만나요</strong><p>${lamp} 아래</p></div>
    </div>
    <ol>${performances.map(({title,place,range}) => `
      <li><span>${range}</span><strong>${title}</strong><span>${place}</span></li>`).join("")}
    </ol>
    <p class="finish">${finish}</p>`;

  const text = [
    "빨랫줄 바다 · 다래울 그림자 축제",
    day,
    venue,
    "",
    `출발  ${clock(start)} · ${route}`,
    `약속  ${meet} · 정문 ${lamp} 아래`,
    "",
    ...performances.map(({title, place, range}, i) => `${i+1}. ${range}  ${title} · ${place}`),
    "",
    finish, ""
  ].join("\r\n");
  // A local data link works without a server or storage permission.
  one("#save").href = "data:text/plain;charset=utf-8," + encodeURIComponent(text);
  one("#save").download = `빨랫줄바다_${route}_${clock(start).replace(":","")}.txt`;
}
document.querySelectorAll(".options input").forEach(input => {
  input.checked = input.defaultChecked;
  input.addEventListener("change", updatePlan);
});
updatePlan();
