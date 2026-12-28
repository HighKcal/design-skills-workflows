import path from 'node:path'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const [dest,brief,resources]=process.argv.slice(2)
assert(dest&&brief&&resources)
const {createDeck,finish,box,quiet,PresentationFile}=await import(path.resolve('tools/engine.mjs'))
const read=name=>fs.readFile(path.join(brief,name),'utf8')
const lines=(await read('pilot.csv')).trim().split(/\r?\n/).slice(1)
const memo=await read('release.md')
const samples=Array.from(memo.matchAll(/```text\r?\n(.*?)\r?\n(.*?)\r?\n```/g),m=>[m[1],m[2]].join('\n'))
assert.equal(samples.length,2)
const observed=Object.fromEntries(lines.map(line=>{
  const [s,d,n,k]=line.trim().split(',')
  return [s+d,{n:+n,k:+k}]
}))
function group(setting,device){
  if(device!=='Overall') return observed[setting+device]
  const a=observed[setting+'Phone'],b=observed[setting+'TV']
  return {n:a.n+b.n,k:a.k+b.k}
}
const rate=({n,k})=>100*k/n
const fp=rate(group('Flow','Phone')),ft=rate(group('Flow','TV'))
const cp=rate(group('Cue','Phone')),ct=rate(group('Cue','TV'))
const forecast=Number(memo.match(/(\d+)% phone viewers/)[1])/100
const floor=Number(memo.match(/at least (\d+)% on each/)[1])
const target=Number(memo.match(/at least (\d+) percentage points/)[1])
const mix=(p,phone,tv)=>p*phone+(1-p)*tv
const edge=p=>mix(p,cp-fp,ct-ft)
const cut=(target-(ct-ft))/((cp-fp)-(ct-ft))
const flow=mix(forecast,fp,ft),cue=mix(forecast,cp,ct)
const passes=p=>Math.min(cp,ct)>=floor&&edge(p)>=target
assert.deepEqual([fp,ft,cp,ct,flow,cue,forecast,floor,target,cut],[80,96,86,94,84,88,0.75,80,2,0.5])
assert(passes(forecast)&&passes(cut)&&!passes(cut-1e-8)&&passes(1)&&!passes(0))
assert.match(memo,/12 March/)
const family='Noto Serif Display'
assert.equal((499*(cp-fp)+501*(ct-ft))/1000,1.992)
assert(!passes(.499))
const deck=createDeck(family)
const {presentation,layout,style,text,notes,chart}=deck
const ink='#1B1522',paper='#FFF1D5',peach='#FF9370',coral='#FF755C',wine='#721238',page='#FFF4DC'
const bold={bold:true},tilt={italic:true},display={...bold,...tilt},right={alignment:'right'},fixed={wrap:'none'}
const type=(n,c,o={})=>style(n,c,{...fixed,...o})
const write=(slide,label,val,x,y,w,h,n,c=ink,o={})=>text(slide,label,val,box(x,y,w,h),type(n,c,o))
const ref1='Second Line release note (release.md), “What changes”.'
const ref2='Second Line release note (release.md), “What we measured”.'
const ref3='Second Line release note (release.md), “Pilot rule”.'
const counts='Second Line pilot.csv, rows 2–5, viewers and correct answers by setting and device.'
const run=(t,phrase,c,props={})=>{
  const word=t.text.get(phrase)
  word.fill=c
  if(props.italic)word.italic=true
  if(props.bold)word.bold=true
}
function poster(name,bg,fg,accent,heading,subtitle,size){
  const draw=layout(name,{
    Title:[box(49,1,718,226),type(size,accent,display)],
    Programme:[box(795,48,432,67),type(35,fg,{...bold,...right}),'body'],
    Edition:[box(795,117,432,58),type(21,fg,{...tilt,...right}),'body']
  })
  return draw(bg,{Title:heading,Programme:'Second Line',Edition:subtitle})
}
for(const [i,label] of ['Flow','Cue'].entries()){
  const fg=i?ink:paper,accent=i?wine:coral
  const s=poster(i?'Proposed setting':'Current setting',i?peach:ink,fg,accent,label,'English subtitle pilot',128)
  const example=write(s,'Subtitle example in two lines',samples[i],53,228,1174,295,77,fg,{lineSpacing:.94})
  run(example,'when',accent,tilt)
  write(s,'Line break',i?'Cue keeps “when the bridge opens” together.':'Flow balances the length of the two lines.',53,560,1174,56,27,fg)
  const decision=write(s,'Pilot brief',i?'Choose Cue for both devices. We expect 75% of pilot viewers to watch on phones.':'Both examples use the same words, type size and time on screen.',53,621,1174,60,19,fg)
  if(i)run(decision,'Choose Cue',accent,bold)
  notes(s,i?['The word “when” now starts the second line. Cue keeps a clause together where possible.','The recommendation applies only to this pilot.']:[
    'Which single English subtitle setting should the council approve for phone and TV viewers?',
    'The current setting leaves “when” on the first line. Both examples illustrate the settings and do not reproduce the test scene.'],
    i?[ref1,counts,ref3,'At the forecast mix, Cue scores 88% and Flow scores 84%. Both Cue device rates clear 80%.']:[ref1])
}
const evidence=layout('Programme notes',{
  Title:[box(49,23,1182,87),type(41,ink,display)],
  Subtitle:[box(53,116,1174,78),type(17.5,ink)]
})
{
  const s=evidence(page,{
    Title:'Flow leads overall. Cue leads on phones',
    Subtitle:'TV viewers scored higher under both settings and made up 80% of Flow’s sample but only 20% of Cue’s'
  })
  const devices=['Phone','TV','Overall']
  const tally=({k,n})=>k+' of '+n
  const rows=[['Device','Flow count','Flow rate','Cue count','Cue rate','Cue − Flow'],...devices.map(d=>{
    const a=group('Flow',d),b=group('Cue',d)
    const delta=(b.k*a.n-a.k*b.n)*100/(a.n*b.n)
    return [d,tally(a),rate(a)+'%',tally(b),rate(b)+'%',(delta>0?'+':'−')+Math.abs(delta)+' pp']
  })]
  const table=s.tables.add({rows:rows.length,columns:6,left:53,top:194,width:1174,height:257,columnWidths:[162,213,179,210,173,237],values:rows})
  table.styleOptions={headerRow:false,bandedRows:false,firstColumn:false,lastColumn:false,bandedColumns:false,totalRow:false}
  for(let i=0;i<4;i++){
    table.rows[i].height=i===0?53:68
    for(let j=0;j<6;j++){
      const cell=table.getCell(i,j)
      const rule={style:'solid',width:i===0||i===2?1.55:.75,fill:i===0||i===2?ink:'#BEA594'}
      cell.fill=page
      cell.borders={left:quiet,right:quiet,top:quiet,bottom:rule}
      cell.margins={left:0,top:2,right:0,bottom:2}
      cell.anchor='center'
      cell.text.style=type(i===0?16.5:j===1||j===3?17.5:20,i&&[3,4,5].includes(j)?wine:ink,{
        alignment:j?'right':'left',verticalAlignment:'middle',bold:i===0||[2,4,5].includes(j),italic:i!==0&&j===0
      })
    }
  }
  write(s,'Count definition','Counts show correct answers out of viewers. Gaps are in percentage points (pp).',53,463,1174,53,16.5,ink,tilt)
  const method=write(s,'Study design','Illustrative data. Each of the 1,000 viewers in this convenience sample watched one short scene\nwith one setting on one device and answered one question about the scene.',53,549,1174,91,17.5)
  run(method,'Illustrative data.',wine,bold)
  write(s,'Limits','The results cannot tell us which setting viewers prefer or whether the line break caused the gap.',53,631,1174,63,17.5)
  notes(s,['The pooled rates give TV outcomes four times the weight of phone outcomes for Flow. Cue has the opposite mix.','Use the same device mix for both settings to estimate performance for the next pilot.'],[
    counts,ref2,'Flow had 464 correct answers out of 500 (92.8%). Cue had 438 out of 500 (87.6%). The pooled difference is −5.2 pp.'])
}
{
  const s=evidence(page,{
    Title:'Cue leads by 4 pp in the pilot forecast',
    Subtitle:'We use the same mix for both settings (75% phone, 25% TV) and assume the rates on each device hold'
  })
  const shares=[0,.25,.5,.75,1]
  const axis={typeface:family,fontSize:'14pt',fill:ink}
  const label={...axis,bold:true,fill:wine,fontSize:'15pt'}
  const caption=(t,x,y,w,n=14)=>write(s,'Panel heading',t,x,y,w,43,n,ink,bold)
  caption('GAP BY SHARE OF PHONE VIEWERS',53,196,674)
  chart(s,'line',{
    position:box(44,240,677,349),chartFill:page,plotAreaFill:page,chartLine:quiet,plotAreaLine:quiet,
    lineOptions:{grouping:'standard',smooth:false},
    categories:shares.map(p=>100*p+'%'),
    series:[
      {name:'Cue minus Flow (pp)',values:shares.map(edge),smooth:false,valuesFormatCode:'0',
       line:{fill:wine,style:'solid',width:5},marker:{symbol:'circle',size:8,fill:wine},
       dataLabels:{showValue:true,showCategoryName:false,showSeriesName:false,showLegendKey:false,showPercent:false,showBubbleSize:false,position:'top',numberFormatCode:'+0;-0;0',numberFormatSourceLinked:false,textStyle:label}},
      {name:'Required gap (pp)',values:shares.map(()=>target),smooth:false,valuesFormatCode:'0',
       line:{fill:ink,style:'dashed',width:2.5},marker:{symbol:'none'},dataLabels:{showValue:false}}
    ],
    hasLegend:true,legend:{position:'bottom',overlay:false,textStyle:axis},
    xAxis:{visible:true,position:'bottom',tickLabelPosition:'low',textStyle:axis,majorGridlines:null,line:quiet},
    yAxis:{visible:true,min:-2,max:8,majorUnit:2,tickLabelPosition:'low',textStyle:axis,numberFormatCode:'0',majorGridlines:{style:'solid',fill:'#D6C2B1',width:1},line:quiet}
  })
  caption('PROJECTED CORRECT ANSWERS',774,196,452)
  function estimate(setting,val,phone,tv,y,color){
    write(s,'Forecast for '+setting,setting+(setting==='Cue'?'     ':'   ')+val+'%',773,y,452,89,45,color,display)
    write(s,'Weights for '+setting,'0.75 × '+phone+'% + 0.25 × '+tv+'%',775,y+92,452,58,19,ink)
  }
  estimate('Cue',cue,cp,ct,236,wine)
  estimate('Flow',flow,fp,ft,400,ink)
  const p=write(s,'Threshold calculation','Cue leads by 6 pp on phones and trails by 2 pp on TV. If p is the fraction of viewers on phones,\nCue’s lead is 6p − 2(1 − p) = 8p − 2 pp. At 50% phones, the lead reaches the required 2 pp.',53,612,1174,91,17.5)
  run(p,'At 50% phones',wine,bold)
  notes(s,['The two settings have equal projected rates at 25% phones. Rin needs a two-point advantage to switch.'],[
    counts,ref3,'Phone difference = 86% − 80% = 6 pp. TV difference = 94% − 96% = −2 pp. At the forecast, the gap is 0.75 × 6 − 0.25 × 2 = 4 pp.'])
}
{
  const s=poster('Release decision',ink,paper,coral,'Build lock','12 March',98)
  const line=write(s,'Pilot decision','Choose Cue for the pilot\nwhen at least 50% watch on phones.',53,213,1174,235,49,paper,{lineSpacing:1.03})
  run(line,'when',coral,tilt)
  run(line,'50%',coral,display)
  write(s,'Two conditions','Cue clears the 80% minimum on both devices with 86% on phones and 94% on TV.\nAt a 50% phone share, Cue leads by exactly 2 pp, enough to switch.',53,490,1174,95,19,paper)
  const owner=write(s,'Instructions for Rin','Rin should use the unrounded forecast at build lock. Below 50%, keep Flow.\nAt 49.9%, Cue leads by only 1.992 pp. Use one setting for both devices in this pilot only.',53,602,1174,103,19,paper)
  run(owner,'Below 50%, keep Flow.',coral,bold)
  notes(s,['Apply both tests to unrounded figures. If either test fails, keep Flow. This approval does not cover a broader release.'],[
    ref3,counts,'The required lead is 8p − 2 ≥ 2, where p ranges from 0 to 1. The solution is p ≥ 0.5. With p = 0.499 the lead is 1.992 pp.'])
}
const staged=await PresentationFile.exportPptx(presentation)
const [part]=[...new Set(Buffer.from(staged.data).toString('latin1').match(/ppt\/(?:[\w-]+\/)*charts\/chart\d+\.xml/g))]
assert(part,'Expected an editable chart part')
await finish(deck,dest,{
  explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[3],requiredNativeChartOwnerSlides:[4],
  materializeLiteralChartWorkbooks:true,
  chartSources:{[part]:'Second Line pilot.csv, rows 2–5, and release.md, Pilot rule. Categories are phone shares. Cue minus Flow (pp) = 6 × phone share − 2 × TV share. Required gap = 2 pp.'}
})
const inventory=execFileSync('python3',[path.resolve(resources,'scripts/inspect_deck.py'),path.resolve(dest,'out/deck.pptx'),'--json'],{encoding:'utf8'})
const {slides}=JSON.parse(inventory)
assert.equal(slides.length,5)
samples.forEach((value,i)=>assert(slides[i].text.includes(value)))
assert(slides.every(s=>!s.hidden&&s.notes.length))
assert.equal(slides[2].tables[0].length,4)
assert(slides[3].charts[0].embedded)
await fs.writeFile(path.join(dest,'private','inventory.json'),inventory)
