'use strict';

const products = [
  {
    id: 'DT-17', name: '물총새', price: '34,000원', size: [22, 14, 16],
    how: '세 면 지퍼 · 짧은 손잡이', use: '반찬통 두 개를 나란히',
    look: '짧은 손잡이가 달린 네모난 상자 앞에 긴 부리의 물총새가 앉아 있어요.',
    detail: '뚜껑이 세 면 지퍼로 활짝 열려 반찬통 두 개를 나란히 꺼내기 좋아요.',
    care: '바닥판을 빼고 손세탁하세요.',
    drawing: kingfisher
  },
  {
    id: 'DT-21', name: '뜸부기', price: '34,000원', size: [22, 14, 16],
    how: '자석 단추 · 긴 어깨끈', use: '자전거를 끌 때 편하게',
    look: '둥근 덮개 끝에 뜸부기가 걸어갑니다.',
    detail: '한 손으로 자석 단추를 열 수 있고 긴 끈으로 어깨에 메서 자전거를 끌 때 편해요.',
    care: '끈을 떼고 손세탁하세요.',
    drawing: rail
  },
  {
    id: 'DT-36', name: '왜가리', price: '38,000원', size: [14, 14, 26],
    how: '조임끈 · 키 큰 주머니', use: '보온 죽통을 세워서',
    look: '키 큰 복주머니 옆솔기를 따라 왜가리가 긴 목을 뻗고 있어요.',
    detail: '윗부분을 끈으로 조여 보온 죽통을 세워 다니기 좋아요.',
    care: '안감만 뒤집어 물수건으로 닦으세요.',
    drawing: heron
  },
  {
    id: 'DT-42', name: '제비', price: '38,000원', size: [28, 18, 12],
    how: '양쪽 손잡이 · 낮고 넓게', use: '긴 김밥통을 눕혀서',
    look: '낮고 넓은 가방의 윗면에 제비 한 쌍이 날아요.',
    detail: '양쪽 손잡이를 모아 들면 김밥 한 줄을 길게 담은 통도 눕혀 갈 수 있어요.',
    care: '겉감은 마른 솔로 털어 주세요.',
    drawing: swallow
  }
];

// Small, uneven stitches, overprinted colours and a fine canvas weave.
function cloth(id) {
  return `<defs>
    <filter id="ink-${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.68" numOctaves="3" result="grain" seed="37"/>
      <feColorMatrix in="grain" type="saturate" values="0"/>
      <feComponentTransfer>
        <feFuncR type="linear" slope="1.55" intercept="-.24"/>
        <feFuncG type="linear" slope="1.55" intercept="-.24"/>
        <feFuncB type="linear" slope="1.55" intercept="-.24"/>
        <feFuncA type="linear" slope="0" intercept=".31"/>
      </feComponentTransfer>
      <feComposite in2="SourceGraphic" operator="in"/>
      <feBlend in2="SourceGraphic" mode="overlay"/>
    </filter>
    <pattern id="weave-${id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-4)">
      <path d="M0 .5H4M.5 2v2M2.5 0v2" stroke="#fffadc" stroke-width=".7" opacity=".3"/>
      <path d="M0 2.5H4M.5 0v2M2.5 2v2" stroke="#251a13" stroke-width=".55" opacity=".22"/>
    </pattern>
    <pattern id="pique-${id}" width="8" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(25)">
      <path d="M0 1H5M4 3.5H8" stroke="#fff7d0" stroke-width="1.2" opacity=".23"/>
    </pattern>
  </defs>`;
}

function seam(shape, colour = '#fcedbc', width = 1.6, dash = '4 4') {
  return `<path d="${shape}" stroke="${colour}" stroke-width="${width}" stroke-dasharray="${dash}" fill="none"/>`;
}

function strap(shape, shade, face, thread, width) {
  return `<g fill="none">
    <path d="${shape}" stroke="${shade}" stroke-width="${width+2}"/>
    <path d="${shape}" stroke="${face}" stroke-width="${width}"/>
    <path d="${shape}" stroke="${thread}" stroke-width="${width-5}" stroke-dasharray="1 2" opacity=".25"/>
    ${seam(shape, thread, 1.1, '4 5')}
  </g>`;
}

function bagArt(product, detail = false) {
  const id = (detail ? 'more-' : 'bag-') + product.id;
  return `<figure class="art">
    <svg viewBox="0 0 340 266" role="img" aria-label="${product.look}" xmlns="http://www.w3.org/2000/svg">
      ${cloth(id)}
      <g stroke-linejoin="round" stroke-linecap="round" filter="url(#ink-${id})">
        ${product.drawing(id)}
      </g>
    </svg>
  </figure>`;
}

function kingfisher(id) {
  const body = 'M35 92 Q33 77 47 73 L119 48 Q130 44 148 46 L288 62 Q305 65 304 80 L300 198 Q301 210 289 216 L226 241 Q214 246 192 243 L49 225 Q34 223 34 208 Z';
  const pocket = 'M39 116 L214 135 Q224 137 223 149 L220 226 Q220 237 208 237 L54 219 Q41 217 41 207 Z';
  const handle = 'M108 76 C113 55 111 26 137 22 Q157 19 190 27 Q207 31 206 55 L207 87';
  return `
    <path fill="#e7e1ce" d="M21 220 110 192 316 205 241 242 193 250 77 238Z"/>
    <path fill="#cbc4ac" d="M33 217 188 207 295 210 217 243 196 246Z"/>
    <path d="${body}" fill="#d39637" stroke="#925722" stroke-width="2"/>
    <path fill="#af6726" d="M231 111 301 80 299 204Q295 213 285 216L217 243Q225 239 225 226Z"/>
    <path fill="#925221" d="M235 126L230 223 248 197 241 215 279 206 240 226 285 215 218 241Q226 233 225 212Z"/>
    <path fill="#ecb853" d="M37 104L182 124 220 130 224 210 220 225 207 239 88 224 46 220 37 201Z"/>
    <path fill="#e3a03e" d="M198 135Q221 140 217 171L213 154 214 199 209 223 217 215 212 237 55 218 44 208 63 212 47 201 76 211 193 220 174 216 202 214Z"/>
    <path d="${pocket}" stroke="#b27624" fill="none" stroke-width="2"/>
    ${seam('M47 130 47 206 Q47 213 58 214L206 232 Q215 233 215 224L217 147M239 137 235 219 287 199 291 110')}
    <path d="M36 97 34 87 Q34 76 45 74L123 48 Q130 44 148 46L290 61 Q303 63 305 75L304 89 236 119 222 120 42 102Z" fill="#efbc54"/>
    <path d="M34 91Q34 77 47 75L216 95Q228 96 236 94L303 69 305 89 236 119 221 121 45 102Z" fill="#da8f2f"/>
    <path fill="#ba7028" d="M229 96 302 70 305 89 229 119Z"/>
    <path d="M35 89Q35 76 46 76 L214 96 Q228 99 241 93 L300 69" stroke="#935821" fill="none" stroke-width="2.6"/>
    ${seam('M42 86 220 107 Q228 108 238 103L300 78')}
    <path d="M35 100L216 121Q225 124 236 120L304 92" fill="none" stroke="#323d3b" stroke-width="10"/>
    ${seam('M35 100L216 121Q225 124 236 120L304 92','#edd596',3.3,'1 4')}
    <path d="M229 125 229 224Q228 239 215 243" fill="none" stroke="#805223" stroke-width="2.5"/>
    <path d="M262 113q-2 12 6 11t2-12Z" fill="none" stroke="#2c3632" stroke-width="4"/>
    <path fill="#263e3a" d="M267 122L278 127 273 157Q262 162 256 153L262 125Z"/>
    <path stroke="#ddc08c" fill="none" d="M272 131 268 150 262 149 266 129Z" stroke-width="2"/>
    <path fill="#ae7529" d="M87 77 118 68 221 78 249 82 230 93Z"/>
    ${strap(handle,'#192e30','#344f4d','#f2ddae',15)}
    <path fill="#283f3c" d="M91 78 100 66 119 67 123 81ZM190 86 202 77 222 78 228 90Z"/>
    ${seam('M94 76 114 78 118 73M195 85 218 87 221 82','#efd69c',1.4,'3 3')}
    <path d="${body}" fill="url(#weave-${id})" opacity=".79"/>
    <path fill="#774922" d="M56 197Q136 215 201 201L184 207 189 210 169 210 155 214 127 213 128 218 113 211 70 206Z"/>
    <path fill="#415e41" d="M68 202Q54 196 52 181Q65 184 68 202M73 207Q57 204 51 212Q61 216 73 207M179 206Q188 188 203 190Q196 201 179 206"/>
    <path d="M128 195 131 207 126 209M143 196 148 207 143 210" fill="none" stroke="#a13f1d" stroke-width="4"/>
    <path fill="#174f60" d="M102 181 65 194 93 193 80 201 121 190Z"/>
    <path fill="#103a46" d="M90 185Q96 171 113 154L104 150 118 146Q123 127 145 128Q162 128 168 143L210 155 164 154 Q159 164 161 176Q163 202 135 202Q115 201 102 193Z"/>
    <path fill="#d85b28" d="M114 179 156 153Q166 176 156 192Q143 208 118 196Z"/>
    <path fill="#faf0ce" d="M145 154 163 153Q158 161 161 172L153 177 143 167 135 169Z"/>
    <path fill="#169393" d="M104 144 116 142 108 136 127 137 120 129Q153 117 168 142L155 144 143 142 144 148 127 146 115 151Z"/>
    <path fill="#146780" d="M79 191Q112 149 129 151Q144 152 141 167Q135 185 110 190Z"/>
    <path fill="#239a9c" d="M87 183Q99 161 121 153L135 154 122 160Z"/>
    <path fill="#f3c36c" d="M131 147 143 148 153 152 144 157 127 151Z"/>
    <path fill="#252f32" d="M160 143 211 155 159 152Z"/>
    <circle cx="151" cy="142" r="5.3" fill="#fff6d2"/>
    <circle cx="152" cy="142" r="3.8" fill="#122b30"/>
    <path d="M109 174 123 165M99 185 124 173M114 183 130 176" fill="none" stroke="#73bdba" stroke-width="2.2"/>
    ${seam('M88 187Q100 166 119 157M122 137Q141 126 159 138M158 173Q158 194 139 198','#fcdb99',1.3,'2 3')}
    <path fill="#ffebc2" d="M33 158 48 160 48 179 33 176Z"/>
    ${seam('M38 163 38 176','#a14b2a',2.5,'2 2')}
  `;
}

function rail(id) {
  const body = 'M50 125Q52 105 69 100L222 79Q277 74 286 123L295 190Q295 212 280 218L109 243Q59 249 56 219Z';
  const flap = 'M52 122Q51 100 78 95L231 75Q256 72 271 85Q249 89 247 115L246 151Q242 190 191 199L114 210Q62 217 57 178Z';
  const strapLine = 'M54 153Q33 149 35 130C39 90 67 42 118 23Q162 8 201 18C235 25 270 51 275 111';
  return `
    <path fill="#e7dfca" d="M38 241 64 215 272 192 315 218 194 242 97 251Z"/>
    <path fill="#ccc3aa" d="M61 236 110 241 261 209 288 216 223 233 99 244Z"/>
    ${strap(strapLine,'#472f26','#783c28','#ffc67d',15)}
    <g transform="rotate(39 64 65)">
      <rect x="51" y="49" rx="3" width="26" height="33" fill="none" stroke="#764424" stroke-width="4"/>
      <rect x="51" y="49" rx="3" width="26" height="32" fill="none" stroke="#d5a251" stroke-width="3.2"/>
      <path d="M51 65H77" stroke="#db9e4a" stroke-width="4"/>
    </g>
    <path d="${body}" fill="#aa462b" stroke="#753122" stroke-width="2"/>
    <path d="M58 154 245 111 260 185 253 215 231 225 116 241Q65 250 59 223Z" fill="#cb5734"/>
    <path fill="#8c3725" d="M240 106Q261 86 270 116L294 188 277 215 251 219 244 197Z"/>
    <path fill="#b0492f" d="M273 137Q279 152 290 196L269 202Z"/>
    <path d="M263 118Q271 152 270 205L281 207M68 227Q87 240 109 236L235 216Q257 212 252 190L245 124" fill="none" stroke="#772f21" stroke-width="2.3"/>
    ${seam('M72 221 Q84 233 105 230L232 210Q250 207 246 190M280 167 288 202 277 209','#f9b270')}
    <path fill="#a94328" d="M56 139 246 104 246 164Q246 196 191 206L104 218Q58 223 56 180Z"/>
    <path d="${flap}" fill="#da6744" stroke="#8b3d28" stroke-width="2.3"/>
    <path fill="#ed8658" d="M57 128Q54 104 78 98L227 79Q250 75 264 84L236 87 94 107Q68 109 57 128"/>
    <path fill="#c35b38" d="M63 174Q72 202 104 201L187 190Q231 180 242 152Q239 189 185 198L115 207Q69 215 63 174"/>
    ${seam('M59 127 65 178Q70 208 113 202L189 191Q236 183 238 149L239 115Q240 93 250 87L85 108','#ffcb94')}
    <path d="${body}" fill="url(#weave-${id})"/>
    <g transform="rotate(-8 148 190)">
      <path d="M134 168Q149 165 162 168L162 204Q148 216 134 204Z" fill="#793927" stroke="#632f23" stroke-width="1.8"/>
      ${seam('M138 199V171H158V199','#db9f70',1,'3 3')}
      <circle cx="148" cy="191" r="10.5" fill="#482b22"/>
      <circle cx="147" cy="190" r="8.5" fill="#e8b55a" stroke="#82532d"/>
      <path d="M142 191Q143 185 150 185" stroke="#ffe7a3" stroke-width="2.5" fill="none"/>
    </g>
    <path d="M277 97 280 121" stroke="#713928" stroke-width="17"/>
    <path d="M267 120 287 117 291 136 270 139Z" fill="none" stroke="#63351d" stroke-width="6"/>
    <path d="M267 120 287 117 291 136 270 139Z" fill="none" stroke="#e4ae52" stroke-width="3.8"/>
    <path d="M269 136 290 133 295 164 276 167Z" fill="#723b27"/>
    ${seam('M275 140 288 157 280 160 286 138','#fac589',1.4,'3 3')}
    <path fill="#fae7bd" d="M48 148 65 146 67 164 50 167Z"/>
    ${seam('M54 152 55 162','#a34c29',2.4,'2 2')}
    <g transform="translate(11 -2) rotate(-7 176 140)">
      <path d="M183 153 190 161 186 180 196 180M165 151 162 164 143 166 138 176" fill="none" stroke="#734026" stroke-width="5"/>
      <path d="M183 153 190 161 186 180 196 180M165 151 162 164 143 166 138 176" fill="none" stroke="#f4c365" stroke-width="3.4"/>
      <path d="M116 123 128 138Q155 178 193 152Q205 144 203 117L229 111 204 106Q201 94 187 95Q173 95 171 116L152 115Z" fill="#213339" stroke="#202f32" stroke-width="1.8"/>
      <path d="M190 97Q186 86 194 85Q202 85 202 101L201 110 214 110 198 114 190 110Z" fill="#aa2319" stroke="#7c291f" stroke-width="1.5"/>
      <path fill="#f8d277" d="M202 106 229 111 201 117Z"/>
      <path fill="#693d2e" d="M128 119Q158 108 177 121Q189 135 175 147Q156 157 135 144L118 129 138 133Z"/>
      <path fill="#a45b33" d="M128 120Q171 106 178 131L164 124 168 131 154 125 152 128Z"/>
      <circle cx="190" cy="105" r="5" fill="#f8d998"/>
      <circle cx="191" cy="105" r="3.2" fill="#142329"/>
      <path d="M141 132 148 135M150 129 160 134M160 140 166 142M141 141 149 144M169 131 175 135" fill="none" stroke="#e2b37b" stroke-width="2.4"/>
      ${seam('M124 128Q145 155 169 154M195 142 187 151M179 114Q179 103 187 100','#f1dec0',1.5,'2 4')}
    </g>
    <path d="M85 196Q98 182 123 179M93 193 76 164M95 188 112 152M82 183 77 188" stroke="#fccb82" fill="none" stroke-width="2"/>
    <path d="M96 191Q96 163 113 154Q112 173 96 191M91 186Q75 182 75 162Q87 168 91 186M101 190Q107 177 128 177Q119 189 101 190" fill="#723d26"/>
  `;
}

function heron(id) {
  const body = 'M110 60Q104 46 91 33L94 16Q105 10 120 18Q130 6 147 13Q164 2 184 14Q199 10 215 20Q232 14 244 25L241 38Q226 46 226 61Q227 70 235 87L246 128Q255 177 255 217Q255 240 216 244Q179 248 119 242Q80 237 80 212L85 140Q91 92 110 60Z';
  return `
    <path d="M63 237 84 219 241 213 284 237 215 252 108 247Z" fill="#e3decb"/>
    <path d="M83 232 104 225 245 225 259 235 207 248 146 246Z" fill="#cac3ad"/>
    <path d="${body}" fill="#396753" stroke="#284537" stroke-width="2"/>
    <path d="M94 18Q106 13 120 21Q137 13 146 18Q163 9 181 19Q193 14 212 24Q230 19 242 26L237 35Q222 29 213 34L203 29Q189 35 178 27Q158 23 145 31Q130 23 122 29L101 33Z" fill="#163c36"/>
    <path d="M96 20Q104 34 118 42L127 57 132 53 124 30 144 24 149 48 159 58 164 27Q176 17 186 34L183 53 191 49 206 20 214 25 206 51 224 34 243 25 239 40 227 48 220 66 114 58Z" fill="#497f64"/>
    <path d="M109 47 125 57 120 31 126 40 133 56 146 55 138 24 151 54 159 60 164 29 171 54 186 52 191 27 192 51 208 45 207 54 232 35 223 63 113 63Z" fill="#234f42"/>
    ${seam('M97 27 Q108 38 123 36M129 30 139 29M153 33Q168 24 182 35M189 27 198 30M210 34 225 32','#c5cf9a',1.4)}
    <path d="M111 65 220 63Q237 107 228 153L225 224Q224 243 198 244L116 239Q82 236 81 210L88 140Q94 94 111 65Z" fill="#467b61"/>
    <path d="M214 64Q246 132 232 225Q243 220 251 213L237 236 211 241Q224 225 215 172L207 107Z" fill="#245448"/>
    <path d="M210 65Q197 128 204 198L211 235" fill="none" stroke="#1e4f3f" stroke-width="2.7"/>
    <path d="M203 65Q188 141 197 200L204 232" fill="none" stroke="#80a57f" stroke-width="1.9"/>
    ${seam('M217 69Q206 138 211 188L219 230M91 206Q88 232 125 234L196 238Q232 240 246 224','#c2cd9d',1.4)}
    <path d="M94 183 106 95 117 72 127 73Q105 117 100 164L101 215 92 193 88 209Z" fill="#305d47"/>
    <path d="M116 148Q127 94 141 73L145 91 136 129 132 185 126 136ZM169 69 177 87 171 163 165 116 162 153 160 88Z" fill="#619478"/>
    <path d="M98 142Q112 79 127 66L118 96ZM134 148Q143 82 155 70L144 93ZM180 67 184 116 176 99Z" fill="#2b5a48"/>
    <path d="M85 201 111 225 101 210 124 223 162 225 180 231 128 234 103 229 89 221Z" fill="#28533e"/>
    <path d="M105 52Q162 63 229 54L230 72Q171 82 106 70Z" fill="#33614b" stroke="#164334" stroke-width="1.5"/>
    ${seam('M107 55Q178 65 227 57M111 66Q160 77 227 68','#c7d5a2',1.4)}
    <path d="${body}" fill="url(#weave-${id})"/>
    <path d="M228 62Q281 78 265 118Q246 142 240 124Q239 116 258 103L270 97" fill="none" stroke="#674825" stroke-width="6"/>
    <path d="M228 62Q281 78 265 118Q246 142 240 124Q239 116 258 103L270 97" fill="none" stroke="#dfaa4d" stroke-width="4.5"/>
    <path d="M224 61Q175 69 110 61Q73 73 60 109Q52 134 67 143Q80 151 83 126Q86 105 108 65Q56 101 64 154L72 167" fill="none" stroke="#744821" stroke-width="7"/>
    <path d="M224 61Q175 69 110 61Q73 73 60 109Q52 134 67 143Q80 151 83 126Q86 105 108 65Q56 101 64 154L72 167" fill="none" stroke="#e9b756" stroke-width="4.8"/>
    ${seam('M218 60Q180 68 110 60Q72 72 59 109Q51 134 67 142Q79 150 82 125Q85 105 107 64Q55 100 63 154','#fff2bc',1.4,'2 4')}
    <path d="M65 155 75 152 84 169 72 175Z" fill="#9a5228"/>
    <path d="M96 57 113 65 105 80 88 73Z" fill="#976130" stroke="#66411d" stroke-width="1.6"/>
    <path d="M98 63 107 67 103 74 94 70Z" fill="#c88639"/>
    <path d="M79 180 93 181 90 199 77 198Z" fill="#f3e7b9"/>
    ${seam('M84 185 83 194','#a14b2a',2.5,'2 2')}

    <path d="M178 183 175 215 160 217M194 185 199 219 184 220" fill="none" stroke="#343b31" stroke-width="4.8"/>
    <path d="M178 183 175 215 160 217M194 185 199 219 184 220" fill="none" stroke="#e2b960" stroke-width="2.8"/>
    <path d="M216 189Q188 148 188 138Q188 127 198 113Q214 88 190 82Q171 78 166 94L132 107 171 102Q182 108 191 98Q190 108 176 122Q158 139 163 167Q169 195 201 188L226 202Z" fill="#fff3d8" stroke="#264441" stroke-width="1.7"/>
    <path d="M161 95 129 108 171 102 174 97Z" fill="#efbb4a" stroke="#453d26" stroke-width="1.3"/>
    <path d="M172 87Q192 75 205 93L225 89 210 99 227 101 202 104Q194 85 172 87" fill="#1e3440"/>
    <circle cx="179" cy="92" r="4" fill="#e7ad3e"/>
    <circle cx="179" cy="92" r="2.3" fill="#213037"/>
    <path d="M192 98Q196 109 181 126Q167 143 174 154L183 147Q180 130 195 113Z" fill="#a5b4a8"/>
    <path d="M175 157Q182 140 197 152Q218 163 226 202L204 188 193 190Q177 182 175 157" fill="#6e8c94"/>
    <path d="M185 164Q197 178 215 179L225 198 202 184 194 185Z" fill="#253f4c"/>
    <path d="M181 154 190 169M191 154 201 166M198 158 206 169" stroke="#d4ddd1" stroke-width="2.8"/>
    ${seam('M186 85Q205 86 194 111M173 133Q154 168 184 184M189 149Q210 155 220 188','#ebe2b7',1.5,'2 3')}
    <path d="M131 224 119 170M132 221 145 180M124 221 105 198" stroke="#d5bd72" fill="none" stroke-width="1.7"/>
    <path d="M119 176Q109 170 115 155Q125 161 119 176M145 189Q140 176 152 166Q154 180 145 189M125 221Q103 219 102 202Q113 202 125 221M130 218Q135 197 151 195Q148 211 130 218" fill="#e0c671"/>
  `;
}

function swallow(id) {
  const body = 'M24 142Q23 134 30 129L84 68Q93 57 116 59L298 75Q318 77 317 93L315 151Q315 164 308 172L261 223Q255 231 236 229L47 212Q27 211 26 196Z';
  const top = 'M25 135 84 69Q93 58 117 60L294 75Q322 77 314 97L259 162Q249 173 227 169L45 154Q24 153 25 135Z';
  const front = 'M68 161 66 188Q65 223 92 232Q122 242 158 240Q201 237 203 200L206 173';
  const bird = `
    <path d="M-51 6 -24 -2Q-42 -18 -44 -41Q-30 -28 -7 -22L6 -9Q19 -19 26 -12L44 -13 27 -6Q23 3 8 7Q-3 26 -20 35Q-15 23 -16 8L-52 22 -30 4Z" fill="#172e44" stroke="#122837" stroke-width="1.6"/>
    <path d="M-27 1 9 -5 18 -1Q9 9 -13 6L-33 13Z" fill="#fff8de"/>
    <path d="M9 -4Q13 -12 23 -8L22 -3 16 0Z" fill="#bf4729"/>
    <circle cx="20" cy="-11" r="1.8" fill="#fff7d1"/>
    <path d="M-36 -30 -19 -17M-28 -31 -14 -21M-13 26 -2 12M-12 18 -7 12" stroke="#496777" stroke-width="2.5" fill="none"/>
    ${seam('M-40 -35Q-27 -24 -10 -21L4 -9M4 7 -16 31M-37 15 -25 6','#e3dfc6',1.1,'2 3')}
  `;
  return `
    <path d="M10 209 125 188 323 170 273 226 207 245 80 240Z" fill="#e3deca"/>
    <path d="M20 204 94 201 277 210 257 229 210 232 101 222Z" fill="#ccc3ac"/>
    ${strap('M126 77Q127 36 163 31Q203 25 237 44Q260 55 257 93','#7b552f','#e0bc7c','#fff6d0',17)}
    <path d="${body}" fill="#47667d" stroke="#21384b" stroke-width="2"/>
    <path d="M28 147 254 165 249 220 235 227 48 208Q31 208 29 190Z" fill="#7397af"/>
    <path d="M256 160 314 94 312 161 258 220Z" fill="#435a78"/>
    <path d="M26 181Q36 209 53 206L238 219 252 211 246 225 47 211Q29 210 26 195Z" fill="#537897"/>
    <path d="M258 214 278 171 299 140 293 160 310 144 304 168Z" fill="#324e6a"/>
    <path d="M257 161Q263 202 249 227M289 130 286 179 268 201" stroke="#2f435c" fill="none" stroke-width="2.3"/>
    ${seam('M33 182Q30 202 48 204L239 221Q248 222 250 207L251 167M267 165 266 204 307 163 309 116','#cfe6df',1.5)}
    <path d="M25 141 84 78 297 83 316 93 315 109 261 173Q253 184 227 181L43 165Q21 163 25 141Z" fill="#28455a"/>
    <path d="${top}" fill="#8fb3c5" stroke="#28475c" stroke-width="2.2"/>
    <path d="M26 136Q22 150 49 153L230 169Q247 173 258 159L315 93" stroke="#41657a" fill="none" stroke-width="5.5"/>
    ${seam('M29 147Q34 159 48 159L227 175Q248 180 262 167L314 103','#dfdbc1',2.2,'1 4')}
    ${seam('M35 136 91 72Q100 65 114 66L294 82Q311 83 306 94L253 156Q246 165 225 161L55 146Q37 145 35 136Z','#f8edd1',1.5)}
    <path fill="#b2cfdb" d="M51 129 98 72 207 81 173 82 107 81 84 109 92 95Z"/>
    <path d="${body}" fill="url(#weave-${id})"/>
    <path d="${top}" fill="url(#pique-${id})" opacity=".45"/>
    <g transform="translate(122 117) rotate(7) scale(1.02 .95)">${bird}</g>
    <g transform="translate(222 121) rotate(-6) scale(.89 .82)">${bird}</g>
    <path d="M284 128 296 134 298 145 289 147 282 137Z" fill="none" stroke="#c8b787" stroke-width="3"/>
    <path d="M288 144 301 139 312 158 300 166Z" fill="#222f43"/>
    <path d="M297 149 302 157" stroke="#d6c098" stroke-width="2"/>
    <path d="M27 174 43 175 43 193 27 192Z" fill="#ffedc7"/>
    ${seam('M33 179 33 190','#a5502c',2.4,'2 2')}
    ${strap(front,'#795d36','#edcf92','#fff6d6',16)}
    <path d="M55 154 80 156 79 181 54 179ZM194 166 219 168 217 194 191 192Z" fill="#dfb978" stroke="#866333" stroke-width="1.4"/>
    ${seam('M59 159 74 177 59 175 75 160ZM198 171 213 190 196 188 214 173Z','#fff2cd',1.6,'3 3')}
  `;
}

function field() {
  const rice = Array.from({ length: 20 }, (_, i) => {
    const x = 210 + i * 22;
    return `<path d="M${x} 196  ${345 + i * 8} 142  ${347 + i * 8} 142  ${x+8} 196Z"/>`;
  }).join('');
  const bank = Array.from({ length: 17 }, (_, i) =>
    `<path d="M${490 + i*14} 198q${i%2 ? -25 : 12} -2 ${i%3 ? -13 : 20} -${14+(i*7)%22}l3 21 6 -11 -2 25Z"/>`
  ).join('');
  const grove = Array.from({length: 8}, (_, i) => {
    const x = 469 + i * 12;
    const y = 126 - ((i * 5) % 7) * 4;
    return `<path d="M${x} 133 Q${x-12} 126 ${x+1} ${y-17} Q${x+16} 130 ${x} 133Z" fill="${i%2 ? '#386551' : '#568166'}"/>`;
  }).join('');
  return `<svg viewBox="0 0 724 190" xmlns="http://www.w3.org/2000/svg">
    ${cloth('field')}
    <g filter="url(#ink-field)">
      <circle cx="478" cy="72" r="49" fill="#e2914d"/>
      <path d="M383 74 434 68 465 71 498 71 472 75 415 76ZM490 48 548 44 572 48 601 49 553 51Z" fill="#faf4dd"/>
      <path d="M129 128Q172 117 216 102L249 105Q285 79 329 84L365 91 416 79 442 88 473 100Q528 95 574 65L608 71 630 61 666 75 681 88 718 106 708 141 176 147Z" fill="#bdcab1"/>
      <path d="M254 119 310 110Q346 89 370 100L399 105 426 118 458 110Q487 93 524 95L543 102 571 90 591 93 642 78 665 89 683 91 715 110 721 136 475 141Z" fill="#88a98c"/>
      <path d="M60 149Q106 137 121 133L154 135 175 130 205 130 254 119 319 124 330 119 368 118 407 126 476 129 570 124Q618 107 674 112L711 115 717 137 464 148 256 146Z" fill="#65916f"/>
      <path d="M114 145 198 134 262 128 405 131 698 122 712 176 447 191H39Z" fill="#d9be64"/>
      <path d="M416 130 353 140 233 144 74 162 83 153 222 136ZM363 147 482 137 692 132 565 144 507 144Z" fill="#f4db90"/>
      <path d="M224 153 552 140 702 137 687 144 477 149 322 152 125 178 130 163Z" fill="#7f9c52"/>
      <path d="M495 147 717 143 717 180 571 192 498 168 340 162Z" fill="#a7af5a"/>
      <g fill="#f8dc8c">${rice}</g>
      <path d="M356 132Q456 129 544 136Q604 142 418 158Q291 169 291 190H351Q317 175 491 158Q632 142 551 134Q474 129 356 132Z" fill="#fbf0d3"/>
      <path d="M18 184 128 158 159 163 294 139 255 154 169 166 99 189H26Z" fill="#a8b15c"/>
      <path d="M30 181 72 151 123 151 222 164 171 174 140 198H12Z" fill="#78934f"/>
      <path d="M0 190 62 174 115 184 167 164 231 172 268 168 244 187 213 191Z" fill="#567d50"/>
      <path d="M34 190 90 183 105 176 133 185 191 178 212 198Z" fill="#315f4c"/>
      <path d="M427 192Q496 162 554 160L606 159 658 145 719 139 715 196Z" fill="#568658"/>
      <path d="M461 198 510 177 563 177 593 166 653 161 714 149 723 190Z" fill="#345f4d"/>
      <g fill="#2b5344">${bank}</g>
      ${grove}
      <path d="M416 115 435 102 461 108 464 131 416 131Z" fill="#fff3ce"/>
      <path d="M405 117 427 98 458 100 473 116 444 116 430 105 420 116Z" fill="#a8492b"/>
      <path d="M444 116 465 116 465 131 444 131Z" fill="#cf9655"/>
      <path d="M429 122h8v9h-8Z" fill="#244f41"/>
      <g stroke="#35563f" stroke-width="3" fill="none"><path d="M617 149 620 72M620 127 602 91M618 124 648 92M121 163 121 108M122 142 100 124"/></g>
      <path d="M599 106Q571 86 603 77Q595 57 617 49Q643 51 641 74Q669 71 668 92Q664 119 639 110 621 99 599 106Z" fill="#38664d"/>
      <path d="M585 87Q573 69 599 68Q609 40 628 53L617 72 640 70 630 83 619 86 609 82Z" fill="#5a8353"/>
      <path d="M87 133Q72 118 90 111Q102 108 110 120Q91 97 121 91Q146 91 144 113Q164 129 133 132L118 122 104 136Z" fill="#436e52"/>
      <path d="M182 39Q204 32 217 46Q238 26 264 34Q232 37 220 56L214 54Q205 40 182 39ZM284 59Q298 48 316 58Q332 48 351 53Q330 55 317 66Q301 56 284 59ZM324 21Q338 13 350 23Q365 14 377 21Q362 19 351 30Q340 21 324 21Z" fill="#224a40"/>
    </g>
  </svg>`;
}

const byId = id => document.getElementById(id);
const shelf = byId('shelf');
const modal = byId('details');
const bar = document.querySelector('.slip');
const save = byId('save');
const cancel = byId('cancel');
const apply = byId('apply');

// A preview never owns the note. The dialog only reads the product it was given.
let current = products[1];
let choice = current;
let opener = null;
let keyboard = false;

function card(product) {
  return `<article class="bag" data-id="${product.id}" aria-label="${product.name}">
    <div class="tagline"><span class="code">${product.id}</span><span class="marker"></span></div>
    ${bagArt(product)}
    <div class="info">
      <div class="name">
        <button type="button" class="choose" aria-label="${product.name} 고르기" aria-pressed="false" aria-describedby="info-${product.id}">
          <span class="tick" aria-hidden="true">
            <svg viewBox="0 0 22 22"><path d="M5 11 9.5 15.5 17 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
          ${product.name}
        </button>
        <span class="price">${product.price}</span>
      </div>
      <div id="info-${product.id}">
        <p class="size">${product.size.join(' × ')} <span>cm</span></p>
        <p class="use"><b>${product.how}</b>${product.use}</p>
      </div>
      <button type="button" class="more" aria-haspopup="dialog" aria-controls="details" aria-label="${product.name} 상세 설명과 손질법">
        상세 · 손질법
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
      </button>
    </div>
  </article>`;
}

function summary(product) {
  return `<div class="who"><b>${product.name}</b><span>${product.id}</span><span class="cost">${product.price}</span></div>
    <div class="what">${product.how}</div>`;
}

function render(message = '') {
  const dirty = choice !== current;
  for (const node of shelf.children) {
    const picked = node.dataset.id === choice.id;
    const confirmed = node.dataset.id === current.id;
    node.classList.toggle('selected', picked);
    node.querySelector('.choose').setAttribute('aria-pressed', String(picked));
    const label = node.querySelector('.marker');
    label.textContent = confirmed ? '현재 쪽지' : picked ? '새로 선택' : '';
    label.classList.toggle('new', !confirmed && picked);
  }
  byId('current').innerHTML = summary(current);
  byId('candidate').innerHTML = dirty ? summary(choice) : `<span class="empty">${message || '다른 가방을 고르세요'}</span>`;
  save.setAttribute('aria-label', `현재 쪽지 ${current.name} ${current.id} TXT 받기`);
  cancel.disabled = apply.disabled = !dirty;
  byId('notice').textContent = dirty
    ? `${choice.name} 선택. 현재 쪽지는 ${current.name}입니다. 변경하려면 적용을 눌러 주세요.`
    : `${message} 현재 쪽지는 ${current.name}입니다.`;
}

function showDetails(product, trigger) {
  opener = trigger;
  byId('item').innerHTML = `
    ${bagArt(product, true)}
    <div class="code">${product.id}</div>
    <div class="name"><h2 id="detail-title">${product.name}<span class="sr"> 상세 설명</span></h2><span class="price">${product.price}</span></div>
    <p>${product.look} ${product.detail}</p>
    <dl>
      <dt>안쪽 치수</dt><dd>${product.size.join(' × ')} cm<small>바닥 가로 × 세로 × 가방 높이</small></dd>
      <dt>손질법</dt><dd>${product.care}</dd>
    </dl>`;
  modal.showModal();
  modal.scrollTop = 0;
}

function download(product) {
  const note = [
    '들참 · 내 가방 쪽지',
    '논둑의 새들',
    '',
    `새 이름  ${product.name}`,
    `품번  ${product.id}`,
    `판매가  ${product.price}`,
    `안쪽 치수  ${product.size.join(' × ')} cm (바닥 가로 × 세로 × 가방 높이)`,
    `손질법  ${product.care}`,
    '',
    product.look,
    product.detail,
    ''
  ].join('\r\n');
  const file = new Blob([note], {type: 'text/plain;charset=utf-8'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `들참-${product.id}.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

// Only keyboard navigation may reposition a card. A press can start anywhere on the bag.
document.addEventListener('pointerdown', () => { keyboard = false; }, true);
document.addEventListener('keydown', () => { keyboard = true; }, true);
shelf.addEventListener('focusin', event => {
  if (!keyboard || modal.open || event.target === opener) return;
  const card = event.target.closest('.bag');
  if (!card) return;
  const top = 12;
  const bottom = Math.min(innerHeight, bar.getBoundingClientRect().top) - 12;
  const block = [card, card.querySelector('.info'), event.target].find(node =>
    node.getBoundingClientRect().height <= bottom - top
  ) || event.target;
  const rect = block.getBoundingClientRect();
  if (rect.top < top) window.scrollBy(0, Math.floor(rect.top - top));
  else if (rect.bottom > bottom) window.scrollBy(0, Math.ceil(rect.bottom - bottom));
});

byId('scene').innerHTML = field();
shelf.innerHTML = products.map(card).join('');
for (const [index, node] of Array.from(shelf.children).entries()) {
  const product = products[index];
  node.querySelector('.choose').addEventListener('click', () => {
    choice = product;
    render();
  });
  const more = node.querySelector('.more');
  more.addEventListener('click', () => showDetails(product, more));
}
byId('close').addEventListener('click', () => modal.close());
modal.addEventListener('click', e => {
  if (e.target === modal) modal.close();
});
modal.addEventListener('close', () => {
  if (modal.open) return;
  opener?.focus({ preventScroll: true });
  opener = null;
});
save.addEventListener('click', () => download(current));
cancel.addEventListener('click', () => {
  choice = current;
  render('선택을 취소했어요');
  if (keyboard) save.focus({preventScroll: true});
});
apply.addEventListener('click', () => {
  current = choice;
  render('쪽지를 바꿨어요');
  if (keyboard) save.focus({preventScroll: true});
});
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--bar', bar.offsetHeight + 'px');
}).observe(bar);
render();
