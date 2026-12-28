import { pathToFileURL } from 'node:url'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { outputFolder, settle, withBrowser } from '../../browser.mjs'

export const cases = {
  A: 'caption', B: 'cover', C: 'frame', D: 'clip', E: 'through', F: 'transparent',
  G: 'wrap', H: 'fit', I: 'faint', J: 'overflow', K: 'partial', L: 'same-ink'
}
export const colorProbe = '#title,#price{color:#e12955!important}'
const viewport = { width:390, height:844 }
export const settings = { viewport, locale:'ko-KR', deviceScaleFactor:1, reducedMotion:'reduce' }

// Local still life. Only the rightmost strip of the tabletop changes between images.
function stillLife(width, dark) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="156">
    <defs>
      <linearGradient id="wood"><stop stop-color="#bbcec3"/><stop offset="1" stop-color="#dbe7dc"/></linearGradient>
      <linearGradient id="cloth"><stop stop-color="#772d23"/><stop offset=".055" stop-color="#df5b38"/>
        <stop offset=".08" stop-color="#c84225"/><stop offset="1" stop-color="#e25c38"/></linearGradient>
    </defs>
    <rect width="${width}" height="156" fill="url(#wood)"/>
    ${dark ? '<rect x="96" width="24" height="156" fill="#18382c"/>' : ''}
    <path fill="#1b463a" opacity=".2" d="M10 18H93V145H10Z"/>
    <path fill="#864435" d="M6 13H89V142H6Z"/>
    <path fill="#f7dfa3" d="M10 12H88V140H10Z"/>
    <path fill="url(#cloth)" d="M6 11H89V138H6Z"/>
    <g stroke="#f9db99" fill="none">
      <path d="M23 27H48M23 31H43M69 121H79"/>
      <path d="M23 81V68A27 27 0 0 1 77 68V81Z" fill="#f9db99"/>
      <path d="M22 90Q36 83 50 90T78 90M22 98Q36 91 50 98T78 98M22 106Q36 99 50 106T78 106"/>
    </g>
    <circle cx="50" cy="65" r="10" fill="#9a341f"/>
  </svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

export async function show(page, mode) {
  const title = mode === 'wrap' ? '비 오는 날의 서점과 오래된 극장 앞에서' : '비 오는 날의 서점'
  const photo = stillLife(mode === 'transparent' ? 96 : mode === 'partial' ? 114 : 120, mode === 'same-ink')
  await page.setContent(`<!DOCTYPE html><html lang="ko"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>나루문고 | 신간</title>
    <style>
      body{margin:0 auto;max-width:500px;background:#fffdf7;color:#18382c;font:16px/1.5 sans-serif}
      main{margin:0 20px}
      header,footer{display:flex;justify-content:space-between;align-items:baseline}
      header{border-bottom:1px solid;padding:18px 0 12px;font-size:14px}
      header b{font-size:20px;letter-spacing:-1px}
      h1{margin:25px 0 16px;font-size:26px}
      article{position:relative;min-height:156px}
      figure{position:absolute;left:0;top:0;width:120px;margin:0;z-index:1}
      img{display:block;width:120px;height:156px;object-fit:cover;object-position:left}
      section{position:relative;margin-left:104px;padding-top:28px}
      h2{margin:0;font-size:17px;line-height:28px;word-break:keep-all}
      p{margin:14px 0 0 4px;font:bold 22px/32px sans-serif}
      button{width:100%;margin:20px 0 14px;padding:13px;border:0;background:#18382c;color:white;font:600 16px sans-serif}
      footer{font-size:14px;color:#50675f}
      output{display:block;margin-top:12px}
      .fit img,.clip img,.overflow img{width:96px}
      .frame figure{width:96px;overflow:hidden}
      .through figure{pointer-events:none}
      .caption section,.same-ink section{z-index:2}
      .clip h2{clip-path:inset(0 0 0 16px)}
      .clip p{clip-path:inset(0 0 0 12px)}
      .overflow section{overflow:hidden;margin-left:120px}
      .overflow h2{margin-left:-16px}
      .overflow p{margin-left:-12px}
      .wrap section{padding-top:128px}
      .faint img{opacity:.97}
    </style>
    <body class="${mode}"><main>
      <header><b>나루문고</b><span>독립출판</span></header>
      <h1>이번 주 새 책</h1>
      <article>
        <figure><img src="${photo}" alt="주홍색 표지에 파도와 해가 그려진 책"></figure>
        <section><h2 id="title">${title}</h2><p id="price">18,600원</p></section>
      </article>
      <button type="button">한 권 담기</button>
      <footer><span>소설 · 양장본</span><span>국내 배송비 포함</span></footer>
      <output></output>
    </main>
    <script>
      document.querySelector('button').onclick=()=>{
        document.querySelector('output').value = document.querySelector('h2').innerText
          + ' · ' + document.querySelector('p').innerText + ' 한 권 담음'
      }
    </script></body></html>`)
  await page.locator('img').evaluate(img => img.decode())
  await settle(page)
}

export async function hideImage(page) {
  const style = await page.addStyleTag({content:'article img{visibility:hidden!important}'})
  await settle(page)
  return style
}

// The visual pass deliberately runs separately, without producing any detector output.
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const engine = process.argv[2] || 'chromium'
  const variant = process.argv[3] || ''
  const suffix = {'':'','--without-image':'-hidden','--cart':'-cart','--color':'-color'}
  if (!Object.hasOwn(suffix,variant)) throw Error('Unknown view')
  const out = await mkdtemp(join(await outputFolder('work/continuity'),'cue-'))
  console.log(relative(process.cwd(),out))
  await withBrowser(engine, async browser => {
    const page = await browser.newPage(settings)
    for (const [id,mode] of Object.entries(cases)) {
      await show(page, mode)
      if (variant === '--without-image') await hideImage(page)
      if (variant === '--cart') {
        await page.getByRole('button',{name:'한 권 담기'}).click()
        await settle(page)
      }
      const style = variant === '--color' ? colorProbe : undefined
      const name = `${engine}-${id}${suffix[variant]}.png`
      await writeFile(join(out,name),await page.screenshot({style}),{flag:'wx'})
    }
  })
}
