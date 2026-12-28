import fs from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import path from 'node:path'
import assert from 'node:assert/strict'
const [destination, assets, reference] = process.argv.slice(2)
if (!destination || !assets || !reference) throw Error('Supply an output directory and both input directories.')
const {createDeck, box, fillLayoutSlot, finish} = await import(path.resolve('tools/engine.mjs'))
const family = 'Noto Serif Display'
const book = createDeck(family)
const {layout, text, notes, style} = book
const source = await fs.readFile(path.join(assets, 'cape.png'))
assert.deepEqual([source.readUInt32BE(16), source.readUInt32BE(20)], [1024,1536])
const [ink, paper, ember, gold, velvet] = ['#140E10','#FCF3E4','#A2350D','#FCC47F','#411615']
const imageSource = 'Sole, 1962. Object file and accompanying AI studio view (cape.png), Theatre Archive. The commission and all records are fictional.'
const planSource = 'Programme desk, full schedules and forecast visits for Prima, Matinee and Encore.'
const limitSource = 'Registrar’s sheet, allocation and booking rules. The figures apply only to this fictional booking exercise and carry no conservation advice.'
const limit = 5000, tests = 600, portrait = 300
const number = value => value.toLocaleString('en-US')
const programmes = [
  ['Encore',16,6,40,1820], ['Prima',14,7,42,2460], ['Matinee',18,5,45,2150]
].map(([name, days, daily, lux, visits]) => {
  const run = days*daily*lux
  const total = tests+portrait+run
  return {name, days, daily, lux, visits, run, total, spare:limit-total, ceiling:limit-tests-run}
}).sort((a,b)=>b.visits-a.visits)
const [prima, matinee, encore] = programmes
const hold = x => programmes.find(r=>x<=r.ceiling)
const gain = prima.visits-matinee.visits
const cost = prima.run-matinee.run
assert.deepEqual(programmes.map(p=>[p.name,p.run,p.total,p.spare,p.ceiling]), [
 ['Prima',4116,5016,-16,284],['Matinee',4050,4950,50,350],['Encore',3840,4740,260,560]
])
assert.equal(hold(portrait),matinee)
assert.equal(cost-matinee.spare,-prima.spare)
const lastRun = encore.ceiling
const choiceRows = programmes.map((r,i)=>[
  (i ? programmes[i-1].ceiling+1 : 0)+'–'+r.ceiling, r.name, number(r.visits)
])
choiceRows.push([lastRun+1+' or more','No public run','—'])
for (let x=0; x<=lastRun+1; ++x) {
  const match = programmes.filter(r=>tests+x+r.run<=limit)
  assert.equal(hold(x)?.name, match[0]?.name)
  const expected = match[0]?.name ?? 'No public run'
  const row = choiceRows.find(([label])=>{
    const [lo,hi] = label.split('–').map(s=>parseInt(s))
    return x>=lo && (hi===undefined || x<=hi)
  })
  assert.equal(row[1],expected)
}
const descriptions=[]
function picture(s,place,x,y,w,alt) {
  descriptions.push(alt)
  const h = w*place.height/place.width
  const crop = {left:x/1024,top:y/1536,right:1-(x+w)/1024,bottom:1-(y+h)/1536}
  assert.ok(Object.values(crop).every(v=>v>=0 && v<1))
  // The transparent silhouette is intentional. The editable text sits in the
  // original negative space of the image on the two full-bleed details.
  return s.images.add({blob:source,contentType:'image/png',position:place,crop,alt,fit:'cover'})
}
const noWrap = {wrap:'none'}
function type(s,name,copy,x,y,w,h,pt,colour,extra={}) {
  return text(s,name,copy,box(x,y,w,h),style(pt,colour,{...noWrap,...extra}))
}
const title = (x,y,w,h,pt,c,alignment='left') => [box(x,y,w,h),style(pt,c,{italic:true,alignment,...noWrap})]
function put(s,values) {
  for (const slot of s.layout.placeholders.getAll()) {
    const value = values[slot.name]
    assert.ok(value && !value.endsWith('.'))
    fillLayoutSlot(s,slot,value)
  }
}
function ledger(s,name,x,y,columnWidths,heights,values,format) {
  const sum = list=>list.reduce((a,b)=>a+b,0)
  const t = s.tables.add({rows:values.length,columns:columnWidths.length,left:x,top:y,
    width:sum(columnWidths),height:sum(heights),columnWidths,values})
  t.name = name
  t.styleOptions = {headerRow:false,firstColumn:false,lastColumn:false,totalRow:false,bandedRows:false,bandedColumns:false}
  const blank = {fill:'none',style:'solid',width:0}
  t.borders.assign(blank)
  for (const [r,row] of values.entries()) {
    t.rows[r].height=heights[r]
    for (const [c] of row.entries()) {
      const {bg,rule,pt,colour,align,italic=false,bold=false} = format(r,c)
      const cell=t.getCell(r,c)
      cell.fill=bg
      cell.margins={left:c===0?0:6,right:c===row.length-1?0:6,top:1,bottom:1}
      cell.anchor='center'
      cell.text.style={typeface:family,fontSize:pt+'pt',color:colour,alignment:align,italic,bold}
      const hairline={fill:rule,style:'solid',width:1}
      cell.borders={top:r===1?hairline:blank,bottom:r===0?hairline:blank,left:blank,right:blank}
    }
  }
}
{
  const front = layout('Exhibition',{
    Title:title(68,111,620,310,196,paper),
    Subtitle:[box(98,421,610,76),style(34,paper,noWrap)]
  })
  const s = front(velvet,{})
  picture(s,box(719,21,452,678),0,0,1024,'Sole, seen from behind. A single embroidered sun spans the back of the black silk opera cape.')
  put(s,{Title:'Sole',Subtitle:'A season in the light'})
  type(s,'Object record','Black silk opera cape, 1962',102,64,560,43,17,gold,{italic:true})
  type(s,'Fiction notice','A fictional commission',102,631,560,43,14,gold,{italic:true})
  notes(s,[],[imageSource])
}
{
  const rec = layout('Provisional hold',{Title:title(68,46,690,127,62,ink)})
  const s=rec(paper,{})
  picture(s,box(477,0,803,720),0,95,684,'Gold rays emerge at the top of the embroidered sun. The stitches cross several folds in the silk.')
  put(s,{Title:'Hold '+matinee.name})
  type(s,'Assumption','With '+portrait+' lux hours set aside for portraits,\nMatinee has the highest forecast of any run that fits.',72,188,655,95,18,ink)
  type(s,'Visits',number(matinee.visits),66,274,524,164,99,ember)
  type(s,'Duration','forecast visits over '+matinee.days+' days',73,441,570,62,25,ink,{italic:true})
  type(s,'Margin','Including tests and portraits, the total comes to\n'+number(matinee.total)+' lux hours, '+matinee.spare+' below the '+number(limit)+' limit.',72,539,577,82,18,ink)
  type(s,'Confirmation','If the booking changes, see the final page.',72,630,545,46,16,ember,{italic:true})
  notes(s,[],[limitSource,planSource,
    'The portrait booking is provisional. Matinee uses '+matinee.days+' × '+matinee.daily+' × '+matinee.lux+' = '+number(matinee.run)+' lux hours. Its forecast exceeds Encore’s by '+number(matinee.visits-encore.visits)+' visits.',imageSource])
}
{
  const reverse = layout('The edge of the sun',{Title:title(594,47,616,80,40,paper,'right')})
  const s = reverse(ink,{})
  picture(s,box(0,0,1280,720),566,480,458,'Detail of the sun’s lower edge. Red stitches catch the light beside fine gold rays on black silk.')
  put(s,{Title:'Why Prima won’t fit'})
  const align={alignment:'right'}
  type(s,'Excess',String(-prima.spare),789,86,433,272,176,gold,align)
  type(s,'Units','lux hours over the limit',664,361,546,63,27,paper,{...align,italic:true})
  type(s,'Comparison','We expect '+gain+' more visits for Prima than\nfor Matinee. Prima needs '+cost+' more lux hours,\nbut Matinee leaves only '+matinee.spare+' to spare.',681,459,529,107,17.5,paper,align)
  type(s,'Portrait threshold','Prima fits if the portrait booking drops\nfrom '+portrait+' to '+prima.ceiling+' lux hours or less.',737,598,473,80,17.5,gold,{...align,italic:true})
  notes(s,[],[planSource,limitSource,
    'Prima uses '+number(prima.run)+' lux hours. At the current booking, '+number(prima.run)+' + '+tests+' + '+portrait+' = '+number(prima.total)+'. Reducing the portrait booking by '+(-prima.spare)+' lux hours would bring Prima exactly to the limit.',imageSource])
}
{
  const comparison=layout('Programme ledger',{
    Title:title(67,42,1146,90,47,ink),
    Subtitle:[box(71,143,1138,73),style(18.5,ink,noWrap)]
  })
  const s=comparison(paper,{})
  picture(s,box(0,527,1280,193),151,903,671,'The stitched lower rim of the sun gives way to gold rays on the pleats of black silk.')
  put(s,{Title:'Light use by programme',Subtitle:'Tests used '+tests+' lux hours. Reserving '+portrait+' for portraits leaves '+number(limit-tests-portrait)+' for one public run'})
  const rows = programmes.map(r=>[r.name, r.days+' × '+r.daily+' × '+r.lux,number(r.run),number(r.total),
      Math.abs(r.spare)+(r.spare<0?' over':' left'),number(r.visits)])
  ledger(s,'Programme calculations',72,209,[142,271,162,156,226,179],[65,71,71,71],
   [['Full run','Days × lit hours\nper day × lux','Run\n(lux hours)','Total\n(lux hours)','Against 5,000\n(lux hours)','Forecast\nvisits'],...rows],
   (r,c)=>({bg:paper,rule:'#A8744B',pt:r===0?15:19,colour:r===2?ember:ink,
     align:c?'right':'left',italic:r===0,bold:r===2}))
  notes(s,[],[planSource,limitSource,
   'For each complete run, multiply days by lit hours per day and lux. The total adds '+tests+' for installation tests and '+portrait+' for portraits. The balance compares that total with '+number(limit)+' lux hours.',imageSource])
}
{
  const lookup=layout('Final decision',{Title:title(481,41,759,92,48,paper)})
  const s=lookup(velvet,{})
  picture(s,box(0,0,431,720),642,901,380,'Gold rays descend towards the hem. A narrow strip of red lining shows beneath the silk.')
  put(s,{Title:'Sole’s public run'})
  type(s,'Booking instruction','Use the full portrait booking in whole lux hours. When the\nteam confirms, that number replaces the provisional '+portrait+'.',487,154,759,87,18,paper)
  ledger(s,'Confirmed portrait booking and public run',488,253,[278,278,168],[57,62,62,62,62],
    [['Portrait booking\n(lux hours)','Public run to hold','Forecast visits'],...choiceRows],
    (r,c)=>({bg:velvet,rule:'#B27A4B',pt:r===0?15:c===1?22:20,
       colour:r===0||c===0?gold:paper,align:c===2?'right':'left',italic:r===0||c===1}))
  type(s,'Allocation and selection','After tests, '+number(limit-tests)+' lux hours remain for portraits and the show.\nAmong full runs that fit, choose the one with the highest forecast.',487,600,773,91,17,paper)
  notes(s,[],[limitSource,planSource,
    'Subtract the test use and the run from '+number(limit)+' lux hours. The maximum portrait bookings are '+programmes.map(r=>r.ceiling+' for '+r.name).join(', ')+'. Equality fits. Choose the highest forecast among complete eligible runs. Do not shorten, dim or combine them.',imageSource])
}
// Keep each picture's own crop and description while storing its identical
// PNG payload only once. Both exports retain the original editable objects.
const target=path.resolve(destination)
assert.ok(target.startsWith(process.cwd()+path.sep))
assert.equal(await fs.realpath(path.dirname(target)),path.dirname(target))
await fs.mkdir(target)
const stage=path.join(target,'edition')
await finish(book,stage,{explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[4,5],requiredNativeChartOwnerSlides:[]})

const edition=path.join(stage,'out','deck.pptx')
const report=path.join(stage,'private','pictures.json')
const described=path.join(stage,'private','described.pptx')
const utility=path.join(reference,'scripts','picture_text.py')
const inventory=JSON.parse(execFileSync('python3',[utility,edition],{encoding:'utf8'}))
assert.equal(inventory.pictures.length,descriptions.length)
for (const [i,item] of inventory.pictures.entries()) {
  assert.equal(item.slide,i+1)
  item.description=descriptions[i]
}
await fs.writeFile(report,JSON.stringify(inventory))
execFileSync('python3',[utility,edition,'--descriptions',report,'--save-as',described],{stdio:'inherit'})
execFileSync('python3',['tools/compact_media.py',described,path.join(target,'candidate.pptx')],{stdio:'inherit'})
execFileSync(process.execPath,['tools/refinalize.mjs',target,edition,family,'12192000,6858000','5','4,5','-','--review'],{stdio:'inherit'})
