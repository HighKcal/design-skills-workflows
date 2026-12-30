# 파일 만들기

배정된 작업 폴더에서 `build.mjs` 하나로 만드는 자료다. 이 폴더의 요청과 이미지 외에 다른 과제나 자료를 참조하지 않는다. 저작은 제공한 `tools/engine.mjs`와 `examples/photographs.mjs`를 쓴다. 폴더와 파일은 전달된 인수로 찾는다.

```bash
"$RUNTIME_NODE" 작업경로/build.mjs 새출력경로 받은의뢰폴더 받은스킬폴더
```

다음은 호출 예다. `photographicDeck`이 출력 폴더를 만들므로 그 부모만 미리 준비한다. 각 사진은 그림 파일 전체를 그대로 읽고, 원본 좌표로 자른다. 이미지 설명과 개체 이름을 준다. 발표자 노트의 첫 배열은 진행, 두 번째 배열은 출처다.

```js
import fs from 'node:fs/promises';
import path from 'node:path';
const {photographicDeck, box}=await import(path.resolve('examples/photographs.mjs'));
const [dest,brief]=process.argv.slice(2);
const D=await photographicDeck('Do Hyeon',dest);
const scene=D.layout('Scene',{});
const picture=async name=>{
  const blob=await fs.readFile(path.join(brief,name));
  return {blob,w:blob.readUInt32BE(16),h:blob.readUInt32BE(20),contentType:'image/png'};
};
// D.photo(slide,await picture(file),uniquePictureName,altText,box(left,top,width,height),
//         [sourceLeftPx,sourceTopPx,sourceWidthPx]);
// D.text(slide,objectName,words,box(left,top,width,height),D.style(sizePt,color,options));
// D.notes(slide,[cue],[credit]);
// const slide=scene('#FFFFFF',{});
// ... add the content and all six slides before saving ...
await D.save(6);
```

`box`는 화면 좌표다. 원본에서 잘라내는 높이는 화면에서의 가로세로 비에 맞춰진다. 추가한 사진보다 글자가 앞에 오고 사진의 이름은 작품 전체에서 서로 달라야 한다. 글자는 문구별로 직접 편집할 수 있어야 한다. 필요한 사진은 여러 자리를 다르게 잘라도 된다. 그림 파일 자체에 문구를 새겨 넣거나 그림을 프로그래밍으로 그리지 않는다.

시안만 만들 때는 `await D.save(6);` 대신 아래 두 줄을 쓴다. 완성본은 시안이나 임시 폴더에 의존하지 않는다.

```js
const {preview}=await import(path.resolve('tools/engine.mjs'));
await preview(D.presentation,path.join(dest,'preview'));
```

완성본은 `out/deck.pptx`, `author/preview` 저작 화면, `preview` 재개봉 화면, `actual/views`의 실제 렌더를 확인한다. 문제가 된 파일과 다른 새 폴더에 재출력한다. 서체는 한 작품에 한 집안을 쓴다.

1280 × 720, 글꼴은 Bagel Fat One, Black Han Sans, Diphylleia, Do Hyeon, Gowun Batang, Gugi, IBM Plex Sans KR, Yeon Sung, Noto Sans CJK KR 중 선택한다. 그림 네 개는 각각 1536 × 1024다. 노트 진행문은 의뢰의 대괄호와 큰따옴표를 포함해서 장마다 정확히 옮긴다. `python3 tools/rehearse.py 출력경로/out/deck.pptx --rates 3.5 4 4.5`로 대사와 대기 시간을 확인한다.
