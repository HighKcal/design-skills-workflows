"use strict";

const bags = [
  {
    name: "물총새", id: "DT-17", price: "34,000원", size: [22, 14, 16],
    feature: "세 면 지퍼 · 손에 들기",
    find: "짧은 손잡이가 달린 네모난 상자 앞에 긴 부리의 물총새가 앉아 있어요.",
    use: "세 면의 지퍼를 열면 뚜껑이 활짝 젖혀져요. 반찬통 두 개를 나란히 넣고 꺼내기 좋아요.",
    care: "바닥판을 빼고 손세탁하세요.",
    draw: kingfisher
  },
  {
    name: "뜸부기", id: "DT-21", price: "34,000원", size: [22, 14, 16],
    feature: "자석 단추 · 어깨끈",
    find: "둥근 덮개 끝에 뜸부기가 걸어가요.",
    use: "한 손으로 자석 단추를 열 수 있어요. 긴 끈을 어깨에 메면 자전거를 끌 때도 두 손이 편해요.",
    care: "끈을 떼고 손세탁하세요.",
    draw: rail
  },
  {
    name: "왜가리", id: "DT-36", price: "38,000원", size: [14, 14, 26],
    feature: "조임끈 · 세워 담기",
    find: "키 큰 복주머니 옆솔기를 따라 왜가리가 긴 목을 뻗고 있어요.",
    use: "위쪽을 끈으로 조여 닫아요. 보온 죽통을 세워 다니기 좋아요.",
    care: "안감만 뒤집어 물수건으로 닦으세요.",
    draw: heron
  },
  {
    name: "제비", id: "DT-42", price: "38,000원", size: [28, 18, 12],
    feature: "두 손잡이 · 눕혀 담기",
    find: "낮고 넓은 가방 윗면에 제비 한 쌍이 날아요.",
    use: "양쪽 손잡이를 모아 들어요. 김밥 한 줄을 길게 담은 통도 눕혀 갈 수 있어요.",
    care: "겉감은 마른 솔로 털어 주세요.",
    draw: swallows
  }
];

// A small, deterministic thread texture for the panels and paper.
function wovenTile() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 120;
  const context = tile.getContext("2d");
  const cloth = context.createImageData(120, 120);
  let seed = 7402;
  for (let i = 0; i < 14400; i++) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    const x = i % 120, y = Math.floor(i / 120);
    const value = seed / 4294967296 - .5 +
      (x % 4 === 0 || y % 4 === 0 ? -.2 : .1) +
      ((x + y) % 6 === 1 ? .13 : 0);
    const c = value > 0 ? 255 : 14;
    cloth.data.set([c, c, c, Math.abs(value) * 142], i * 4);
  }
  context.putImageData(cloth, 0, 0);
  return tile.toDataURL();
}
const weave = wovenTile();
document.documentElement.style.setProperty("--grain", `url(${weave})`);

function gradient(id, colors, direction = "diagonal") {
  const coordinates = {
    vertical: 'x1="0" y1="0" x2="0" y2="1"',
    horizontal: 'x1="0" y1="0" x2="1" y2="0"',
    diagonal: 'x1="0" y1="0" x2=".75" y2="1"'
  };
  const steps = colors.map((color, index) =>
    `<stop offset="${index / (colors.length - 1)}" stop-color="${color}"/>`
  ).join("");
  return `<linearGradient id="${id}" ${coordinates[direction]}>${steps}</linearGradient>`;
}

function paint(d, fill, outline = "none", width = 1.4) {
  return `<path d="${d}" fill="${fill}" stroke="${outline}" stroke-width="${width}"/>`;
}

function fabric(d, fill, edge, weight) {
  return paint(d, fill, edge, weight) + paint(d, "url(#weave)");
}

function line(d, stroke, width = 1.5, dash = "") {
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${dash || "none"}"/>`;
}

function seam(d, color = "#fff2cb", width = 1.3) {
  return line(d, color, width, "3.2 3.3");
}

function dot(x, y, r, fill) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
}

function shadow(x, y, rx, ry) {
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#floor)"/>`;
}

function webbing(d, color = "#e3bb7c", edge = "#724e33", width = 16) {
  return line(d, edge, width + 2.5) +
    line(d, color, width) + line(d, "url(#weave)", width) +
    line(d, "#ffffff45", width * .56) + seam(d, "#5c493954", 1.4);
}

function drawing(bag, location) {
  const prefix = `${location}-${bag.id}-`;
  const picture = `<svg class="art" aria-hidden="true" viewBox="0 0 360 244" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <pattern id="weave" patternUnits="userSpaceOnUse" width="120" height="120">
        <image width="120" height="120" href="${weave}"/>
      </pattern>
      <radialGradient id="floor">
        <stop stop-color="#372612" stop-opacity=".32"/>
        <stop offset=".6" stop-color="#44331a" stop-opacity=".15"/>
        <stop offset="1" stop-color="#634522" stop-opacity="0"/>
      </radialGradient>
      ${gradient("brass", ["#ffdd93", "#c58833", "#f8c46d", "#926430"])}
    </defs>
    ${bag.draw()}
  </svg>`;
  return picture.replaceAll('id="', `id="${prefix}`).replaceAll('url(#', `url(#${prefix}`);
}

function kingfisher() {
  const front = "M45 103Q43 100 50 97L236 113L241 210Q241 224 228 222L59 205Q44 203 44 191Z";
  const side = "M236 111 308 78Q313 100 312 129L312 169Q311 181 302 186L242 220Q237 222 231 222Q239 218 238 207Z";
  const lid = "M44 102Q40 92 53 85L107 56Q113 53 126 54L296 71Q309 72 310 79L241 120Z";
  const zip = "M45 111L226 129Q237 130 246 125L310 87";
  const perching = "M119 136C122 113 157 112 164 136Q175 141 185 159L204 179L178 174C164 197 127 186 126 165Z";
  return `<defs>
      ${gradient("front", ["#376874", "#528b92", "#5d9ca0", "#46777c"], "vertical")}
      ${gradient("right", ["#204856", "#305d69", "#244552"], "horizontal")}
      ${gradient("lid", ["#99c7c0", "#6caaac", "#447a83"])}
    </defs>` +
    shadow(179, 207, 154, 26) +
    fabric(side, "url(#right)", "#203e49", 2) +
    fabric(front, "url(#front)", "#2b4e55", 2) +
    line("M51 194Q52 198 65 199L225 215Q235 216 243 212L302 180", "#244a53", 3.3) +
    seam("M53 190Q53 194 65 194L224 210Q235 211 245 206L301 175", "#a0c7bd") +
    seam("M52 113Q50 160 52 187M229 133Q233 171 229 208M245 133Q251 174 243 202", "#add3c5") +
    paint("M258 128Q259 159 265 179L259 192Q252 154 258 128M306 115Q298 160 283 177L299 167Z", "#153d4e60") +
    fabric(lid, "url(#lid)", "#2d5460", 2) +
    line("M44 101Q51 103 63 104L229 120Q236 121 243 117L309 79", "#2a535d", 5) +
    seam("M52 97L227 114Q235 116 245 110L302 78", "#dcf1d5") +
    line(zip, "#183d48", 9.5) + line(zip, "#d2c3a2", 4) +
    line(zip, "#524933", 4, "1 2.8") +
    fabric("M256 122l20-12 2 19-19 11Z", "#ce6e43", "#76372b") +
    line("M262 130l11-6", "#ffe3a5", 2) +
    paint("M282 98 294 91 301 96 289 104Z", "url(#brass)", "#503c22") +
    line("M292 98q9-1 7 6l-2 5", "#d4a451", 3.6) +
    fabric("M296 106q3-2 6 1l11 23q-1 6-8 5Z", "#a95c37", "#5d3727") +
    seam("M301 112l8 18") +
    line("M122 75Q132 79 147 79L223 88", "#29454b5e", 10) +
    webbing("M137 74C132 17 164 13 194 18Q232 24 228 81", "#ceaa71", "#705236", 15) +
    webbing("M105 88C104 32 131 24 160 30Q198 35 198 96", "#e8c98d", "#705236", 16) +
    fabric("M96 76 113 78 117 94 97 92Z", "#eed09c", "#876644") +
    fabric("M188 86 205 87 209 101 190 100Z", "#e8c88e", "#876644") +
    line("M100 80l12 11m-1-10-11 8M192 89l13 10m-1-9-11 7", "#93724d", 1.1) +
    // A stitched willow twig, feet and the long, tapered bill.
    line("M76 183Q121 181 167 191L213 196M96 183l-12-10m115 22 9-8", "#402d24", 4.1) +
    line("M144 179l-1 7-7 1m23-6-1 8-5 1", "#e9a153", 3.1) +
    fabric(perching, "#e58739", "#183e45", 2.2) +
    paint("M127 139Q120 157 131 168L148 147L150 135Z", "#f6f0db") +
    fabric("M117 138C121 120 134 115 152 122Q163 127 164 138L139 145Q137 137 119 140Z", "#163c4b", "#183740") +
    paint("M122 129Q136 110 157 125L158 128Q135 123 122 133Z", "#4dc1ca") +
    line("M128 128L150 126", "#316e84", 1.9, "1 4") +
    paint("M122 136 73 141 125 144 136 139Z", "#142d34") +
    line("M81 141L126 139", "#a2bbb9", 1) +
    paint("M142 137 162 132 157 140 143 143Z", "#f5e6be") +
    fabric("M154 145Q173 133 185 156L200 176Q168 167 158 159L148 149Z", "#154b68", "#203846") +
    paint("M149 148Q164 143 174 152L193 171Q176 164 162 157Z", "#2c96b7") +
    line("M158 147l4 2m6 2 4 3m6 3 4 4", "#b8e6e2", 1.8) +
    seam("M128 163Q133 183 157 182Q170 181 173 175", "#fbd48e") +
    seam("M152 146Q181 136 196 172", "#95c9d0") +
    dot(135, 133, 4.5, "#f5e8bf") + dot(135, 133, 3.1, "#12262c") +
    dot(134, 132, 1, "white");
}

function rail() {
  const strap = "M63 118C7 116 15 72 74 44C142 12 241-4 294 50C328 87 355 179 300 191Q279 197 283 120";
  const flap = "M74 90Q79 79 98 79L263 69Q282 69 286 87L291 130Q291 153 268 159L137 177Q103 180 98 150L93 111Q89 91 74 90Z";
  const flapSeam = "M96 91Q104 99 105 119L108 146Q111 171 137 169L264 152Q285 149 283 130L279 91";
  const body = "M93 100L280 83L291 186Q292 197 278 198L113 218Q102 220 98 210Z";
  const bird = "M199 118Q201 100 218 103Q229 104 234 118Q246 121 265 110L262 129Q258 143 237 144Q213 147 205 133Z";
  return `<defs>
      ${gradient("flap", ["#f1c06f", "#e3a849", "#d68c30"])}
      ${gradient("body", ["#a65c20", "#af6b2b", "#d89042"], "vertical")}
      ${gradient("side", ["#6f442d", "#a7672c", "#8b5126"])}
      ${gradient("strap", ["#4e352b", "#846144", "#60432f"], "horizontal")}
    </defs>` +
    shadow(181, 207, 161, 26) +
    webbing(strap, "url(#strap)", "#4a3629", 16) +
    line(strap, "#ebce8e", 1.25, "3 4") +
    line("M72 45l15 25 24-12-15-23z", "#553526", 4.4) +
    line("M72 45l15 25 24-12-15-23z", "url(#brass)", 3) +
    line("M87 41l11 23", "#cd9c48", 3.2) +
    fabric("M67 89L82 87 104 105 112 218Q96 218 63 190Q57 185 59 173Z", "url(#side)", "#77411e", 2.3) +
    fabric(body, "url(#body)", "#744422", 2) +
    paint("M80 94L65 174Q79 152 74 181L99 205Z", "#71361f73") +
    line("M103 163Q106 199 103 210M107 213L274 193Q286 193 285 181", "#7e4726", 2.8) +
    seam("M111 182L113 208L276 188Q282 187 279 160", "#efc584") +
    seam("M67 183L97 205M67 176L71 145", "#dbae76") +
    // Heavy rounded cover and the small brass magnetic clasp.
    line("M96 139Q98 183 131 180L269 162Q289 160 290 136", "#693f28a3", 7) +
    fabric(flap, "url(#flap)", "#844923", 2.3) +
    paint("M79 87Q92 80 104 80L260 70Q277 70 280 83L109 97Q90 85 79 87", "#fff0cf39") +
    seam(flapSeam, "#ffe9b7", 1.6) +
    fabric("M164 152L188 149L191 175Q183 193 168 179Z", "#885333", "#623c28") +
    seam("M168 155L171 177Q180 185 187 174L185 153", "#e4bb72") +
    dot(178, 164, 8.7, "#543722") + dot(178, 163, 7.3, "url(#brass)") +
    dot(178, 163, 3, "#94622e") +
    fabric("M134 197L154 195L155 210L135 213Z", "#e4ca92", "#aa803d") +
    line("M139 202L151 200M140 206L149 205", "#805634", 1.2) +
    line("M56 119Q53 108 64 106Q74 105 75 116Q75 125 66 128Q57 128 56 119", "#4d2e22", 6) +
    line("M56 119Q53 108 64 106Q74 105 75 116Q75 125 66 128Q57 128 56 119", "url(#brass)", 4.5) +
    fabric("M60 123L77 121L76 146L67 152L59 145Z", "#855133", "#512e21") +
    dot(68, 139, 3.3, "url(#brass)") +
    line("M38 111L53 118", "#573c29", 19) +
    line("M44 110L56 114", "#d1a255", 3.1) +
    // Walking rail: black cap, russet eyebrow, striped flanks.
    line("M220 138L219 149L204 156L198 155M239 139L249 146L243 154L249 153", "#8a3e24", 3.5) +
    line("M219 146L206 154M242 141L247 146", "#e3743e", 1.5) +
    fabric(bird, "#49352f", "#33291f", 2.2) +
    paint("M202 117Q206 136 228 142Q218 130 223 118L214 113Z", "#f2dfb7") +
    fabric("M225 120Q242 123 260 115Q252 143 225 134Q220 130 225 120", "#785339", "#4d3625") +
    line("M229 129Q237 133 244 127M238 126l9-2", "#cc9e66", 1.8) +
    line("M250 132l3 4m-9-1 3 5m-9-2 1 4m-8-4 1 4", "#e4ca99", 2) +
    paint("M202 113L184 122L206 119Z", "#af4827", "#632d21", 1) +
    paint("M199 113Q203 104 211 104L207 113Z", "#b44727") +
    seam("M204 126Q213 149 246 140", "#d2b386", 1.2) +
    dot(214, 111, 3.4, "#ffd38a") + dot(214, 111, 2.1, "#101c1c");
}

function heron() {
  const pouch = "M123 53L225 51Q241 70 240 114L245 182Q251 216 230 220C185 232 141 227 118 221Q103 217 106 194L107 111Q107 76 123 53Z";
  const top = "M120 54Q120 38 111 20Q110 10 124 14L140 21Q148 8 161 16Q170 7 188 15Q201 7 215 18Q239 9 233 27L225 51Q200 64 120 54Z";
  const neck = "M173 86Q174 75 190 77Q201 79 204 93C209 110 184 126 205 138L195 158Q167 135 186 111Q203 85 179 91Z";
  const wing = "M188 136Q210 141 228 185Q214 173 204 171Q181 169 181 153Q181 141 188 136Z";
  const cord = "M121 53Q167 62 225 51M224 54Q172 65 117 57C93 57 71 75 83 106C88 122 80 132 76 148";
  return `<defs>
      ${gradient("pouch", ["#435443", "#798b58", "#96a86d", "#84955f", "#627645", "#425943"], "horizontal")}
      ${gradient("frill", ["#809059", "#aab685", "#718452", "#9eb071", "#5f7247"], "horizontal")}
      ${gradient("wing", ["#96a7a8", "#698189", "#42585b"])}
    </defs>` +
    shadow(177, 216, 104, 22) +
    fabric(pouch, "url(#pouch)", "#394c36", 2.3) +
    paint("M122 61Q129 97 117 154Q132 114 132 71Q143 91 143 105Q144 72 139 61M207 59Q205 97 218 117L217 71Q223 90 235 95L223 59", "#33442960") +
    paint("M151 60Q159 83 155 132Q167 94 164 63L177 62L166 59M187 62Q181 71 183 96L196 60", "#dcdfa94d") +
    paint("M109 184Q112 207 128 212Q104 214 109 184M244 187Q233 202 204 209L240 208M122 216Q166 209 175 219Q146 215 122 216", "#34432a70") +
    line("M218 59Q229 75 228 121L233 207", "#374e35", 2.4) +
    seam("M213 62Q222 75 223 121L228 206M125 63Q114 85 115 138L114 193", "#cfdb9b") +
    line("M110 201Q160 217 239 205", "#3c5231", 2.6) +
    seam("M112 196Q166 211 239 200", "#d4d79c") +
    fabric(top, "url(#frill)", "#445936", 2.1) +
    paint("M124 15Q141 21 141 51Q135 36 124 15M161 16Q146 22 161 52Q161 36 161 16M189 15Q195 33 181 54L193 51L197 16M215 18L211 51Q205 31 215 18", "#35442690") +
    line("M119 20L138 28M147 22Q152 18 160 24M165 21Q177 16 189 21M194 20Q207 15 215 24L228 20", "#dbe4a8", 1.4, "3 4") +
    line(cord, "#51442d", 7) + line(cord, "#e4d6ab", 5) +
    line(cord, "#bca16c", 1.6, "2 3") +
    line("M115 55Q76 107 94 150L94 171", "#6e562d", 6) +
    line("M115 55Q76 107 94 150L94 171", "#f4e4bb", 4.4) +
    line("M115 55Q76 107 94 150L94 171", "#b6a26f", 1.4, "2 4") +
    fabric("M94 55Q94 48 106 49L116 52L110 70L95 66Q90 65 94 55Z", "#995a38", "#613e25") +
    line("M98 53Q95 59 96 64M107 56L104 67", "#d28a54", 2.2) +
    dot(76, 149, 7, "#895535") + dot(75, 146, 4, "#cd8855") +
    dot(94, 171, 7, "#905331") + dot(93, 169, 4, "#cd8855") +
    line("M74 153l-3 9m7-8-1 8m16 12-1 10m5-10 1 9", "#d6c795", 3) +
    fabric("M110 164l23 2-1 19-22-1Z", "#d49a5d", "#916641") +
    line("M114 170l14 1m-14 4 10 1", "#805532", 1.6) +
    // Long-legged, crested heron alongside the right seam.
    line("M196 164L191 183L195 199L185 201M207 166L204 181L212 198L204 199", "#263d40", 3.4) +
    line("M191 184L195 199M204 181L211 197", "#d29950", 1.3) +
    fabric(neck, "#f5eed7", "#435558", 1.8) +
    fabric("M181 126Q168 148 180 161Q193 176 215 170L199 139Z", "#f6f3dc", "#47594e") +
    paint("M185 126Q175 145 177 153L175 163L183 157L178 167L194 168L189 135Z", "#f3f1d8") +
    paint("M172 83Q183 73 200 82Q211 90 219 85Q216 93 203 89L195 87Q193 80 172 85", "#263c42") +
    paint("M176 83L140 96L178 90", "#efaf42", "#674529", 1.2) +
    line("M150 93L175 87", "#896125", 1.1) +
    dot(184, 85, 3, "#ecb14e") + dot(184, 85, 1.7, "#1e3237") +
    line("M198 100Q178 130 187 138", "#6f8584", 1.8, "3 4") +
    fabric(wing, "url(#wing)", "#263e43", 1.8) +
    line("M193 143Q211 157 218 174L200 160M192 150L208 164", "#d4dbce", 2.2) +
    seam("M186 140Q176 166 206 169", "#dbe3d8");
}

function flyingBird(transform) {
  const wings = "M-10-10C-19-27-40-35-57-30Q-31-23-26-8Q-23 2-10 8Q-13 19-32 36Q-13 29-2 17Q2 25 16 33Q8 20 9 9Q20 5 28-9Q41-24 54-25Q33-30 10-11Q7-21 0-19Q-7-19-10-10Z";
  return `<g transform="${transform}">` +
    fabric(wings, "#ede4c5", "#0a273d", 2.4) +
    paint("M-55-30Q-21-32-10-9L-18-14L-16-7Q-34-22-55-30M12-9Q35-29 51-25Q39-23 19-5L22-12Z", "#a1b7c6") +
    paint("M-8-10Q-2-24 8-12L10-8Q2 4-8-8Z", "#bd563c") +
    paint("M-2-16L6-24L7-15Z", "#f7bc58") +
    dot(4, -12, 1.9, "#273541") +
    seam("M-44-28Q-24-24-18-16M27-13L44-23M-18 1L-8 7M9 6L21-3", "#64777c", 1.3) +
    "</g>";
}

function swallows() {
  const base = "M23 133L250 157L251 214Q250 224 233 221L35 200Q24 198 24 185Z";
  const side = "M246 160L332 84L334 139Q335 147 327 153L249 218L247 207Z";
  const lid = "M24 134Q23 128 32 121L104 63Q110 57 121 58L321 78Q336 79 329 89L256 155Q250 162 240 160L34 141Q24 140 24 134";
  const frontHandle = "M74 153Q64 190 98 200Q159 218 184 200Q196 194 198 166";
  return `<defs>
      ${gradient("indigo", ["#3b5771", "#203b55", "#405d77"], "vertical")}
      ${gradient("side", ["#142e47", "#1e3b52", "#152936"], "horizontal")}
      ${gradient("lid", ["#6988a0", "#385d80", "#2b4b6e"])}
    </defs>` +
    shadow(171, 204, 169, 29) +
    webbing("M141 69Q153 11 222 20Q279 28 269 81", "#cda676", "#664931", 16) +
    fabric(base, "url(#indigo)", "#112941", 2.4) +
    fabric(side, "url(#side)", "#12263a", 2) +
    paint("M261 161L265 189Q291 149 323 133L307 136L328 109Z", "#51698075") +
    line("M28 191L237 214Q245 215 251 210L327 147", "#0e253b", 3) +
    seam("M32 186L237 208Q245 209 252 203L327 140", "#9bb2ba") +
    seam("M32 148L234 170Q242 171 252 165L327 98", "#92b2c8") +
    fabric(lid, "url(#lid)", "#23384b", 2.5) +
    line("M32 136L239 155Q248 156 256 148L326 85", "#6988a0", 3) +
    seam("M36 130L112 67L317 85L246 150Z", "#c0cfce") +
    line("M65 151L67 182M202 168L202 193", "#1c3246", 8) +
    fabric("M261 171L286 150L287 166L262 188Z", "#cb723f", "#734732") +
    line("M266 174L282 160", "#ffdea2", 1.8) +
    flyingBird("translate(137 101) rotate(-10) skewX(-26) scale(.92 .9)") +
    flyingBird("translate(229 116) rotate(14) skewX(-27) scale(.85 .84)") +
    line(frontHandle, "#142b3e77", 23) +
    webbing(frontHandle, "#efce94", "#89643e", 17) +
    fabric("M65 148L84 150L82 171L63 169Z", "#d9b476", "#89643e") +
    fabric("M188 160L208 162L206 183L187 181Z", "#dab578", "#89643e") +
    line("M68 152L78 166M80 154L66 165M192 164L202 179M205 166L191 177", "#a57945", 1.4);
}

// Choosing and reading are independent. Only applying can replace the saved note.
const element = id => document.getElementById(id);
const catalogue = element("catalogue");
const panel = document.querySelector(".panel");
const dock = document.querySelector(".dock");
const dialog = element("detail");
let confirmed = bags[1];
let chosen = confirmed;

function dimensions(bag) {
  return `${bag.size.join(" × ")} cm`;
}

function productCard(bag) {
  const key = bag.id;
  return `<article class="product" aria-label="${bag.name}">
    <label>
      <input type="radio" name="bag" value="${key}" autocomplete="off"
        aria-label="${bag.name} 고르기" aria-describedby="code-${key} price-${key} size-${key} feature-${key} find-${key}"
        ${bag === chosen ? "checked" : ""}>
      <span class="code" id="code-${key}">${key}</span>
      ${drawing(bag, "card")}
      <span class="product-title">
        <strong class="product-name">${bag.name}</strong>
        <span class="price" id="price-${key}">${bag.price}</span>
      </span>
      <span class="product-size" id="size-${key}"><span class="sr-only">안쪽 가로 × 세로 × 높이 </span>${dimensions(bag)}</span>
      <span class="feature" id="feature-${key}">${bag.feature}</span>
      <span class="sr-only" id="find-${key}">${bag.find}</span>
    </label>
    <button type="button" class="more" data-detail="${key}" aria-label="${bag.name} 상세 보기" aria-haspopup="dialog">
      상세 보기
      <svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
    </button>
  </article>`;
}

function noteText(bag) {
  return [
    "들참 · 내 가방 쪽지",
    `새 이름  ${bag.name}`,
    `품번  ${bag.id}`,
    `판매가  ${bag.price}`,
    `안쪽 치수 (바닥 가로×세로×가방 높이)  ${bag.size.join("×")} cm`,
    `손질법  ${bag.care}`,
    `찾는 법  ${bag.find}`,
    ""
  ].join("\r\n");
}

function writeNote() {
  const bag = confirmed;
  element("note-name").textContent = bag.name;
  element("note-code").textContent = bag.id;
  element("note-price").textContent = bag.price;
  element("note-find").textContent = bag.find;
  element("note-size").innerHTML = ["가로", "세로", "높이"].map((axis, index) =>
    `<div><dt>${axis}</dt><dd>${bag.size[index]}</dd></div>`
  ).join("");
  element("note-care").textContent = bag.care;
  element("settled").textContent = bag.name;
  element("download-name").textContent = `${bag.name} `;
  const download = element("download");
  download.href = `data:text/plain;charset=utf-8,${encodeURIComponent(noteText(bag))}`;
  download.download = `들참-${bag.id}.txt`;
  download.setAttribute("aria-label", `${bag.name} 쪽지 받기 TXT`);
}

function updateChoice(message = "") {
  const pending = chosen !== confirmed;
  panel.dataset.pending = String(pending);
  element("apply").setAttribute("aria-disabled", String(!pending));
  element("cancel").setAttribute("aria-disabled", String(!pending));
  element("choice-label").textContent = pending ? "적용 전" : "선택";
  element("draft").textContent = chosen.name;
  const radio = catalogue.querySelector(`input[value="${chosen.id}"]`);
  radio.checked = true;
  element("message").textContent = message;
}

catalogue.innerHTML = bags.map(productCard).join("");
writeNote();
updateChoice();
catalogue.addEventListener("change", event => {
  if (!event.target.matches("input[name=bag]")) return;
  chosen = bags.find(bag => bag.id === event.target.value);
  updateChoice(chosen === confirmed ?
    `확정한 ${confirmed.name}와 같은 가방이에요.` :
    `${chosen.name} 선택. 적용 전에는 ${confirmed.name} 쪽지를 받아요.`);
});
element("cancel").addEventListener("click", () => {
  if (chosen === confirmed) return;
  chosen = confirmed;
  updateChoice(`선택을 취소했어요. ${confirmed.name} 쪽지를 유지해요.`);
});
element("apply").addEventListener("click", () => {
  if (chosen === confirmed) return;
  confirmed = chosen;
  writeNote();
  updateChoice(`${confirmed.name} 쪽지로 바꿨어요.`);
});
window.addEventListener("pageshow", () => updateChoice());

function detailContent(bag) {
  return `${drawing(bag, "detail")}
    <div class="detail-price">
      <span class="code">${bag.id}</span>
      <b>${bag.price}</b>
    </div>
    <p>${bag.find}</p>
    <dl>
      <div><dt>안쪽 치수</dt><dd>${dimensions(bag)}<small>가로 × 세로 × 높이</small></dd></div>
      <div><dt>쓰임새</dt><dd>${bag.use}</dd></div>
      <div><dt>손질법</dt><dd>${bag.care}</dd></div>
    </dl>`;
}

function guideContent() {
  return `<svg aria-hidden="true" viewBox="0 0 360 214" class="guide-art" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="#335341" stroke-width="2.3">
      <path d="M62 87 153 29 300 68 300 140Q300 145 295 148L209 197Q205 199 197 197L69 160Q63 158 63 151Z" fill="#dce7d1"/>
      <path d="M204 196 204 124 300 70 300 140Q300 145 295 148L209 197Z" fill="#aabc99"/>
      <path d="M57 84Q56 80 62 75L147 25Q152 22 164 25L296 57Q306 59 306 69L305 80L205 138 58 99Z" fill="#d4a85d"/>
      <path d="M60 77 148 25Q153 22 164 25L296 57Q311 62 299 68L211 121Q205 124 195 122L61 87Q52 84 60 77Z" fill="#f0cb8d"/>
      <path d="M87 78 155 39 274 66 203 107Z" fill="none" stroke-dasharray="5 5"/>
    </g>
    <g fill="none" stroke="#ac482b" stroke-width="2">
      <path d="M62 173L186 207M63 179 61 172 69 169M181 200 188 207 178 211"/>
      <path d="M48 65L132 15M56 67 46 66 49 57M125 13 135 13 132 22"/>
      <path d="M318 64V145M312 71 318 62 324 71M312 137 318 146 324 137"/>
    </g>
    <g fill="#90381d" font-size="17" font-weight="700">
      <text x="76" y="206">가로</text>
      <text x="44" y="33">세로</text>
      <text x="325" y="109">높이</text>
    </g>
  </svg>
  <div class="guide-text">
    <p>가방에 적힌 치수는 모두 안쪽의 <strong>바닥 가로 × 바닥 세로 × 가방 높이</strong> 순이에요. 단위는 cm예요.</p>
    <p>찬통을 넣을 모양대로 놓고 뚜껑과 잠금 날개까지 가장 바깥쪽을 재세요. 두 통을 함께 넣는다면 나란히 놓고 재면 돼요.</p>
    <p>입구를 여닫거나 통을 꺼낼 때를 생각해서 조금 여유 있는 크기로 골라 보세요.</p>
  </div>`;
}

// One transient detail dialog. Closing it returns to the same product button.
let opener;
let origin;
function showDescription(button, title, content) {
  if (dialog.open) return;
  opener = button;
  origin = { x: window.scrollX, y: window.scrollY, width: innerWidth, height: innerHeight };
  element("detail-title").textContent = title;
  element("detail-copy").innerHTML = content;
  const railWidth = innerWidth - document.documentElement.clientWidth;
  document.documentElement.style.setProperty("--rail-width", railWidth + "px");
  document.documentElement.classList.add("modal-open");
  dialog.showModal();
  dialog.scrollTop = 0;
}

catalogue.addEventListener("click", event => {
  const button = event.target.closest("button[data-detail]");
  if (!button) return;
  const bag = bags.find(entry => entry.id === button.dataset.detail);
  showDescription(button, bag.name, detailContent(bag));
});
element("guide").addEventListener("click", event => {
  showDescription(event.currentTarget, "치수 재는 법", guideContent());
});
element("close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  if (dialog.open) return;
  document.documentElement.classList.remove("modal-open");
  opener.focus({ preventScroll: true });
  if (origin.width === innerWidth && origin.height === innerHeight) {
    window.scrollTo(origin.x, origin.y);
  } else {
    reveal(opener);
  }
});

// Reserve the real dock height, including mobile safe areas. Do not shift a
// pointer target on focus. Keyboard travel can reveal the entire radio card.
function measureDock() {
  const height = getComputedStyle(dock).position === "fixed" ? dock.offsetHeight : 0;
  document.documentElement.style.setProperty("--bottom", `${height}px`);
}
measureDock();
if ("ResizeObserver" in window) new ResizeObserver(measureDock).observe(dock);
window.addEventListener("resize", measureDock);
function reveal(control) {
  if (dock.contains(control) || dialog.open) return;
  const dockTop = getComputedStyle(dock).position === "fixed" ?
    dock.getBoundingClientRect().top : innerHeight;
  const card = control.closest(".product");
  const target = card && card.offsetHeight < dockTop - 22 ? card : control;
  const rect = target.getBoundingClientRect();
  if (rect.bottom > dockTop - 10) window.scrollBy(0, rect.bottom - dockTop + 10);
  else if (rect.top < 10) window.scrollBy(0, rect.top - 10);
}
let keyboard = false;
document.addEventListener("keydown", event => {
  if (event.key === "Tab" || event.key.startsWith("Arrow")) keyboard = true;
});
document.addEventListener("pointerdown", () => { keyboard = false; }, true);
document.addEventListener("focusin", event => {
  if (keyboard) reveal(event.target);
});
