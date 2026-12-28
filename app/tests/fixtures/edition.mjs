/** Synthetic data shared by the display controls and the reload timing probe. */
const original = [
  {id:'12',home:'풀잎',word:'동그라미',sense:'품앗이하는 친구'},
  {id:'21',home:'풀잎네',word:'동그라미',sense:'보름달'},
];
const pending = '내 차례를 기억해 주는 친구';
const revised = [{...original[0],sense:pending},original[1]];
const text = original.map(row => Object.values(row).join(' ')).join('\n');

function fixture(fault) {
  return `<!doctype html><html lang="ko"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width"><title>동그라미</title>
    <main></main><button>초안</button><button>읽기</button><button>확정</button>
    <textarea hidden></textarea><script>
    const main=document.querySelector('main'), field=document.querySelector('textarea');
    const [edit,read,save]=document.querySelectorAll('button');
    const data=JSON.parse(localStorage.getItem('edition'))||${JSON.stringify(original)};
    function show() {
      main.replaceChildren();
      for(const item of data){
        const row=document.createElement('article');
        for(const v of Object.values(item)) {
          const s=document.createElement('span');s.innerText=v;row.append(s);
        }
        main.append(row);
      }
    }
    show();
    edit.onclick=()=>field.hidden=false;
    read.onclick=()=>field.hidden=${fault !== 'leak'};
    save.onclick=()=>{
      data[0].sense=field.value;field.hidden=true;show();
      if(${fault !== 'lost'})localStorage.setItem('edition',JSON.stringify(data));
    };
    </script></html>`;
}

export {original, pending, revised, text, fixture};
