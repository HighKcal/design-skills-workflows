# 로컬 제작 도구

원본은 `request.md`와 같은 폴더에 있다. 제작자는 자기 작업 경로에서 독립 실행되는 `build.mjs` 한 파일을 남긴다. 전용 런타임과 서체가 설정된 프로젝트의 `ppt/`에서 실행한다. 소스에는 고정 경로나 작업자 이름을 기록하지 않는다.

```js
import fs from 'node:fs/promises';
import path from 'node:path';
const [dest,brief] = process.argv.slice(2);
const {photographicDeck,box} = await import(path.resolve('examples/photographs.mjs'));
const {preview,quiet} = await import(path.resolve('tools/engine.mjs'));
const D = await photographicDeck(family,dest); // family는 선택한 서체의 이름
const {layout,photo,text,style,notes,save}=D;
const image=async(name,w,h)=>({blob:await fs.readFile(path.join(brief,name)),w,h,contentType:'image/png'});
```

- `photographicDeck`가 새 출력 폴더를 만든다. 1280 × 720, `box(x,y,w,h)`는 왼쪽 위 기준이다. 서체는 한 편에 한 집안이다. Barlow Condensed, Instrument Serif, Liberation Sans 중 자유롭게 고른다. Instrument Serif는 굵은 파일이 없다.
- `const s=layout('이름',{})(배경색,{})`로 한 장을 만든다. `style(포인트,색,{bold,alignment,verticalAlignment,wrap})`에서 기본 여백은 0이다. 제목 자리 등은 `const make=layout('이름',{Title:[box(...),style(...)]}); const s=make(배경색,{Title:문자열})`처럼 여러 번 쓸 수 있다. `text(s,이름,문자열,box(...),style(...))`로 본문을 추가한다. `notes(s,[진행문단들],[근거문단들])`로 노트를 적는다.
- `photo(s,원본,파일 전체에서 유일한 이름,대체 설명,box(...),[원본에서 x,y,너비])`를 쓴다. 원본은 위의 `await image(파일명,너비,높이)`를 쓰며 각 PNG를 한 번만 읽는다. 자를 높이는 배치할 영역의 비율에서 정해진다. 자를 곳은 원본 픽셀로 지정한다. 같은 파일을 여러 번 잘라도 PPTX에서는 각각의 사진이다. 사진을 놓을 때 기존 텍스트를 앞으로 가져온다. 회전할 때 반환 객체에 `rotation`을 도 단위로 준다. pops.png는 1536 × 1024다. 한쪽씩 넣으려면 양옆 절반을 자르거나 원본을 보고 원하는 크기로 자른다.
- 간단한 시안은 끝에서 `await preview(D.presentation,path.join(dest,'preview'))`만 실행해 본다. 그 출력의 `preview/0001.png`부터 순서대로 확인한다.
- 최종 소스는 위 시안용 명령 대신 `await save(5,{tables:[표가 있는 장 번호들],shareMedia:true})` 한 번으로 끝낸다. 결과는 `out/deck.pptx`, 제작 화면은 `author/preview/`, 재개봉 화면은 `preview/`, LibreOffice 전체 렌더는 `actual/views/`다. 이미 존재하는 폴더에 또 저장하지 않는다. 저장 시 원본 그림 공유, 설명 보존, 파일 재개봉, 실제 렌더가 포함된다.
- 실행 형태는 `"$RUNTIME_NODE" 작업경로/build.mjs 새출력경로 받은의뢰폴더 받은스킬폴더`다. 저작 코드에서 받은스킬폴더 인수는 쓰지 않아도 된다. 실행 시 이전의 시안 소스나 결과물, 추가 파일에 의존하지 않는다.

## 네이티브 표를 쓸 때

문자열의 2차원 배열을 `values`로 두고 `const tbl=s.tables.add({name,left,top,width,height,values,rows:values.length,columns:values[0].length,columnWidths})`로 만든다. `columnWidths`는 각 열의 너비 배열이다. `tbl.rows[r].height`로 행별 높이를 정한다. `const cell=tbl.getCell(r,c)`의 `fill`, `margins`와 `borders`(top, left, right, bottom 각각 값 지정. 보이지 않는 가장자리에는 quiet), `anchor`와 `text.style`을 사용한다. 사진이 표를 가리지 않는지 확인한다.
