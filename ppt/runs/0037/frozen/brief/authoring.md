# 편집용 파일

`base.pptx`와 `base.mjs`는 같은 작품이다. 사진 원본은 `request.md`와 같은 폴더에 있다. 받은 원본을 보존한다. 전용 작업 폴더의 `build.mjs` 한 파일로 최종본을 재현해야 한다. 결과물에 작업자 이름과 고정 경로를 적지 않는다.

- `source tools/runtime.sh`와 제공한 글꼴 설정을 사용한다. 명령은 `"$RUNTIME_NODE" 작업경로/build.mjs 새출력경로 받은의뢰폴더 받은스킬폴더`다. `base.mjs`에서 시작해도 된다. 처음 두 인수는 원본과 같다.
- 1280 × 720 화면이며 `photographicDeck`이 새 출력 폴더를 만든다. 사진을 넣을 때 기존 텍스트를 앞으로 가져온다. 원본 픽셀 단위로 왼쪽·위·너비를 지정하면 배치 비율에서 자를 높이가 정해진다. 같은 그림을 여러 장에 걸쳐 잘라 써도 따로 편집할 수 있다.
- 시안에는 `const {preview}=await import(path.resolve('tools/engine.mjs'));`를 추가한다. 최종 저장 대신 끝에서 `await preview(D.presentation,path.join(dest,'preview'));`로 미리 볼 수 있다. `preview/0001.png`부터 확인한다.
- 최종 코드는 원본처럼 `await D.save`를 한 번 실행한다. `out/deck.pptx`, `author/preview` 제작 화면, `preview` 재개봉 화면, `actual/views`의 LibreOffice 전체 렌더를 확인한다. 이미 있는 폴더에 다시 저장하지 않는다. 완성 코드에서 앞선 시안이나 임시 파일에 의존하지 않는다.

한 작품에 글꼴 한 집안을 쓴다. 원본은 Barlow Condensed다. Instrument Serif, Liberation Sans도 있다. Instrument Serif에 굵은 파일은 없다. `disc.png`는 1254 × 1254다. 마지막 `D.save`에서 `tables`에 실제 표가 들어간 장 번호들을 적는다.

## 네이티브 표를 쓸 때

문자열의 2차원 배열을 `values`로 두고 `const tbl=s.tables.add({name,left,top,width,height,values,rows:values.length,columns:values[0].length,columnWidths})`로 만든다. `columnWidths`는 각 열의 너비 배열이다. `tbl.rows[r].height`로 행별 높이를 정한다. `const cell=tbl.getCell(r,c)`의 `fill`, `margins`와 `borders`(top, left, right, bottom 각각 값 지정. 보이지 않는 가장자리에는 quiet), `anchor`와 `text.style`을 사용한다. 사진이 표를 가리지 않는지 확인한다.
