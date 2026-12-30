import assert from 'node:assert/strict'
import test from 'node:test'
import {settle, withBrowser} from '../research/browser.mjs'
import {watchDownloads} from '../research/downloads.mjs'
import {visitFile} from '../research/local-file.mjs'

const rooms = [
  {name:'Window', floor:[480,360], price:'110,000원', image:'dawn.webp'},
  {name:'Patio',  floor:[360,480], price:'130,000원', image:'noon.webp'},
  {name:'Rouge',  floor:[540,400], price:'160,000원', image:'dusk.webp'}
]
const hours = ['09:00–11:00','14:00–16:00','18:00–20:00']
const size = pair => pair.join(' × ') + ' cm'
const offsets = [-1,0,1]
// Both axes around each boundary, then equal-area rotations and input limits.
const sizes = [
  ...rooms.flatMap(({floor:[w,d]}) => offsets.flatMap(x => offsets.map(y => [w+x,d+y]))),
  [420,340],[340,420],[540,320],[432,400],[400,432],[600,288],[300,576],
  [400,540],[360,600],[600,360],[50,50],[600,600],[50,600],[600,50]
]

function expected(floor, set) {
  const gaps = floor.map((n,i) => n-set[i])
  const status = gaps.some(n=>n<0) ? '넘침' : gaps.includes(0) ? '경계에 맞음' : '들어감'
  const totals = gaps.map(n => n<0 ? -n+' cm 부족' : n>0 ? n+' cm 여유' : '딱 맞음')
  const sides = gaps.map((n,i) => n>0 ? ['좌우','앞뒤'][i]+' 각 '+n/2+' cm' : '')
  return {status, totals, sides, over:gaps.map(n=>n<0)}
}

async function enter(page, [w,d]) {
  await page.fill('#wide', String(w))
  await page.fill('#deep', String(d))
}

async function checkPlans(page, set) {
  const actual = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.sheet'), card => {
      const one = selector => card.querySelector(selector)
      const all = selector => Array.from(card.querySelectorAll(selector))
      const labels = [one('.span-x'),one('.span-y')]
      const values = all('dd')
      const clip = one('clipPath')
      const view = one('.drawing svg').getBoundingClientRect()
      // Project SVG centrelines. Firefox includes strokes in a rect's client bounds.
      function box(el) {
        const {x,y,width,height} = el.getBBox()
        const m = el.getScreenCTM()
        return [m.a*x+m.e-view.x, m.d*y+m.f-view.y, m.a*width, m.d*height]
      }
      return {
        name:one('h3').innerText.replace(/^\d+\s*/,''), floor:one('.result p').innerText,
        axes:all('dt').map(el=>el.innerText),
        dims:labels.map(el=>Number(el.textContent)), status:one('strong').innerText,
        totals:values.map(el=>el.firstChild.textContent),
        sides:values.map(el=>el.querySelector('small')?.innerText || ''),
        over:labels.map(el=>el.matches('.over')), flagged:values.map(el=>el.matches('.over')),
        clip:['x','y','width','height'].map(k=>Number(one('clipPath rect').getAttribute(k))),
        linked:one('.fill').getAttribute('clip-path')==='url(#'+clip.id+')',
        view:[view.width,view.height], area:all('.base,.edge').map(box), set:all('.set').map(box),
        visible:all('.dimension span, .set, strong, dd, small').every(el=>el.getClientRects().length>0)
      }
    })
    return {cards, input:['wide','deep'].map(id=>Number(document.getElementById(id).value))}
  })
  assert.deepEqual(actual.input, set)
  assert.equal(actual.cards.length, rooms.length)
  const scale = actual.cards[0].view[0]/600
  assert.ok(scale>0)
  for (const [i,{name,floor}] of rooms.entries()) {
    const {area, set:layers, view, clip, ...result} = actual.cards[i]
    const label = name+' / '+size(set)
    const answer = expected(floor,set)
    const centered = ([w,d]) => [(600-w)/2,(600-d)/2,w,d]
    assert.deepEqual(clip,centered(floor),label)
    assert.deepEqual(result, {
      name, floor:size(floor), axes:['가로','깊이'], dims:floor,
      ...answer, flagged:answer.over, linked:true, visible:true
    }, label)
    function near(got, want) {
      assert.ok(got.every((v,j)=>Math.abs(v-want[j]*scale)<0.13), label+' / '+got+' vs '+want+' cm')
    }
    near(view,[600,600])
    assert.deepEqual([area.length,layers.length],[2,3])
    for (const rect of area) near(rect,centered(floor))
    for (const rect of layers) near(rect,centered(set))
  }
}

// Read the dialog in place so a test action cannot scroll a hidden receipt into view.
async function checkVisible(page, ids) {
  const clipped = await page.locator('#pad').evaluate((pad, selectors) => {
    const bounds = pad.getBoundingClientRect()
    const bar = pad.querySelector('.bar').getBoundingClientRect()
    return selectors.filter(id => {
      const el = pad.querySelector(id)
      const r = el.getBoundingClientRect()
      return !r.width || !r.height || r.top<Math.max(0,bar.bottom) || r.bottom>Math.min(bounds.bottom,innerHeight)+0.5 ||
        r.left<Math.max(0,bounds.left) || r.right>Math.min(bounds.right,innerWidth) ||
        !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })
  }, ids)
  assert.deepEqual(clipped, [])
}

async function save(page, downloads, opener, index, hour, set, keyboard=false) {
  const {name,floor,price,image} = rooms[index]
  const choice = await page.evaluate(() => [
    ...['room','hour'].map(key=>Number(document.querySelector('[name='+key+']:checked').value)),
    ...['#room','#figure','#fee','#price','.fine .note span'].map(key=>document.querySelector(key).textContent),
    document.querySelector('.poster img:not([hidden])').getAttribute('src')
  ])
  assert.deepEqual(choice,[index,hour,name,name,price,price,name+' 촬영 메모',image])
  assert.equal(await page.textContent('#slot'),'3월 20일 · '+hours[hour].replaceAll(':00','')+'시')
  await checkPlans(page,set)
  if (keyboard) await page.press(opener,'Enter')
  else await page.click(opener)
  assert.ok(await page.isVisible('#pad[open]'))
  const preview = await page.textContent('#contents')
  const lines = preview.replace(/ +/g,' ').split('\n')
  const {status,totals:[w,d]} = expected(floor,set)
  const filename = 'OddHour-'+name+'-'+hours[hour].slice(0,2)+'h-'+set.join('x')+'cm.txt'
  assert.equal(await page.textContent('#filename'),filename)
  for (const line of [
    'ODD HOUR STUDIO / '+name, '2027년 3월 20일 토요일 '+hours[hour], '2시간 '+price+' (공간 대여료)',
    '가용 바닥 '+size(floor)+' (가로 × 깊이)', '내 세트 '+size(set), status+' · 가로 '+w+' · 깊이 '+d,
    '선택 시간 '+await page.textContent('#light')
  ]) assert.ok(lines.includes(line),line)
  assert.equal(await page.textContent('#receipt'),'')
  if (keyboard) {
    await page.keyboard.press('Tab')
    await settle(page)
    assert.equal(await page.evaluate(()=>document.activeElement.id),'get')
    await checkVisible(page,['#get'])
  }
  const files = await downloads.during(() => keyboard ? page.keyboard.press('Enter') : page.click('#get'), {quiet:100})
  assert.equal(files.length,1)
  assert.equal(files[0].name,filename)
  assert.deepEqual(files[0].bytes,Buffer.from(preview+'\n'))
  assert.equal(await page.textContent('#receipt'),'내려받기 요청 완료')
  await checkVisible(page,['#get','#receipt'])
  await page.keyboard.press('Escape')
  await settle(page)
  assert.ok(await page.locator(opener).evaluate(el=>el===document.activeElement))
}

async function checkMemos(page) {
  const downloads = watchDownloads(page)
  try {
    await page.click('[name=room][value="1"]')
    await page.click('[name=hour][value="0"]')
    await enter(page,[480,360])
    await save(page,downloads,'nav .note',1,0,[480,360])
    await page.click('#flip')
    await save(page,downloads,'.fine .note',1,0,[360,480],true)
    await page.click('#flip')
    await checkPlans(page,[480,360])
    await page.click('#next')
    await save(page,downloads,'.fine .note',2,0,[480,360])
    await page.click('[name=hour][value="2"]')
    await enter(page,[540,401])
    await save(page,downloads,'nav .note',2,2,[540,401])
    const invalid = [
      [49,360,'wide','nav .note'], [480,601,'deep','.fine .note'],
      ['',360,'wide','#flip'], [480,'3.5','deep','nav .note']
    ]
    for (const [w,d,bad,button] of invalid) {
      await enter(page,[w,d])
      await page.click(button)
      assert.ok(await page.isVisible('#'+bad+':focus[aria-invalid=true]'))
      assert.equal(await page.locator('#pad[open], .sheet .overlay:visible, .sheet .over').count(),0)
      assert.deepEqual(await page.locator('.sheet strong').allTextContents(),rooms.map(()=>'입력 확인'))
      assert.deepEqual(await page.locator('.sheet dd').allTextContents(),Array(6).fill('—'))
    }
    await enter(page,[481,360])
    await page.locator('.sheet button').first().click()
    assert.ok(await page.isVisible('#room:focus'))
    await page.click('[name=hour][value="1"]')
    for (const keyboard of [true,false]) await save(page,downloads,'.fine .note',0,1,[481,360],keyboard)
  } finally { downloads.close() }
}

for (const engine of ['chromium','firefox','webkit']) {
  test('Odd Hour 도면과 촬영 메모 / '+engine, t => withBrowser(engine, async browser => {
    for (const [width,height] of [[320,640],[390,844],[1440,900]]) {
      for (const font of [100,200]) {
        await t.test(width+'px / 글자 '+font+'%', () =>
          visitFile(browser,'research/specimens/rooms',{width,height},async (page,issues) => {
            if (font!==100) await page.addStyleTag({content:'html { font-size: '+font+'% }'})
            await settle(page)
            for (const set of sizes) {
              await enter(page,set)
              await checkPlans(page,set)
            }
            await checkMemos(page)
            assert.deepEqual(issues,[])
          },{acceptDownloads:true}))
      }
    }
  }))
}
