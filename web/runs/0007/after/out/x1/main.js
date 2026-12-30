'use strict';

const bags = [
  {
    code: 'DT-17', name: '물총새', price: '34,000원', size: [22, 14, 16],
    feature: '세 면 지퍼 · 짧은 손잡이',
    use: '반찬통 두 개를 나란히',
    look: '짧은 손잡이가 달린 네모난 가방 앞에 긴 부리의 물총새가 앉아 있어요.',
    carry: '세 면의 지퍼를 열면 뚜껑이 활짝 펼쳐져요. 반찬통 두 개를 나란히 넣고 꺼내기 좋아요.',
    care: '바닥판을 빼고 손세탁하세요.',
    color: '#f5ebd6', draw: kingfisher
  },
  {
    code: 'DT-21', name: '뜸부기', price: '34,000원', size: [22, 14, 16],
    feature: '자석 단추 · 긴 어깨끈',
    use: '자전거를 끌 때도 편하게',
    look: '긴 어깨끈 아래 둥근 덮개 끝에 뜸부기가 걸어가요.',
    carry: '한 손으로 자석 단추를 열 수 있어요. 긴 끈으로 어깨에 메면 자전거를 끌 때도 편해요.',
    care: '끈을 떼고 손세탁하세요.',
    color: '#e8ebda', draw: crake
  },
  {
    code: 'DT-36', name: '왜가리', price: '38,000원', size: [14, 14, 26],
    feature: '조임끈 · 키 큰 주머니',
    use: '보온 죽통을 세워서',
    look: '키 큰 복주머니 옆솔기를 따라 왜가리가 긴 목을 뻗고 있어요.',
    carry: '보온 죽통을 세워 넣고 위를 끈으로 조여요. 바닥 폭과 죽통의 높이를 함께 살펴보세요.',
    care: '안감만 뒤집어 물수건으로 닦으세요.',
    color: '#f5e6dd', draw: heron
  },
  {
    code: 'DT-42', name: '제비', price: '38,000원', size: [28, 18, 12],
    feature: '양쪽 손잡이 · 넓은 바닥',
    use: '긴 김밥 통을 눕혀서',
    look: '낮고 넓은 가방의 윗면에 제비 한 쌍이 날아요.',
    carry: '김밥 한 줄을 길게 담은 통도 눕혀 넣을 수 있어요. 양쪽 손잡이를 모아 들어요.',
    care: '겉감은 마른 솔로 털어 주세요.',
    color: '#e2ebef', draw: swallows
  }
];

// A fabric panel has a dyed base, woven threads, then a stitched or piped edge.
function shape(d, fill, stroke = 'none', width = 1) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}

function line(d, color, width = 1, dash = '') {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash || 'none'}"/>`;
}

function ellipse(cx, cy, rx, ry, fill) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
}

const cream = '#fff1cd';
const ink = '#243837';
const texture = 'url(#cloth)';
const shade = 'url(#shade)';

function panel(d, dye, edge, width = 1.5) {
  return shape(d, dye, edge, width) + shape(d, shade) + shape(d, texture);
}

function stitch(d, color = cream, width = 1.3) {
  return line(d, color, width, '3 3.4');
}

function tab(d, width, edge, face) {
  return line(d, edge, width + 2.5) + line(d, face, width)
    + line(d, '#fff4de50', width - 0.5, '0.4 3')
    + line(d, edge + '70', 1.3, '3 2');
}

function button(x, y, r) {
  return ellipse(x, y + 1.8, r + 1.4, r + 0.6, '#34240f6b')
    + ellipse(x, y, r + 0.5, r + 0.5, '#624520')
    + ellipse(x, y, r - 0.6, r - 0.6, 'url(#metal)')
    + ellipse(x - 1, y - 1.8, r * 0.43, r * 0.32, '#fff2b8b5');
}

function shadow(cx, cy, rx, ry) {
  return ellipse(cx, cy, rx, ry, 'url(#ground)');
}

function tuft(x, y, angle, scale, color) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    ${line('M0 0Q3 -20 -3 -40M1 -18L-10 -28M1 -12L11 -23',color,1.8)}
    ${shape('M-2 -32Q-10 -39 -4 -51Q3 -42 -2 -32M-6 -24Q-17 -25 -18 -36Q-9 -35 -6 -24M7 -19Q6 -29 17 -32Q16 -22 7 -19',color)}
  </g>`;
}

function kingfisher() {
  const brown = '#734226';
  const edge = '#815024';
  const leather = '#a76234';
  const body = 'M39 103L219 110L269 98L270 203Q270 210 261 212L226 224Q218 227 209 226L46 215Q35 214 36 202Z';
  const gusset = 'M217 110L269 93L272 202Q273 210 262 213L223 225Q217 226 215 224Q222 159 217 110Z';
  const lid = 'M35 113L36 101Q36 94 44 90L84 77Q90 74 106 76L258 82Q271 82 271 93L271 102L220 121Z';
  return `
    ${shadow(158,221,145,23)}
    ${tab('M119 82Q120 30 153 29Q189 26 198 84',14,brown,leather)}
    ${panel(body,'#d89b33',edge)}
    ${panel(gusset,'#b97325',edge)}
    ${shape('M39 116L219 119L267 100L270 122L221 147L35 138Z','#63311625')}
    ${stitch('M42 129L43 203Q43 209 50 209L209 220Q215 220 215 212L215 137','#ffe5a8')}
    ${stitch('M227 136Q225 169 224 216L263 205L264 118','#eac079')}
    ${line('M220 128Q221 151 222 174Q222 200 219 224','#87512b',3)}
    ${line('M223 126Q225 188 221 222','#f4bf65',1.8)}
    ${panel(lid,'#e4ac45',edge)}
    ${shape('M38 95L215 104L268 88Q265 83 249 83L95 76Z','#ffe7ab5c')}
    ${line('M37 98L215 106Q220 106 226 104L269 89','#a85f20',3.2)}
    ${stitch('M43 102L215 111Q220 111 226 109L267 94','#ffe6a1')}
    ${line('M37 115L216 124Q221 124 225 122L270 105','#433822',8)}
    ${line('M37 115L216 124Q221 124 225 122L270 105','#dac299',3,'1 3')}
    ${line('M38 120L218 130L271 110','#f3be6b',1.7)}
    ${tab('M83 98Q84 43 121 39Q160 35 166 101',14,brown,'#b5753f')}
    ${panel('M73 89L93 90L95 102L72 101Z','#b2723b',brown)}
    ${panel('M155 93L175 94L177 106L154 105Z','#a86032',brown)}
    ${line('M76 93L91 99M92 93L76 98M158 96L173 103M172 97L158 102','#f8d395',1.2)}
    ${shape('M47 111L60 112L60 121L47 120Z','url(#metal)',brown)}
    ${line('M52 117Q47 122 50 131L53 138','#5c3822',4.7)}
    ${line('M52 117Q47 122 50 131L53 138','#ebc383',2.6)}
    ${panel('M46 129L55 128L59 147L45 150Z',leather,brown)}
    ${button(51,134,2.6)}
    ${tuft(67,203,-14,.66,'#966329')}
    ${tuft(187,208,25,.51,'#90672b')}
    ${line('M78 198Q125 194 178 203M100 198L87 189','#65452b',4.5)}
    ${stitch('M80 197Q122 194 177 202','#f7cf87',.9)}
    ${line('M126 185L126 197L132 198M138 186L138 198L144 198','#9f331c',3)}
    ${panel('M83 187L101 169Q113 141 133 137Q151 130 160 149L174 151L157 157Q158 189 131 193Q114 192 103 183L85 193Z','#146277','#203d4a',1.9)}
    ${shape('M145 148L166 149L199 154L156 156Z','#152d32','#293436',1.5)}
    ${shape('M151 153L193 154L157 156Z','#e0803b')}
    ${panel('M110 180Q124 179 132 151L154 153Q159 181 141 190Q126 197 110 180Z','#d86629','#7d421d',1)}
    ${shape('M127 154L150 152L155 156L151 165L144 163L139 160L131 165Z','#fdf0cd')}
    ${panel('M90 184Q108 154 132 157Q122 178 90 184Z','#208885','#224d53',1.5)}
    ${line('M101 179Q111 176 120 167M105 174L115 165M119 148Q137 133 151 142','#67c2af',2.4)}
    ${stitch('M113 155Q128 128 152 141M96 182Q126 179 132 160M151 168Q147 187 131 190','#e6f0cf',1.2)}
    ${ellipse(147,147,4.1,4.1,'#f1deaf')}
    ${ellipse(147,147,3.1,3.1,'#172525')}
    ${ellipse(148,146,1,1,'#fff')}
    ${panel('M236 162L253 156L253 178L236 184Z','#ecce96','#82582b')}
    ${line('M240 173L246 167L249 171L246 174L241 176','#885d2c',2)}
  `;
}

function crake() {
  const edge = '#314a37';
  const leather = '#985e35';
  const strap = '#694426';
  const body = 'M49 114Q48 94 68 92L244 87Q262 87 266 109L273 192Q276 214 254 217L207 225L70 224Q46 223 44 205Z';
  const flap = 'M52 115Q51 88 77 88L227 89Q249 90 251 109L252 145Q252 176 216 180L80 182Q46 180 47 151Z';
  return `
    ${shadow(161,219,148,22)}
    ${tab('M47 132C16 86 51 34 124 27C206 20 250 37 267 83Q276 108 258 131',13,strap,'#b38352')}
    ${line('M54 55Q63 45 88 36','#f7d6a8',1.8)}
    <g transform="translate(85 34) rotate(-21)">
      <rect x="-12" y="-10" width="25" height="21" rx="4" stroke="#674226" fill="none" stroke-width="4"/>
      <rect x="-12" y="-10" width="25" height="21" rx="4" stroke="#e3b369" fill="none" stroke-width="2.6"/>
      ${line('M-1 -10V10','#ffdc93',3.4)}
    </g>
    ${panel(body,'#567858',edge)}
    ${panel('M226 90Q268 78 266 116L273 193Q276 213 253 218L226 223Q241 214 241 195L238 126Z','#3b5c47',edge)}
    ${line('M240 115L248 192Q250 208 241 216','#243f34',3.2)}
    ${stitch('M253 119L258 192Q259 207 249 214','#b8c99a',1.3)}
    ${stitch('M51 149L51 201Q52 215 68 216L214 218Q235 216 236 194','#cbcf9f')}
    ${panel('M249 103L266 98L270 145L254 151Z',leather,strap)}
    ${button(262,135,4)}
    ${line('M254 110Q246 103 251 94Q260 81 270 97Q275 109 263 112','#4d371e',5)}
    ${line('M254 110Q246 103 251 94Q260 81 270 97Q275 109 263 112','#e2b564',2.7)}
    ${line('M49 121Q38 108 34 121Q29 135 46 136','#76502c',5)}
    ${line('M49 121Q38 108 34 121Q29 135 46 136','#e0b573',2.5)}
    ${shape('M48 135L253 126L252 151Q251 184 216 189L80 191Q49 190 45 170Z','#142d255c')}
    ${panel(flap,'#72915f',edge,2.2)}
    ${line('M58 116L57 151Q57 173 83 174L212 172Q244 170 244 146L243 112','#527146',1)}
    ${stitch('M54 113L53 150Q54 176 83 177L214 175Q247 173 247 145L246 110','#dae0ab',1.6)}
    ${line('M63 99Q71 93 95 95L212 95Q238 93 242 105','#9eb786',1.8)}
    ${panel('M122 164Q134 161 146 164L146 189Q144 203 134 203Q123 202 122 190Z',leather,strap,1.7)}
    ${stitch('M126 169L126 189Q134 205 142 189L142 169','#f9ddab',1.25)}
    ${button(134,185,7.8)}
    ${tuft(70,163,-9,.7,'#345a3f')}
    ${tuft(81,165,34,.45,'#d7d5a0')}
    ${tuft(217,162,16,.62,'#486d4b')}
    ${line('M176 146L174 157L163 161L158 165M163 161L156 160M186 146L187 164L179 166M187 164L190 166','#ddb063',3.8)}
    ${line('M176 146L174 157L163 161L158 165M163 161L156 160M186 146L187 164L179 166M187 164L190 166','#744326',1.5)}
    ${panel('M138 121L150 117Q157 102 169 112L178 122Q195 132 211 120L202 136Q200 148 182 152Q160 154 156 136L151 124Z','#443736','#2c3830',1.8)}
    ${shape('M132 121L151 114L158 121L151 124Z','#e5a641','#492f1e',1.3)}
    ${shape('M151 116Q155 103 165 108L167 115Z','#cc4c2c')}
    ${shape('M153 125Q160 140 170 142L188 149Q164 162 153 125Z','#e7cc9b')}
    ${panel('M168 124Q180 129 207 126Q196 148 171 141Q166 135 168 124Z','#97603a','#402d26')}
    ${line('M174 128L181 140M182 129L187 139M191 129L193 136','#d79b58',1.7)}
    ${stitch('M169 124Q190 132 206 124M175 144Q192 148 204 134','#f5db9c',1.1)}
    ${ellipse(160,117,3.1,3.1,'#eeb358')}
    ${ellipse(160,117,1.9,1.9,'#161c17')}
    ${line('M143 168Q186 166 212 168','#d5cf9b',1.3,'6 4')}
  `;
}

function heron() {
  const edge = '#8b3f2d';
  const cord = '#653b2b';
  const body = 'M104 65Q99 73 95 88L83 124Q80 132 83 147L85 202Q82 218 94 222Q154 242 216 222Q228 219 228 206L231 136Q232 123 227 110L212 63Z';
  const gathered = 'M107 73Q91 49 97 34Q105 17 124 32Q132 18 148 29Q158 18 174 27Q192 18 199 32Q215 23 221 38L211 74Q151 68 107 73Z';
  const tie = d => line(d,cord,6.5) + line(d,'#f0cf93',4.4) + line(d,'#b87e4a',2.4,'1 5');
  return `
    ${shadow(155,225,104,18)}
    ${tie('M197 66C298 44 267 143 246 127C222 107 246 81 214 61')}
    ${panel(body,'#c86441',edge,2)}
    ${panel('M188 66Q211 98 205 149L202 225L220 221Q230 217 228 196L231 136Q234 119 212 63Z','#a74e38',edge)}
    ${shape('M98 77Q91 94 92 126L88 191L98 202L101 99L114 71Z','#9d443033')}
    ${shape('M114 73L109 114L121 88L122 70ZM132 72L146 103L143 74ZM163 72L170 106L182 73ZM190 71L198 105L193 112L205 112L202 76Z','#7f281f50')}
    ${line('M121 75Q117 91 105 105M151 75L153 95M181 73L186 95M190 76L199 95','#ec9e70',2.6)}
    ${line('M202 94Q208 123 206 150L204 223','#6f3928',3.6)}
    ${stitch('M199 96Q204 132 202 151L200 221','#f6c599',1.3)}
    ${stitch('M210 97Q215 132 211 151L209 220','#eaa47b',1.3)}
    ${shape('M86 192L104 209Q152 223 201 208L227 192L227 212Q219 229 153 231Q92 230 86 215Z','#803f2d40')}
    ${line('M89 205Q131 226 196 216L222 207','#99462f',1.9)}
    ${stitch('M89 210Q131 231 199 220L222 212','#ffc292',1.3)}
    ${panel(gathered,'#d97950',edge,1.8)}
    ${shape('M99 35Q107 21 125 35Q145 26 158 34Q178 25 191 34Q203 28 218 36Q203 48 186 43Q164 50 152 41Q130 53 116 40Q107 44 99 35Z','#88372a')}
    ${line('M97 34Q115 45 126 39Q142 48 152 41Q171 49 187 42Q203 46 219 37','#f5ad7d',2.2)}
    ${shape('M110 40L121 68L125 40ZM137 43L141 65L148 43ZM171 46L167 68L182 43ZM197 43L196 65L204 42Z','#75291e80')}
    ${stitch('M99 40Q111 45 124 43Q136 52 151 45Q168 52 185 47Q202 50 218 41','#ffd5ac')}
    ${tie('M102 61Q146 72 215 61')}
    ${tie('M105 68Q153 78 213 68')}
    ${tie('M109 62C49 62 16 119 58 139C93 154 100 75 108 67')}
    ${tie('M103 66Q65 65 52 95')}
    ${panel('M96 58L113 58L113 71Q106 81 96 71Z','#94502f','#64321f')}
    ${button(104,66,3)}
    ${panel('M46 89L57 91L55 108L41 104Z','#78412f','#5f301c')}
    ${tuft(117,210,-8,.93,'#763d31')}
    ${tuft(128,211,10,.66,'#eaa777')}
    ${tuft(214,207,6,.5,'#672f29')}
    ${line('M176 169L171 187L173 204L164 206M187 170L186 202L178 205M184 204L189 206','#573326',4.6)}
    ${line('M176 169L171 187L173 204L164 206M187 170L186 202L178 205M184 204L189 206','#e3a250',2.7)}
    ${panel('M145 100L165 94Q177 86 190 95Q197 107 185 118Q176 127 186 135L214 154L223 180Q202 166 184 174Q166 175 163 157Q162 144 172 132Q168 121 176 111Q182 103 169 103Z','#f3e7c9','#583c32',1.6)}
    ${shape('M134 100L165 96L170 102Z','#e6a047','#603926',1.3)}
    ${shape('M162 95Q173 86 190 93L210 90L195 97Q209 98 217 106L189 101Q174 91 162 95Z','#263740')}
    ${ellipse(173,98,3.2,3.2,'#f8c254')}
    ${ellipse(173,98,2,2,'#151c1a')}
    ${panel('M181 136Q209 137 226 176Q204 160 184 168Q175 161 181 136Z','#83939a','#2d4045',1.6)}
    ${panel('M188 144Q214 148 226 176Q210 163 192 163Z','#445b68','#2c3942')}
    ${line('M189 104Q188 112 182 116M187 151L208 162M185 156L197 162','#dce6db',1.6)}
    ${stitch('M181 102Q186 109 177 116Q169 123 176 134Q165 161 176 168','#a18371',1.15)}
    ${stitch('M187 140Q215 148 220 167M182 164L199 165','#e2dbc6')}
  `;
}

function swallow(x, y, scale, angle, color) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    ${shape('M-23 3Q-43 -3 -57 -16Q-44 5 -34 8L-55 17Q-33 14 -13 10Q5 14 24 3L37 -1L28 -4Q23 -13 13 -7L7 -7Q-13 -36 -49 -34Q-23 -22 -18 -4Z',color)}
    ${shape('M-14 2Q-18 20 -38 39Q-10 37 12 4Z',color)}
    ${shape('M-21 6L5 2Q12 -5 24 0Q-2 15 -21 6Z','#fff2cf')}
    ${shape('M9 1Q17 -7 23 -4L26 -1L17 4Z','#db6039')}
    ${ellipse(21,-5,1.7,1.7,'#f9dfaa')}
    ${stitch('M-31 -29Q-8 -23 1 -8M4 9Q-14 31 -29 34M-50 13L-31 10','#b0bdc0',1.25)}
    ${line('M-24 -21L-10 -12M-26 30L-14 19','#78909b',1.35)}
  </g>`;
}

function swallows() {
  const edge = '#355166';
  const leather = '#ae6738';
  const side = 'M42 130L272 100L284 158Q287 175 268 182L105 217Q91 222 76 211L43 180Q30 170 34 150Z';
  const top = 'M38 137Q29 126 40 114L77 72Q82 67 98 65L238 52Q253 50 259 61L282 107Q290 121 276 133L98 171Q82 173 72 164Z';
  return `
    ${shadow(160,208,155,29)}
    ${tab('M244 67C281 27 327 78 267 119',15,'#673e2b','#ca8952')}
    ${panel(side,'#4b7189',edge,1.9)}
    ${panel('M33 151L36 125L88 158L102 216Q91 223 75 210L43 182Q30 171 33 151Z','#385c72',edge)}
    ${line('M42 178L72 202Q85 213 104 210L268 175Q282 169 281 160','#294557',2.2)}
    ${stitch('M42 174L74 199Q86 208 104 206L268 171Q279 165 278 159','#c4d8d9',1.4)}
    ${line('M41 147L74 176Q87 185 99 182L277 142','#284655',3.2)}
    ${stitch('M44 153L73 180Q85 191 102 187L276 148','#cedcdb')}
    ${panel(top,'#7ea5b9',edge,2)}
    ${line('M37 130Q48 142 77 162Q86 166 98 164L274 128Q284 125 283 111','#d0e0df',1.8)}
    ${stitch('M43 126L84 156Q88 159 97 157L269 124Q279 121 274 110L252 65Q250 58 239 59L96 72Q86 73 81 80L46 116Z','#e2ece4',1.5)}
    ${panel('M229 65L242 58L253 61L236 82L224 75Z',leather,'#75472d')}
    ${button(234,71,3.3)}
    ${panel('M251 119L260 103L278 105L275 119Z',leather,'#75472d')}
    ${button(262,112,3.3)}
    ${tab('M77 88C15 47 -16 155 62 150',15,'#643f2e','#d2945d')}
    ${panel('M67 89L79 75L94 88L83 100Z',leather,'#75472d')}
    ${button(82,88,3.3)}
    ${panel('M49 142L68 138L75 152L56 160Z',leather,'#75472d')}
    ${button(63,149,3.3)}
    ${swallow(133,112,1.01,-9,'#192e40')}
    ${swallow(212,97,.83,-14,'#1b3040')}
    ${line('M118 143L139 138M174 130L191 127M107 85L127 82M209 123L246 117','#f5ecd4',1.7)}
    ${panel('M178 179L205 173L206 187L180 193Z','#e1c592','#81512f')}
    ${line('M186 185L194 179L196 182L201 180M187 188L199 185','#755234',1.6)}
  `;
}

// Scope paint servers per drawing so the card, note and open dialog can coexist.
function illustration(bag, id) {
  const picture = `<svg viewBox="0 0 320 250" width="320" height="250" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <linearGradient id="shade" x1="0" y1="0" x2=".25" y2="1">
        <stop stop-color="#fff6db" stop-opacity=".18"/>
        <stop offset=".4" stop-color="#fff6db" stop-opacity="0"/>
        <stop offset=".95" stop-color="#431a0d" stop-opacity=".08"/>
        <stop offset="1" stop-color="#371805" stop-opacity=".19"/>
      </linearGradient>
      <linearGradient id="metal" x1="0" y1="0" x2=".65" y2="1">
        <stop stop-color="#9a6c38"/><stop offset=".42" stop-color="#f9dc92"/>
        <stop offset=".78" stop-color="#c28f43"/><stop offset="1" stop-color="#885527"/>
      </linearGradient>
      <pattern id="cloth" width="3.7" height="3.7" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
        <path d="M.7 0v3.7M0 .6h3.7" stroke="#fff9df" stroke-width=".8" opacity=".22"/>
        <path d="M2 0v3.7M0 2.4h3.7" stroke="#201e13" stroke-width=".6" opacity=".19"/>
      </pattern>
      <radialGradient id="ground">
        <stop stop-color="#372711" stop-opacity=".32"/>
        <stop offset=".64" stop-color="#342611" stop-opacity=".15"/>
        <stop offset="1" stop-color="#392916" stop-opacity="0"/>
      </radialGradient>
    </defs>
    ${bag.draw()}
  </svg>`;
  return picture.replaceAll('id="', `id="${id}-`).replaceAll('url(#', `url(#${id}-`);
}

function riceStem(x, y, angle, scale, color, grain) {
  const seeds = Array.from({length: 9}, (_, i) => {
    const t = (i + .3) / 9;
    const u = 8 + 23 * t;
    const v = -62 + 26 * t * t;
    return `<g transform="translate(${u} ${v}) rotate(${-8 - t*34})">${
      ellipse(0, 1, 1.8, 4.5, grain) + ellipse(3.7, -3, 1.8, 4.5, grain)
    }</g>`;
  }).join('');
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    ${line('M0 0Q-13 -99 29 -43',color,1.8)}
    ${shape('M-3 -20Q-21 -57 -31 -58Q-11 -35 -2 -8M-4 -12Q15 -44 20 -45Q2 -38 -5 -24',color)}
    ${seeds}
  </g>`;
}

function landscape() {
  const grass = Array.from({length: 18}, (_, n) => {
    const scale = .54 + ((n*17) % 13) / 13;
    const x = n < 9 ? 336 + 23*n : 700 + 12*(n-9);
    const y = n < 9 ? 230 + 11*Math.sin(n*9) : 222;
    return riceStem(x, y, n%2 ? -10 : 24, scale,
      ['#617742','#495e38','#859143'][n%3], n%2 ? '#c6892e' : '#dcb14b');
  }).join('');
  const trees = Array.from({length: 25}, (_, n) => {
    const x = 169 + n*23;
    const h = 4 + (n*37)%15;
    return ellipse(x, 139 - h/2, 11, h, '#8c9c78') + ellipse(x+10, 140 - h/2, 10, h*.86, '#8c9c78');
  }).join('');
  const furrows = Array.from({length: 9}, (_, n) =>
    line(`M${n*71-135} 215Q${n*42+90} 182 ${200+n*20} 151`, '#f6e9b0', 3.4)
  ).join('');
  return `<svg viewBox="0 0 790 210" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    <circle cx="575" cy="75" r="41" fill="#e58b59"/>
    ${line('M517 68H569M586 54H644M555 96H607','#fff6df',2)}
    ${shape('M59 143Q140 107 208 101Q261 95 284 109Q301 114 332 93Q365 64 408 75Q473 113 511 101Q551 81 606 99Q662 119 703 99L790 75V156H59Z','#d5ddc9')}
    ${shape('M0 163Q121 114 217 121Q296 114 361 131Q410 130 463 114Q535 92 602 120Q661 108 735 77L796 72V161Z','#b6c6ab')}
    ${trees}
    ${shape('M273 146V120L322 119L349 129V146Z','#fbefd4')}
    ${shape('M258 125L277 108L316 106L340 120L307 120L301 125Z','#445f51')}
    ${shape('M284 140V126H292V140ZM316 140V125H329V140Z','#596a4f')}
    ${shape('M-20 154Q139 138 270 140L790 136V215H-20Z','#d9cf83')}
    ${shape('M0 161Q250 136 485 152L790 151V189Q562 126 0 185Z','#b0b762')}
    ${furrows}
    ${shape('M263 210Q401 171 616 153L793 165V210Z','#e5b759')}
    ${line('M120 211Q228 158 509 156Q621 150 736 160M239 210Q416 165 648 163M-5 194Q162 147 253 150','#7e943e',5.5)}
    ${shape('M398 215Q526 168 725 153L790 177V215Z','#f1edd1')}
    ${shape('M458 215Q504 189 694 172L790 187V215Z','#acc4b0')}
    ${line('M545 207L618 202M673 182L726 179M574 190L625 185M628 193L689 190','#f7f1d7',2)}
    ${line('M661 135L653 169L644 188M675 134L675 169L673 189','#634e32',3.8)}
    ${line('M648 190L633 192M675 190L663 192M645 194L657 194M675 195L685 195','#756b45',1.6)}
    ${shape('M595 67L627 60Q642 47 653 60Q660 67 649 86Q636 115 659 111Q695 102 724 145L735 155Q700 142 667 150Q638 150 626 130Q612 110 632 80Q643 67 623 67Z','#fef8ea','#7c8979',1.7)}
    ${shape('M620 62Q631 49 645 53L679 47L658 57Q681 53 692 62Q669 56 648 62Q635 55 620 62Z','#203f38')}
    ${shape('M575 70L620 60L631 65Z','#c5792d','#8f5b2b')}
    ${ellipse(634,61,3.7,3.7,'#caa43e') + ellipse(634,61,1.9,1.9,ink)}
    ${shape('M647 115Q678 95 704 118L743 156Q700 145 669 146Q645 139 647 115Z','#5e7c79')}
    ${shape('M668 119Q710 116 746 157Q725 148 683 142Z','#294c47')}
    ${line('M676 127Q690 138 719 143M670 132L690 143M704 131L724 144','#b7c7af',1.6)}
    ${line('M644 70Q626 94 631 114M633 119Q636 130 644 134','#abae9c',1.7)}
    <g class="flock">
      ${swallow(452,49,.57,-14,'#2e4941')}
      ${swallow(392,42,.35,11,'#3f5c4d')}
      ${swallow(338,68,.25,-16,'#385446')}
    </g>
    ${grass}
    ${riceStem(768,208,-42,1.8,'#355a41','#b47d2b')}
    ${riceStem(789,195,-16,1.87,'#576c33','#e3b051')}
  </svg>`;
}

function dimensions(bag) {
  return bag.size.join(' × ') + ' cm';
}

function product(bag) {
  return `<article class="card" style="--tint:${bag.color}" aria-labelledby="name-${bag.code}">
    <label class="pick">
      <input type="radio" name="bag" value="${bag.code}" autocomplete="off"
        aria-label="${bag.name} ${bag.code} 선택" aria-describedby="facts-${bag.code}">
      <span class="print">
        <span class="chosen" aria-hidden="true">선택</span>
        <span class="sku">${bag.code}</span>
        ${illustration(bag, bag.code)}
      </span>
      <span class="facts" id="facts-${bag.code}">
        <span class="name-price"><strong id="name-${bag.code}">${bag.name}</strong> <span>${bag.price}</span></span>
        <span class="size">${dimensions(bag)}</span>
        <span class="fastening">${bag.feature}</span>
        <span class="usage">${bag.use}</span>
      </span>
    </label>
    <button type="button" class="detail" data-detail="${bag.code}" aria-haspopup="dialog" aria-label="${bag.name} 상세 보기">
      상세 보기
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6" aria-hidden="true">
        <path d="M3 10h14m-5-5 5 5-5 5"/>
      </svg>
    </button>
  </article>`;
}

function details(bag) {
  return `<div class="sheet-print" style="--tint:${bag.color}">${illustration(bag, 'detail')}</div>
    <div class="sheet-text">
      <p class="cost"><span class="sku">${bag.code}</span> ${bag.price}</p>
      <p>${bag.look}</p>
      <dl>
        <dt>안쪽 치수</dt>
        <dd><b>${dimensions(bag)}</b><br><small>바닥 가로 × 세로 × 가방 높이</small></dd>
        <dt>담고 들기</dt><dd>${bag.carry}</dd>
        <dt>손질법</dt><dd>${bag.care}</dd>
      </dl>
    </div>`;
}

function measuring() {
  return `<div class="sheet-print" style="--tint:#e8ebda">
    <svg viewBox="0 0 320 240" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
      ${shape('M45 87L210 103L258 63L256 145L208 182L48 165Z','#e0a549','#7d5633',2)}
      ${shape('M210 103L258 63L256 145L208 182Z','#bb7d37','#7d5633',2)}
      ${shape('M41 72L94 36L261 50L211 90Z','#fff5d8','#77563a',2)}
      ${shape('M41 72L211 90L261 50L261 68L211 108L41 90Z','#f6e3b5','#77563a',2)}
      ${line('M43 179L207 196M44 174L43 185M207 190L206 202M33 61L86 25M30 58L36 65M83 21L89 29M277 50V146M272 50H282M272 146H282','#2c5042',1.8)}
      <g fill="#1c4938" text-anchor="middle" font-size="17" font-weight="700">
        <text x="124" y="213">가로</text>
        <text x="34" y="32">세로</text>
        <text x="297" y="106">높이</text>
      </g>
    </svg>
    </div>
    <div class="sheet-text">
      <p>찬통의 뚜껑을 닫고 손잡이처럼 튀어나온 부분까지 재세요. 여러 통이면 담을 모양대로 나란히 놓거나 포개서 재면 돼요.</p>
      <dl>
        <dt>바닥</dt><dd>가로와 세로가 각각 가방 안쪽 바닥에 들어가는지 보세요.</dd>
        <dt>높이</dt><dd>바닥에서 가장 높은 곳까지 재고 가방을 여닫을 여유도 살펴보세요.</dd>
      </dl>
    </div>`;
}

const element = id => document.getElementById(id);
const grid = element('bags');
const sheet = element('sheet');
const save = element('save');
const pocket = element('pocket');
const proposal = element('proposal');
const findBag = code => bags.find(item => item.code === code);
let confirmed = findBag('DT-21');
let choice = confirmed;
let usingKeys = false;
let returnTo;

function writeRecord(which, bag) {
  element(which + '-name').textContent = bag.name;
  element(which + '-code').textContent = bag.code;
  element(which + '-feature').textContent = bag.feature;
}

function note(bag) {
  return [
    '들참 · 내 가방 쪽지',
    `새 이름  ${bag.name}`,
    `품번  ${bag.code}`,
    `판매가  ${bag.price}`,
    `안쪽 치수  ${dimensions(bag)} (바닥 가로 × 세로 × 가방 높이)`,
    `손질법  ${bag.care}`,
    ''
  ].join('\r\n');
}

// Only initialization and an explicit application replace the download.
function writeConfirmed() {
  writeRecord('fixed', confirmed);
  element('fixed-art').innerHTML = illustration(confirmed, 'note');
  element('fixed-summary').innerHTML = `<strong>${confirmed.price}</strong><span>${dimensions(confirmed)}</span>`;
  const previous = save.getAttribute('href');
  save.href = URL.createObjectURL(new Blob([note(confirmed)], {type: 'text/plain;charset=utf-8'}));
  save.download = `들참-${confirmed.code}.txt`;
  save.setAttribute('aria-label', `확정한 ${confirmed.name} ${confirmed.code} 쪽지 받기 TXT`);
  if (previous) setTimeout(() => URL.revokeObjectURL(previous), 30000);
}

function showChoice() {
  const editing = choice !== confirmed;
  for (const input of grid.querySelectorAll('input')) {
    input.checked = input.value === choice.code;
    input.closest('.card').classList.toggle('selected', input.checked);
  }
  writeRecord('next', choice);
  if (editing) element('next-art').innerHTML = illustration(choice, 'choice');
  proposal.hidden = !editing;
  pocket.classList.toggle('editing', editing);
  pocket.hidden = false;
}

function announce(message) {
  element('notice').textContent = message;
}

function finish(apply) {
  const focusedAction = proposal.contains(document.activeElement);
  if (apply) {
    confirmed = choice;
    writeConfirmed();
  } else {
    choice = confirmed;
  }
  showChoice();
  announce(`${apply ? '적용했어요.' : '변경을 취소했어요.'} 확정 쪽지는 ${confirmed.name} ${confirmed.code}입니다.`);
  if (focusedAction) save.focus({preventScroll: true});
}

function openSheet(button, title, content) {
  returnTo = button;
  element('sheet-title').textContent = title;
  element('close').setAttribute('aria-label', title + ' 닫기');
  element('sheet-content').innerHTML = content;
  sheet.showModal();
  sheet.scrollTop = 0;
}

// Key navigation reveals the name and focus ring together. Pointer focus
// leaves the layout alone until a completed choice opens the larger note.
function expose(target, afterPick = false) {
  if (sheet.open || !target) return;
  if (!afterPick && (!usingKeys || target !== document.activeElement)) return;
  const card = target.closest('.card');
  if (!card && target !== element('measure')) return;
  const sticky = getComputedStyle(pocket).position === 'sticky';
  const bottom = (sticky ? Math.min(window.innerHeight, pocket.getBoundingClientRect().top) : window.innerHeight) - 10;
  const top = 10;
  let rect = (card || target).getBoundingClientRect();
  if (card && rect.height > bottom - top) {
    const name = card.querySelector('.name-price').getBoundingClientRect();
    const control = target.getBoundingClientRect();
    rect = {
      top: Math.min(control.top, name.top),
      bottom: Math.max(control.bottom, name.bottom)
    };
    if (rect.bottom - rect.top > bottom - top) rect = control;
  }
  if (afterPick && rect.bottom <= bottom) return;
  if (rect.top < top) window.scrollBy(0, Math.floor(rect.top - top));
  else if (rect.bottom > bottom) window.scrollBy(0, Math.ceil(rect.bottom - bottom));
}

function scheduleExposure(target) {
  if (usingKeys) requestAnimationFrame(() => expose(target));
}

document.addEventListener('pointerdown', () => { usingKeys = false; }, true);
document.addEventListener('keydown', () => { usingKeys = true; }, true);
document.addEventListener('focusin', event => scheduleExposure(event.target));

grid.addEventListener('change', event => {
  choice = findBag(event.target.value);
  showChoice();
  announce(choice === confirmed
    ? `확정 쪽지와 같아요. ${confirmed.name} ${confirmed.code}`
    : `${choice.name} ${choice.code} 선택, 적용 전입니다. 현재 쪽지는 ${confirmed.name} ${confirmed.code}입니다.`);
  if (usingKeys) scheduleExposure(event.target);
  else expose(event.target, true);
});
grid.addEventListener('click', event => {
  const button = event.target.closest('button[data-detail]');
  if (!button) return;
  const bag = findBag(button.dataset.detail);
  openSheet(button, bag.name + ' 상세', details(bag));
});
element('measure').addEventListener('click', event => {
  openSheet(event.currentTarget, '찬통 재는 법', measuring());
});
element('close').addEventListener('click', () => sheet.close());
sheet.addEventListener('close', () => {
  if (returnTo && document.activeElement !== returnTo) returnTo.focus({preventScroll: true});
  scheduleExposure(returnTo);
});
element('apply').addEventListener('click', () => finish(true));
element('cancel').addEventListener('click', () => finish(false));

element('fields').innerHTML = landscape();
grid.innerHTML = bags.map(product).join('');
writeConfirmed();
showChoice();
window.addEventListener('pageshow', showChoice);
window.addEventListener('resize', () => scheduleExposure(document.activeElement));
