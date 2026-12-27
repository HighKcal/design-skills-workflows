import path from 'node:path'
import fs from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const [dest,src,workshop] = process.argv.slice(2)
const {createDeck,box,quiet,defineLayoutSlot,fillLayoutSlot,finish} = await import(path.resolve('tools/engine.mjs'))
const family='Liberation Serif'
const deck=createDeck(family)
const {presentation,text,style,layout,notes,chart}=deck
const ink='#182220', paper='#FFF6DE', mint='#77F4DC', apricot='#FFB56A', sea='#00665A'
const headline=(pt,c=ink,a='left')=>style(pt,c,{bold:true,italic:true,alignment:a,wrap:'none'})
const body=(pt,c=ink,a='left',bold=false)=>style(pt,c,{alignment:a,bold})
const input=async name=>fs.readFile(path.join(src,name))
const grooves=await input('grooves.jpg')
const player=await input('turntable.jpg')
const shot='Jack Hamilton, Spinnin’ Record, 2016 (grooves.jpg, CC0). https://commons.wikimedia.org/wiki/File:Spinnin%27_Record_%28Unsplash%29.jpg'
const playerCredit='Mink Mingle, Top view of a turntable, 2016 (turntable.jpg, CC0). https://commons.wikimedia.org/wiki/File:Top_view_of_a_turntable_%28Unsplash%29.jpg'
const books='Runout, sales.csv, A1:C8. Daily paid and cancelled copies for the second pressing, 1–7 February 2027.'
const memo='Runout, Production desk, 7 February 2027, “Copies and cash” (memo.md).'
const daily=(await input('sales.csv')).toString().trim().split(/\r?\n/).slice(1).map(line=>{
 const [date,paid,cancelled]=line.split(',')
 return {date,paid:+paid,cancelled:+cancelled,net:paid-cancelled}
})
const sum=k=>daily.reduce((s,row)=>s+row[k],0)
const orders=sum('net')
const dollar=x=>'$'+x.toLocaleString('en-US')
const perCopy=x=>'$'+x.toFixed(2)
const offers=[{size:400,cost:4080},{size:600,cost:5040}]
function quote(n,o) {
 const cash=n*16-o.cost
 const spare=o.size-n
 const pass=spare>=0&&100*n>=70*o.size&&cash>=600
 return {...o,spare,cash,pass,pct:(100*n/o.size).toFixed(1)+'%'}
}
const ranges=offers.map(o=>Array.from({length:o.size+1},(_,n)=>n).filter(n=>quote(n,o).pass))
const thresholds=ranges.map(r=>[r[0],r.at(-1)])
assert.deepEqual(thresholds,[[293,400],[420,600]])
assert.deepEqual([sum('paid'),sum('cancelled'),orders],[367,25,342])
assert.deepEqual([0,60,80].map(d=>offers.find(o=>quote(orders+d,o).pass)?.size??0),[400,0,600])
const sourceLine='Runout, sales.csv, A1:C8. Net copies added each day equal newly paid copies less cancellations, 1–7 February 2027.'
const descriptions=[]
const master=presentation.masters.add('Photographic pages')
function photographic(name,roles,bg,contents,blob,alt,position,crop){
 const sheet=presentation.layouts.add(name)
 sheet.setParentLayoutId(master.id)
 const slots=roles.map(([label,type,frame,font],index)=>defineLayoutSlot(sheet,{name:label,index,type,position:frame,style:font}))
 const s=presentation.slides.add({layoutId:sheet.id})
 s.background.fill=bg
 const picture=s.images.add({blob,contentType:'image/jpeg',alt,position,crop})
 picture.name=name
 descriptions.push(alt)
 for(const [i,slot] of slots.entries())fillLayoutSlot(s,slot,contents[i])
 return s
}
{
 // Both words share a single editable title. The gap follows the reflection.
 const s=photographic('Record sleeve',[
  ['Title','title',box(24,351,1232,256),headline(150,paper,'center')],
  ['Label','body',box(55,630,405,52),body(22,paper,'left',true)],
  ['Edition','body',box(798,630,425,52),body(22,paper,'right',true)],
 ],ink,['Night   Ferry','RUNOUT','SECOND PRESSING'],grooves,
 'A turquoise and orange label above black vinyl. A narrow reflection runs through the gap between the words Night and Ferry.',
 box(0,0,1280,720),{left:.1200,right:0,top:.054,bottom:.2035})
 notes(s,['The first pressing sold out. Should Runout book 400 copies, book 600 or let the plant slot go?'],[memo,shot,'The photograph illustrates the format. Runout supplied no album artwork.'])
}
{
 const s=layout('Order book',{
  Title:[box(52,9,1180,159),headline(94)],
  Subtitle:[box(56,177,1172,56),body(21)]
 })(mint,{Title:'Press 400 copies',Subtitle:orders+' paid copies cover 85.5% of the run and leave '+dollar(quote(orders,offers[0]).cash)+' after we pay the plant'})
 text(s,'Panel heading','NET COPIES ADDED, 1–7 FEBRUARY 2027',box(56,270,670,43),body(18,ink,'left',true))
 text(s,'Ledger','Buyers paid for '+sum('paid')+' copies and cancelled '+sum('cancelled')+'.',box(56,324,675,57),body(21))
 const opts={typeface:family,fill:ink}
 chart(s,'bar',{
   position:box(37,374,700,285),
   categories:daily.map(d=>Number(d.date.slice(-2))+' Feb'),
   series:[{name:'Net copies added',values:daily.map(d=>d.net),valuesFormatCode:'0',fill:ink,line:quiet}],
   hasLegend:false,barOptions:{direction:'column',grouping:'clustered',varyColors:false,gapWidth:20},
   chartFill:mint,plotAreaFill:mint,chartLine:quiet,plotAreaLine:quiet,
   xAxis:{visible:true,tickLabelPosition:'low',textStyle:{...opts,fontSize:'16pt'},line:quiet,majorGridlines:null,minorGridlines:null},
   yAxis:{visible:false,min:0,max:127,majorUnit:25,tickLabelPosition:'none',line:quiet,majorGridlines:null,minorGridlines:null},
   dataLabels:{visible:true,showValue:true,position:'outEnd',showLegendKey:false,showCategoryName:false,showSeriesName:false,showPercent:false,showBubbleSize:false,numberFormatCode:'0',numberFormatSourceLinked:false,textStyle:{...opts,fontSize:'20pt',bold:true}}
 })
 text(s,'Panel heading','THE SHOP’S INQUIRY',box(773,270,452,43),body(18,ink,'left',true))
 text(s,'Shop inquiry','The shop asked about 80 copies but hasn’t paid. If all other orders hold, press 400 for up to 58 more copies.',box(773,324,455,155),body(21))
 text(s,'Release condition','With 59–77 more, release the slot and refund every order.',box(773,479,455,101),body(21,ink,'left',true))
 text(s,'Larger run','With 78–80 more, press 600.',box(773,593,455,67),body(21,ink,'left',true))
 notes(s,['The log begins at zero. Net demand rose by 185 copies in the first two days and by 157 over the following five.'],[books,memo,'The 342 paid copies exclude the unpaid inquiry. At 401 through 419 copies neither quote qualifies. Subtract 342 to get 59 through 77 additional copies.'])
}
{
 const s=layout('Plant quotes',{
  Title:[box(55,18,1170,88),headline(54)],
  Subtitle:[box(56,112,1175,50),body(21)]
 })(paper,{Title:'The larger run costs '+dollar(offers[1].cost-offers[0].cost)+' more',Subtitle:'After selling and shipping costs, we keep US$16 per copy. Our '+orders+' paid copies bring in '+dollar(16*orders)})
 const qs=offers.map(o=>quote(orders,o))
 const rows=[
  ['Copies to press',...qs.map(o=>String(o.size))],
  ['Plant invoice',...qs.map(o=>dollar(o.cost))],
  ['Cost per copy pressed',...qs.map(o=>perCopy(o.cost/o.size))],
  ['Copies left after filling all orders',...qs.map(o=>String(o.spare))],
  ['Paid share of the run (minimum 70%)',...qs.map(o=>o.pct)],
  ['Cash left after the plant bill (minimum $600)',...qs.map(o=>dollar(o.cash))]
 ]
 const heights=[150,68,68,68,68,76]
 const table=s.tables.add({rows:rows.length,columns:3,left:56,top:166,width:1168,height:heights.reduce((a,b)=>a+b),columnWidths:[605,272,291],values:rows})
 table.styleOptions={headerRow:false,totalRow:false,bandedRows:false,bandedColumns:false,firstColumn:false,lastColumn:false}
 table.borders.assign(quiet)
 for(let i=0;i<rows.length;i++){
  table.rows[i].height=heights[i]
  for(let j=0;j<3;j++){
   const cell=table.getCell(i,j)
   const rule={style:'solid',width:i===4||i===0?1.8:.7,fill:i===4||i===0?ink:'#8D9487'}
   const color=j===1?sea:ink
   const ft=!i&&j?headline(83,color,'right'):body(j?24:(i===0?25:21),color,j?'right':'left',i===0||j===1||i===rows.length-1)
   cell.fill=paper
   cell.text.style={...ft,verticalAlignment:'middle'}
   cell.anchor='center'
   cell.margins={top:0,bottom:0,left:0,right:5}
   cell.borders={top:quiet,bottom:i<rows.length-1?rule:quiet,left:quiet,right:quiet}
  }
 }
 notes(s,['Both runs would fill the order book. Pressing 600 would save $1.80 per copy pressed, but it misses the paid share by 13 percentage points and the cash minimum by $168.'],[memo,books,'All amounts are in US dollars. Cash left is the money from confirmed orders less the entire invoice. Unsold stock brings in no cash here. This calculation excludes future sales and all other cash flows.'])
}
{
 const frames=[box(30,43,524,62),box(726,43,524,62)]
 const s=photographic('Shop scenarios',[
  ['Title','title',frames[0],body(26,paper,'center')],
  ['Panel heading','body',frames[1],body(26,paper,'center')]
 ],ink,['If the shop pays for 60 copies','If the shop pays for all 80 copies'],grooves,
 'A close view of the record grooves. The bright reflection separates two outcomes for the shop inquiry.',
 box(0,0,1280,720),{left:.2203,right:.0923,top:.42,bottom:0})
 for(const [i,n] of [60,80].entries()){
   const copies=orders+n, small=quote(copies,offers[0]), large=quote(copies,offers[1])
   const x=frames[i].left, c=i?mint:apricot
   text(s,'Total paid copies',String(copies),box(x,107,524,243),headline(180,c,'center'))
   text(s,'Unit','paid copies in total',box(x,359,524,40),body(21,paper,'center'))
   text(s,'Decision',i?'Press 600 copies':'Release the slot',box(x,411,524,59),headline(34,paper,'center'))
   text(s,'Outcome',i?large.spare+' copies will remain.':'Refund every order.',box(x,476,524,44),body(20,paper,'center'))
   const lines=['A run of 400 falls '+(-small.spare)+' copies short.',copies+' of 600 is '+large.pct+(i?', above 70%.':', below 70%.'),dollar(copies*16)+' − '+dollar(large.cost)+' = '+dollar(large.cash)+(i?' left.':' before refunds.')]
   text(s,'Capacity, paid share and cash',lines.join('\n'),box(x,548,524,134),body(19,paper,'center'))
 }
 notes(s,['At 402 copies the plant bill leaves enough cash, but orders fall 18 copies short of the 420 needed for a run of 600. At 422 copies the shop puts us two above that minimum.'],[memo,books,'Assume exactly 60 or 80 additional paid copies and no other changes. The left side shows cash before any refund. Divide confirmed copies by 600 and test the exact fraction against 70% before rounding.',shot])
}
{
 const s=photographic('Production sign-off',[
  ['Title','title',box(543,28,710,138),headline(72)],
  ['Subtitle','subtitle',box(550,152,675,64),body(32,ink,'left',true)]
 ],apricot,['9 February 2027','Noon in London'],player,
 'The edge of a black record crosses in front of a second record on a turntable.',
 box(0,0,489,720),{left:.356,right:.19122,top:0,bottom:0})
 text(s,'Owner','The partners approve the rule at the meeting.\nProduction lead Mara Chen checks the ledger and confirms or releases the slot by noon.',box(550,255,671,154),body(22))
 text(s,'400 copies','293–400 paid copies',box(550,435,374,52),body(22))
 text(s,'400 decision','Press 400',box(927,423,286,70),headline(33,ink,'right'))
 text(s,'600 copies','420–600 paid copies',box(550,508,374,52),body(22))
 text(s,'600 decision','Press 600',box(927,496,286,70),headline(33,ink,'right'))
 text(s,'Other counts','For all other totals, including 401–419,\nrelease the slot and refund every order.',box(550,591,665,102),body(22,ink,'left',true))
 notes(s,['Mara must fill every paid order in one run. Orders must cover at least 70% of that run and leave at least $600 after the plant invoice. Choose the smaller run if both qualify.'],[memo,'A run of 400 requires 280 paid copies for the share test and 293 for cash. At 292 the balance is $592. At 293 it is $608.','A run of 600 requires 420 paid copies for the share test and 353 for cash. The smaller run stops at 400 and the larger stops at 600.',playerCredit])
}
await fs.mkdir(dest)
const author=path.join(dest,'author')
await finish(deck,author,{explicitTotalSlideCount:5,layoutArgs:['--cover-role','cover'],requiredNativeTableOwnerSlides:[3],requiredNativeChartOwnerSlides:[2],materializeLiteralChartWorkbooks:true,chartSources:{'ppt/slides/charts/chart1.xml':sourceLine}})
// The exporter can drop a picture's description or clone a shared source.
// Restore descriptions from the reviewed crops, then validate the final file.
const original=path.join(author,'out','deck.pptx')
const compact=path.join(author,'private','shared.pptx')
const proposal=path.join(author,'private','descriptions.json')
const candidate=path.join(dest,'candidate.pptx')
const describe=path.join(workshop,'scripts','picture_text.py')
const run=(...args)=>execFileSync('python3',args,{stdio:'inherit'})
run('tools/compact_media.py',original,compact)
const list=JSON.parse(execFileSync('python3',[describe,compact],{encoding:'utf8'}))
assert.deepEqual(list.pictures.map(p=>p.slide),[1,4,5])
if(list.pictures.some((p,i)=>p.description!==descriptions[i])){
 list.pictures.forEach((p,i)=>p.description=descriptions[i])
 await fs.writeFile(proposal,JSON.stringify(list,null,2))
 run(describe,compact,'--descriptions',proposal,'--save-as',candidate)
}else{
 await fs.copyFile(compact,candidate)
}
execFileSync(process.execPath,['tools/refinalize.mjs',dest,original,family,'12192000,6858000','5','3','2','--review'],{stdio:'inherit'})
execFileSync('python3',['tools/render.py',path.join(dest,'out','deck.pptx'),path.join(dest,'actual')],{stdio:'inherit'})
