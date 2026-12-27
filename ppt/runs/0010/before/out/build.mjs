import fs from 'node:fs/promises'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const [dest,input,method] = process.argv.slice(2)
assert(dest && input && method)
const {createDeck,box,defineLayoutSlot,fillLayoutSlot,finish,quiet} = await import(path.resolve('tools/engine.mjs'))
const family = 'Liberation Serif'
const deck = createDeck(family)
const {presentation,layout,text,style,chart,notes} = deck
const ink='#101917',paper='#FFF9E6',mint='#6EF0D6',peach='#FFB46E'
const dollars=n=>'$'+n.toLocaleString('en-US')
const percent=(n,size)=>String(Number((100*n/size).toFixed(2)))+'%'
const daily=(await fs.readFile(path.join(input,'sales.csv'),'utf8')).trim().split(/\r?\n/).slice(1).map(line=>{
  const [date,paid,refund]=line.split(',')
  return {date,paid:+paid,refund:+refund,net:paid-refund}
})
const sum=column=>daily.reduce((v,d)=>v+d[column],0)
const paid=sum('paid'),refund=sum('refund'),count=sum('net')
const orders=16*count
const quotes=[{run:400,invoice:4080},{run:600,invoice:5040}]
const qualify=(n,{run,invoice})=>n<=run && 10*n>=7*run && (16*n-invoice)>=600
function option(n){return quotes.find(q=>qualify(n,q))?.run ?? 0}
const thresholds=quotes.map(({run,invoice})=>Math.max(Math.ceil(run*7/10),Math.ceil((invoice+600)/16)))
const [short,long]=quotes
const [cash400,cash600]=quotes.map(q=>orders-q.invoice)
const scenarios=[60,80].map(extra=>{
  const total=count+extra,received=total*16
  return {extra,total,received,shortfall:total-short.run,share:percent(total,long.run),cash:received-long.invoice,run:option(total)}
})
assert.deepEqual([paid,refund,count,cash400,cash600],[367,25,342,1392,432])
assert.deepEqual([option(count),...scenarios.map(s=>s.run)],[400,0,600])
for(let n=0;n<=601;++n)assert.equal(option(n),n>=293&&n<=400?400:n>=420&&n<=600?600:0)
const memo='Runout production desk, memo.md, 7 February 2027, “Copies and cash”'
const log='Runout, sales.csv, A1:C8, 1–7 February 2027'
const sourcePhoto = [
 "Jack Hamilton, Spinnin’ Record (2016), grooves.jpg, CC0. https://commons.wikimedia.org/wiki/File:Spinnin%27_Record_%28Unsplash%29.jpg",
 "Mink Mingle, Top view of a turntable (2016), turntable.jpg, CC0. https://commons.wikimedia.org/wiki/File:Top_view_of_a_turntable_%28Unsplash%29.jpg"
]
const italic={italic:true}, strong={bold:true}, display={...italic,...strong,wrap:'none'}
const tag=(value)=>{assert(!value.endsWith('.'));return value}
function bodyTemplate(name,fg){
  return layout(name,{
    Title:[box(50,28,1183,87),style(48,fg,display)],
    Subtitle:[box(54,122,1177,70),style(21,fg)]
  })
}
const soundings=bodyTemplate('Order book',paper)
const comparison=bodyTemplate('Pressing options',ink)
function table(s,label,values,x,y,widths,heights,paint){
  const add=(n,m)=>n+m
  const t=s.tables.add({rows:values.length,columns:widths.length,left:x,top:y,width:widths.reduce(add),height:heights.reduce(add),columnWidths:widths,values})
  t.name=label
  t.styleOptions={headerRow:false,totalRow:false,firstColumn:false,lastColumn:false,bandedRows:false,bandedColumns:false}
  for(let i=0;i<values.length;i++){
    t.rows[i].height=heights[i]
    for(let j=0;j<widths.length;j++){
      const cell=t.getCell(i,j)
      const {bg,fg,pt,emph={},rule=quiet,ml=0,mr=0}=paint(i,j)
      cell.fill=bg
      cell.anchor='center'
      cell.margins={top:0,bottom:0,left:ml,right:mr}
      cell.borders={left:quiet,right:quiet,top:quiet,bottom:rule}
      cell.text.style=style(pt,fg,{...emph,alignment:j===0?'left':'right',verticalAlignment:'middle'})
    }
  }
  return t
}
{
  // The spindle and the reflected light both pass through the space between the words.
  const jacket=presentation.layouts.add('Sleeve')
  jacket.setParentLayoutId(presentation.masters.items.find(m=>m.name==='Content').id)
  const heading=defineLayoutSlot(jacket,{name:'Title',type:'title',index:0,position:box(23,305,1234,281),style:style(167,paper,{...display,alignment:'center'})})
  const caption=defineLayoutSlot(jacket,{name:'Subtitle',type:'subtitle',index:1,position:box(55,629,510,56),style:style(25,mint,italic)})
  const s=presentation.slides.add({layoutId:jacket.id})
  s.background.fill=ink
  s.images.add({blob:await fs.readFile(path.join(input,'grooves.jpg')),contentType:'image/jpeg',alt:'A spinning vinyl record reflects a streak of light beneath a turquoise and orange label.',fit:'cover',position:box(0,0,1280,720),crop:{left:.118,right:0,top:0,bottom:.2558125}})
  fillLayoutSlot(s,heading,tag('Night  Ferry'))
  fillLayoutSlot(s,caption,tag('Second pressing'))
  text(s,'Label','RUNOUT',box(54,41,220,40),style(17.5,paper,strong))
  text(s,'Date','7 February 2027',box(835,629,392,56),style(25,'#FFD8AE',{...italic,alignment:'right'}))
  notes(s,[],[memo+'. The first pressing of Night Ferry sold out. The figures concern a new, refundable order book.',sourcePhoto[0]+' The photograph illustrates the format.'])
}
{
  const intro=layout('Production decision',{
    Title:[box(44,5,716,198),style(122,ink,display)]
  })
  const s=intro(mint,{Title:tag('Press '+option(count))})
  text(s,'Paid orders and the inquiry','We have '+count+' paid copies and would keep '+dollars(cash400)+' after paying the plant. The shop has yet to order or pay for the 80 copies it asked about.',box(54,207,650,120),style(21,ink))
  s.images.add({blob:await fs.readFile(path.join(input,'turntable.jpg')),contentType:'image/jpeg',alt:'The concentric grooves and outer edge of a vinyl record catch the light.',fit:'cover',position:box(773,0,507,720),crop:{left:.072,right:.45855556,top:0,bottom:0}})
  text(s,'Panel heading',tag('For approval at the partners’ meeting'),box(54,351,666,42),style(21,ink,display))
  table(s,'Decision by paid copies at cutoff',[
    [thresholds[0]+' to 400 paid copies','Press 400'],
    [thresholds[1]+' to 600 paid copies','Press 600'],
    ['Any other total','Release the slot and refund all orders']
  ],54,401,[243,417],[47,47,47],(i,j)=>({bg:mint,fg:ink,pt:18,emph:j?strong:{},rule:i===2?quiet:{style:'solid',fill:'#37B6A1',width:1}}))
  text(s,'Production lead','Mara Chen checks the ledger and confirms or releases the slot\nby noon in London on 9 February 2027.',box(54,592,684,92),style(19,ink,italic))
  notes(s,[],[
    memo+', paragraphs 2–5. The production lead counts paid copies after cancellations at the cutoff. The smaller eligible run would take priority if both qualified.',
    log+'. '+paid+' paid copies minus '+refund+' cancellations leaves '+count+'. The shop inquiry adds zero paid copies.',
    'For 400 copies the 70% test requires 280 and the $600 cash test requires 293. At 292 copies the balance would be $592, and at 293 it would be $608. Capacity caps the run at 400.',
    'For 600 copies the same tests require 420 and 353 respectively. Capacity caps the run at 600. Neither run can qualify at 401 through 419.',
    sourcePhoto[1]+' Detail of a record, for illustration.'
  ])
}
{
  const s=soundings(ink,{Title:tag('Daily net orders fell from '+daily[0].net+' copies to '+daily.at(-1).net),Subtitle:tag('Newly paid copies less cancellations each day, 1–7 February 2027')})
  const axis={typeface:family,fontSize:'17pt',fill:paper}
  chart(s,'bar',{
    position:box(40,192,733,468),chartFill:ink,plotAreaFill:ink,chartLine:quiet,plotAreaLine:quiet,
    categories:daily.map(r=>Number(r.date.slice(-2))+' Feb'),
    series:[{name:'Net new copies per day',values:daily.map(r=>r.net),valuesFormatCode:'0',fill:mint,line:quiet}],
    hasLegend:false,barOptions:{direction:'column',grouping:'clustered',gapWidth:24,varyColors:false},
    dataLabels:{showValue:true,showLegendKey:false,showCategoryName:false,showSeriesName:false,showPercent:false,showBubbleSize:false,position:'outEnd',numberFormatCode:'0',numberFormatSourceLinked:false,textStyle:{typeface:family,fontSize:'21pt',bold:true,fill:paper}},
    xAxis:{visible:true,tickLabelPosition:'low',textStyle:axis,line:quiet,majorGridlines:null,minorGridlines:null},
    yAxis:{visible:false,min:0,max:119,majorUnit:20,tickLabelPosition:'none',textStyle:axis,line:quiet,majorGridlines:null,minorGridlines:null}
  })
  text(s,'Confirmed copies',String(count),box(810,211,426,257),style(164,peach,{...display,alignment:'center'}))
  text(s,'Panel heading',tag('confirmed copies'),box(802,471,430,60),style(29,paper,{...italic,alignment:'center'}))
  text(s,'Order reconciliation','Buyers paid for '+paid+' copies.\nWe refunded '+refund+' of them.',box(812,569,413,94),style(21,paper,{alignment:'center'}))
  notes(s,[],[
    log+'. For each day subtract column C (cancelled copies) from column B (paid copies). Net daily additions were '+daily.map(d=>d.net).join(', ')+'.',
    'The running balance started at zero and rose to '+daily.map((_,i)=>daily.slice(0,i+1).reduce((n,d)=>n+d.net,0)).join(', ')+'.',
    memo+', opening paragraph. The first pressing sold out. Buyers received refunds for every cancelled copy.'
  ])
}
{
  const s=comparison(paper,{Title:tag('Only the 400-copy run qualifies'),Subtitle:tag('At $16 per copy after selling and shipping costs, '+count+' paid copies give us '+dollars(orders)+' to pay the plant')})
  const cells=[
    ['Plant quote',...quotes.map(q=>q.run+' copies')],
    ['Cost per copy pressed',...quotes.map(q=>'$'+(q.invoice/q.run).toFixed(2))],
    ['Full invoice',...quotes.map(q=>dollars(q.invoice))],
    ['Minimum paid copies to qualify',thresholds[0]+' (cash rule)',thresholds[1]+' (70% rule)'],
    ['Copies left after filling all orders',...quotes.map(q=>String(q.run-count))],
    ['Paid share (at least 70%)',...quotes.map(q=>percent(count,q.run))],
    ['Cash left (at least $600)',...quotes.map(q=>dollars(orders-q.invoice))]
  ]
  table(s,'Current orders against both plant quotes',cells,54,192,[523,324,325],[78,56,56,56,56,56,70],(r,c)=>({
    bg:c===1?mint:paper,fg:ink,
    pt:r===0?(c?33:22):r===6?(c?27:22):c?22:20,
    emph:r===0?display:(c===1||r===6?strong:{}),
    rule:r===6?quiet:{style:'solid',fill:r===0||r===5?ink:'#8A9E8C',width:r===0||r===5?1.6:0.7},mr:23
  }))
  text(s,'Invoice difference','Pressing 600 costs '+dollars(long.invoice-short.invoice)+' more in total. Unsold copies bring in no cash.',box(54,638,1178,58),style(21,ink,italic))
  notes(s,[],[
    memo+', paragraphs 2–3. The amount available after variable selling and shipping costs is $16 per confirmed copy. Cash left is the balance after the full invoice, before any refund. It excludes future sales.',
    log+'. '+count+' net copies × $16 = '+dollars(orders)+'.',
    '400 copies cover every order, with 58 spare. 342 ÷ 400 = 85.5%. $5,472 − $4,080 = $1,392.',
    '600 copies cover every order, with 258 spare. 342 ÷ 600 = 57%. $5,472 − $5,040 = $432, below $600. The larger run also misses the 70% minimum.'
  ])
}
{
  const s=comparison(peach,{Title:tag('A run of 600 needs '+(thresholds[1]-count)+' more paid copies'),Subtitle:tag('The 70% minimum is 420 paid copies. What if only the shop adds to the current 342?')})
  for(const [i,row] of scenarios.entries()){
    const x=54+i*607, w=565
    const choose=row.run===600
    const action=choose?'Press 600 copies':'Release the slot and refund all orders'
    const summary=row.total+' paid copies bring in '+dollars(row.received)+'.\nA run of 400 falls '+row.shortfall+' copies short.'
    const balance='The $5,040 bill for 600 would leave '+dollars(row.cash)+'.\nAt '+row.share+' paid, we '+(choose?'clear 420 by '+(row.total-thresholds[1])+' copies.':'fall '+(thresholds[1]-row.total)+' copies short of 420.')
    text(s,'Additional shop copies '+row.extra,'+'+row.extra,box(x-12,174,w+8,220),style(144,ink,display))
    text(s,'Panel heading',tag(action),box(x,402,w,56),style(25,ink,strong))
    text(s,'Capacity at '+row.total,summary,box(x,477,w,79),style(20,ink))
    const result=text(s,'Paid share and cash at '+row.total,balance,box(x,571,w,88),style(20,ink))
    result.text.get(row.share).bold=true
    result.text.get(dollars(row.cash)).bold=true
  }
  notes(s,[],[
    memo+', paragraphs 2–5. The shop has made no payment so far. Each scenario assumes exactly the indicated number of additional paid copies and no other changes.',
    log+'. The existing 342 paid copies leave 58 spaces on the smaller run. The larger run needs at least 420 paid copies, or 78 more than the current total.',
    ...scenarios.map(r=>count+' + '+r.extra+' = '+r.total+'. The smaller run is short by '+r.shortfall+' copies. '+r.total+' × $16 = '+dollars(r.received)+'. '+dollars(r.received)+' − $5,040 = '+dollars(r.cash)+' before any refund. '+r.total+' ÷ 600 = '+r.share+' to the displayed precision.'),
    'Runout must fill every paid copy from a single run. It cannot use other stock or split orders. A total between 401 and 419 requires releasing the slot and refunding every order.'
  ])
}
await finish(deck,dest,{
  explicitTotalSlideCount:5,layoutArgs:['--cover-role','cover'],requiredNativeTableOwnerSlides:[2,4],
  requiredNativeChartOwnerSlides:[3],materializeLiteralChartWorkbooks:true,
  chartSources:{'ppt/slides/charts/chart1.xml':'Runout, sales.csv A1:C8, 1–7 February 2027. Daily net copies = paid copies minus cancelled copies for the same day.'}
})
execFileSync('python3',['tools/render.py',path.join(dest,'out/deck.pptx'),path.join(dest,'actual')],{stdio:'inherit'})
