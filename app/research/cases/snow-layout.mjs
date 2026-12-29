/** Layout stress only. Change the text in place without dispatching 10,500 app actions. */
import {engines} from '../mobile.mjs';
import {openPaper,draw,settled} from './snow.mjs';

function measure() {
  const scenarios=[
    ['empty','','종이 밖에서 안으로, 다시 밖으로 그어 보세요.'],
    ['restart','되돌리면 빗금만 메워요.'],
    ['free','누른 채 미리보기 · 밖에서 놓으면 취소'],
    ['press','놓으면 메워요 · 밖에서 놓으면 취소'],
    ['leave','놓으면 오려요 · 밖에서 놓으면 취소'],
    ['error','누른 채 미리보기 · 밖에서 놓으면 취소','종이 바깥이나 이미 오린 곳에서 시작해 보세요.'],
    ['instruction','되돌리면 빗금만 메워요.','‘되돌리기’를 누르면 빗금 친 곳이 메워져요.'],
    ['success','누른 채 미리보기 · 밖에서 놓으면 취소','방금 오린 곳을 메웠어요.'],
    ['open',''],['quiet',''],
  ];
  const root=document.documentElement;
  const bounds=el=>{const {x,y,width,height}=el.getBoundingClientRect();return [x,y,width,height]};
  const layout={};
  for(let size=100;size<=200;size+=5){
    root.style.fontSize=size+'%';
    layout[size]=scenarios.map(([state,text,prompt='접힌 쪽과 둥근 끝도 오려 보세요.'])=>{
      const cut=!['open','quiet'].includes(state);
      book.dataset.view=cut?'cut':state;
      book.toggleAttribute('data-mend',state==='restart'||state==='instruction');
      hint.textContent=prompt;
      where.textContent=text;
      const buttons=[...document.querySelectorAll('button')].filter(b=>
        b.offsetWidth&&b!==reveal&&getComputedStyle(b).visibility!=='hidden');
      const parts=[...buttons,...document.querySelectorAll('header,.copy,.footnote'),book];
      const spills=parts.filter(el=>el.scrollWidth>el.clientWidth+1||
        (el.scrollHeight>el.clientHeight+2&&getComputedStyle(el).overflowY==='hidden')).map(el=>el.id||el.localName);
      const small=buttons.filter(b=>b.offsetWidth<44||b.offsetHeight<44).map(b=>b.id);
      const touching=buttons.filter(b=>{
        const s=b.querySelector('span:not(.editing):not(.viewing)')||b.querySelector(cut?'span.editing':'span.viewing');
        const r=b.getBoundingClientRect(),a=s.getBoundingClientRect();
        return a.left-r.left<2||r.right-a.right<2;
      }).map(b=>b.id);
      return {state,place:bounds(work),buttons:bounds(forward),spills,small,touching};
    });
  }
  root.style.removeProperty('font-size');
  describe();drawGuide();
  return layout;
}

const sizes=[320,331,339,340,360,375,390,410,430,470,500,549,550,568,600,620,667,720,749,750,844,896,930,1024,1280];
for(const [name,lib] of Object.entries(engines)){
  const browser=await lib.launch();
  try{
    const {page,close}=await openPaper(browser);
    try{
      for(const key of 'AC')await draw(page,key);
      for(const width of sizes){
        const height=width>=1024?740:width>=750?390:width>539?320:width<340?568:width<370?760:850;
        await page.setViewportSize({width,height});await settled(page);
        for(const [size,rows] of Object.entries(await page.evaluate(measure))){
          const unique=(key,round=false)=>new Set(rows
            .filter(r=>key!=='buttons'||r.state!=='quiet')
            .map(r=>(round?r[key].map(Math.round):r[key]).join(','))).size;
          const count=unique('place'),foot=unique('buttons'),pixels=unique('buttons',true);
          const risks=rows.filter(r=>r.small.length||r.spills.length||r.touching.length);
          const details=risks.length||count>1||foot>1?rows:null;
          console.log(JSON.stringify({name,width,height,size:+size,count,foot,pixels,risks,rows:details}));
          if(count!==1||pixels!==1||risks.length)process.exitCode=1;
        }
      }
    }finally{await close()}
  }finally{await browser.close()}
}
