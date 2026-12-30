# 웹 디자인 연구 인수인계

2026-12-30 11:38 UTC. **web/ · 0007 closed, keep.** 소풍 대여점 시제품과 그림을 제작 중. 제작 지침 미채택.

## 다시 시작할 때

새 재개 요청이 들어오면 루트의 AGENTS.md를 읽고 루트에서 아래 Git 조회로 담당 변경과 인덱스를 확인한다.

```bash
track=web
git status --short --untracked-files=all -- "$track/"
git diff -- "$track/"
git diff --cached -- "$track/"
```

이후 모든 일반 명령의 작업 디렉터리를 `web/`으로 지정한다. [실행 지시문](Web_Design_Workflow.txt)과 이 파일을 읽고 아래 순서로 시작한다. 새 체크아웃은 [검증 환경](research/README.md) 첫 절을 참고한다.

```bash
python3 lab.py status
./with-env python3 -m research.history
./with-env node --test tests/change-plan.test.mjs tests/change-passage.test.mjs
```

**재개 지점** `./with-env node work/surface/main/daPictures.mjs 320:640:200 390:844:150:nnhx 1440:900:100:nx`로 열어 본다. 작업본 `research/scope/picnic/`의 큰 글자 배치, 작은 창의 사진 확대와 초점, 지연 로딩과 복귀를 고친 뒤 검증해 저장한다. 이전 캡처는 `work/spaces/daisy-idEU7b`, `daisy-GYIzdH`에 있다. 예비 방문은 조건 동결·등록 전으로 미실시다.

## 결정과 근거

- [W1](runs/0001/results.md) d691f3c. 새 사이트에서 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀를 진단했다.
- [W2](runs/0002/results.md) c61d25a. 기존 제품의 사용 흐름은 후보가 네 쌍 모두 다수였다. 두 제품의 첫 비교에서 통일성 열세, 첫 웹진 037의 설명과 건물 정보 겹침으로 유지했다. [검사](runs/0002/checks/README.md)에는 조작 120경로와 키보드 288경로, [수리 실험](research/grid-repair.md)이 있다.
- [W3](runs/0003/results.md) 선확정 7fc9b77, 등록 4f649a4, 결과 bb68de2 원격 확인. [그림 판독](research/diagrams/reading.md)과 [라벨](runs/0003/frozen/bench/label-limits.md) 검증 뒤 새 그림자극 기사·편성 도구 각 두 쌍을 제작했다. 시각 검토 16명과 기술 검토 2명의 [기록](runs/0003/review.md)을 공개 전 봉인했다. 두 번째 편성 도구의 명료성은 기준 4표, 시각 완성도는 후보 4표였다. 추가 복귀 경로를 제외해도 유지다.
- [W4](runs/0004/results.md)는 15:12 UTC 종료. 604dd01 원격 포함 확인. 산책 사진 기사 첫 쌍의 명료성, 칼코등이 수업지 둘째 쌍의 시각 완성도에서 기준이 앞섰다. 다른 두 쌍에서 후보가 더 명료했다. U+0085만 쓴 메모의 파일 수신을 제외해도 유지다. 4회차 이력과 원본 서명 일치. 준비본은 work/staging-0004로 옮겼다. 당시 제작과 검토를 모두 마쳤다.
- [W5](runs/0005/results.md)는 04:51 UTC 종료. f8a68c6 원격 확인. [제작](runs/0005/making.md) 8건, 별개 AI 검토 148건의 [판정 입력](runs/0005/review.md) 152행을 공개 전에 확정했다. 후보 A는 헤엄집의 사용 장면에서 세 칸을 지지받았다. 첫인상 두 칸은 기준 B였다. Chromium에서 복귀 시 후보 세 사이트는 그림이, 한 곳은 TXT도 선택과 달랐다. WebKit 방향키 후 초점이 보이지 않는 경로는 양쪽 네 쌍 모두에서 나왔다. [제작 지침](runs/0005/frozen/draft/web-craft/SKILL.md)은 연구용이다.
- [W6](runs/0006/results.md) hold. 후보의 복귀 일치 48/48, 기준 36/48. 키로 옮겼을 때 초점과 대상 이름의 요건은 둘 다 0/4였다. 독립 실행본은 원본과 분리했다.
- [W7](runs/0007/results.md) keep. [사전 조건](runs/0007/frozen/bench/criteria.md), [제작 기록](runs/0007/making.md), [익명 검토](runs/0007/review.md), [88행](runs/0007/observations.tsv). 첫 장면 7/8칸·적용 직전 8/8칸에서 후보를 더 지지했다. 인계는 양쪽 16/16이라 차이를 찾지 못했다. 부스 후보 둘은 WebKit에서 방향키 직후 초점선이 사라졌다. 가방 후보 둘은 Enter를 누른 채 반복하면 적용·취소 뒤 파일까지 내려왔다.

AI 제작과 별도 AI 검토다. [설명문 분류](research/routing/README.md)와 명시적으로 지침을 제공한 결과만 있다. 실제 사람의 선호, 자동 호출, 실기기와 화면 낭독기 발화는 미확인이다. 개인 의견을 저장·전송하지 않는다.

## 이전 작업 위치

[연구·검증 안내](research/README.md), [원본 갤러리](gallery/index.html), [비교 전 등록](research/REGISTRY.md). [W1~W5 선행 기록](https://github.com/HighKcal/design-skills-workflows/blob/b3c9a29d8c6e504030b9b3fb1cb0eec9062c83ea/web/NEXT.md)과 [W7 공개 직전 인수인계 전문](https://github.com/HighKcal/design-skills-workflows/blob/b2336a27fc4c98632cd0fec204dfd1b302b767b9/web/NEXT.md)은 해당 시점에 고정했다. 후자는 12월 29일 일시 중단 상태, 미완 작업과 재개 후 진행 이력을 모두 포함한다. 로컬 보존본은 `work/staging-0007/through-review.md`다. 당시의 ‘다음 작업’을 재실행하지 않는다.

- [한 판만 더](research/surface/dusk.md) bcb6071. 글자 810건·판 전환과 복귀 144건·키 이동 756시점 확인. 40건의 세로쓰기 내부 경고는 제목과 함께 판독했다. 최종 출력 `work/dusk-BIlifh`.
- [Fenloop](research/continuity/press/README.md) 6a1639a. 초점 가림 88/534→0/534 재현. 첫 사본은 누르는 사이 단추가 움직였다. 수리 사본 둘에서 각각 초점 534건·읽기 18건·누르기 99건·TXT 36건을 확인했다.
- [볕그림](research/surface/visit-colors.md) 56fb4d0. 기록 거부 모의와 WebKit 실제 거부를 따로 관찰했다. 복귀 후 실제 PNG까지 60건 확인. 저장 두 곳의 동시 거부, WebKit 파일 경로의 일부 거부 조건은 복구 한계다.
- [파랑해운](research/change/README.md) fc199e2. 24경로 576단계, 216표. [판독](research/change/readings.md)에서 원래 행이 스크롤 위로 가면 아래쪽 요약이 바뀔 때 답이 달라져 W7 단독 관찰과 인계, 좌우 비교를 구분했다.
- W7 `D=work/seven/packets-ct3Ovc`. `dispatch.tsv` 84건 전부 배부·보존. `D/pre-seal`과 b2336a2의 검토문·원표가 같다. 포인터·수령·복귀는 `work/seven/{x1,x2,y1,y2}.json`, 방향키 96경로는 `work/seven/probes-iDWmHw`, 반복 비교 576건은 `work/seven/probes-GYPlUb`. [검사 안내](runs/0007/checks/README.md). 중간 결과와 초안은 공개 배포하지 않는다.

## 7회차 이후
- 10:24 UTC A 후보·B 기준 공개, 10:25 UTC 결정. 공개 이력 7회 일치. 동결본과 바이트가 같은 준비 입력만 `work/staging-0007`로 옮겼다. 별도 출력에서 재현 4쌍·64개 장면을 두 크기로 확인하고 원본 잠금을 다시 시험했다.
- 10:37 UTC 갤러리 14개 과제의 981~1100px 목록 끝 경계와 390px 실사용 TXT를 수정·확인 중. Odd Hour의 V2 보존본은 `work/spaces/studio-second`, 독립 검증 두 건은 `work/spaces/{measure-only,late-only}`에 진행 중이다. V2→V3 `work/spaces/check-s25LgI`와 `work/spaces/check-X2QyrN`에서 방 전환 때 화살표 위치가 바뀐 비교는 엔진별 4/108→0/108. 사진·도면·파일 경로를 마저 확인한 후에만 처음 쓰는 대화를 배부한다.
- 10:41 UTC 갤러리 세 엔진 검사 46/46. 390px 새 8구현 적용 전후 48파일과 목록 10개 경계 폭·복귀·키보드·포인터 경로 포함. `work/surface/main/gallery-final7.log`. W7 반복 대조에 근거해 실행 지시문에 키를 계속 누른 경우를 추가했다.
- 촬영실 V2의 독립 AI 기술 검토 둘을 마쳤다. `work/spaces/{measure-locked,late-locked}.json`에 원문 대조 기록. 방별 치수 3,087건과 TXT 216건이 맞아도 1cm 차이는 그림만 보고 읽기 어려웠고, 320·390px 저장 요청 안내는 12건 모두 가렸다. 사진 지연 시 닫기 24/48회 취소, 확대 재시도 뒤 본 사진은 12/12 실패 유지, 스크립트 전 선택 초기화 12/12. V3→수리 중 `work/spaces/keys-jsrOpr`와 `keys-6Mgjxz`에서 WebKit 1440→900px 방향 전환 후 사진 중심의 270px 이탈이 사라졌다.
- 갤러리와 키 반복 절차는 b2d8610 원격 확인. 단독 검토의 `entryQuery`로 첫 접속부터 조건을 적용하고 한 번만 로드함을 재현했다. `work/surface/main/queryA.log` 10건과 `queryB.log` 13건 통과.
- `work/spaces/studio-fifth` 고정 사본과 실제 구현의 여섯 파일 동일. 독립 보류 응답 시험 66경로(초기 12→수리 66), 도면 2,592판정·108 TXT 확인. `work/spaces/{late-retake,measure-retake}`. 가로 창의 대표 사진 초점이 잘려 `work/spaces/studio-sixth`에서 별도 수리 중. 초기 `work/surface/main/rooms-view-A.log`는 종료 코드 143, 실패·미완료를 포함한다. 비교와 제작 판정은 시작하지 않았다.
- 514e706 원격 반영. [촬영실](research/specimens/rooms.md)의 제목·축소판·조작부·도면 및 3개 검사 확정. 640×320에서 대표 사진을 줄여 초점선이 들어왔다. 가려진 설명은 Page Down·Up에서 실제 고정 높이를 반영한 후 이어졌다. 확대 사진이 아직 준비되지 않았을 때 좌표를 읽던 검사는 그림이 보일 때까지 기다린다. `work/surface/main/rooms-C.log` 102/102 통과, `work/spaces/studio-sixth`가 이 시점의 여섯 파일이다.
- 같은 문서 앞뒤 24경로는 유지됐지만 다른 문서에 갔다 돌아오면 모두 기본값. `work/spaces/forget-cihBvm`과 임시 대조 `work/spaces/back-{native,live,end,exit,slot}`. `work/surface/main/back-rooms-{A,B}.log` 6경로와 `work/spaces/before-yi7uZ2` 추가 30경로씩. 추가 대조에서 slot 30/30, exit 24/30, live 11/30. 저장 거부와 두 번째 방문을 구분해 보완한다.
- 8d8ffdf 원격 반영. 촬영실의 새 복귀 처리에서는 네 값을 탭에 두고 문서 내 링크가 한 방문 식별자를 공유한다. `work/spaces/before-xocSre`에서 30경로 일치. 실패 모의에서 쓰기 누락을 감지해도 과거 값이 남던 문제를 수정했다. `work/surface/main/rooms-R1.log` 3개 하위 실패와 `rooms-D.log` 전 검사 150건 통과. [기술 근거](research/specimens/rooms.md).
- [예비 방문 조건](research/specimens/protocol.md) 확정. `work/surface/main/preCaption1.log` 네 쌍의 첫 화면·복귀 화면은 설명만 가리면 같고 대여 안내창과 TXT가 같다. [진행표](research/specimens/visits.mjs)와 [대조](tests/rooms-visit.test.mjs)를 배부 전 고정했다.
- 49dde08 원격 반영. 예비 방문 `work/spaces/visits-N8HHe1`의 사본 8개와 `order.txt`, 대화별 START.txt를 준비했다. 배부 직전과 완료 때 `sent.tsv`에 각각 남긴다. 해당 대화가 완료했다고 알리기 전에는 답변 파일을 열지 않는다.
- 1~6 응답 완료, 7·8 배부. `work/surface/main/visScan.mjs`로 완료 건만 별도 사본에서 되짚는다. `work/spaces/visits-N8HHe1/replay-{1,2,3}.json` 원본 화면 46장·TXT 3개 동일.
- 1~8 완료. `work/spaces/visits-N8HHe1` 안에 `received.json`과 `check-reader.json`을 보존·대조했다. 방문 응답 56개, 원본과 같은 화면 119개, 같은 TXT 8개. `replay-번호.json`과 `order-judge.tsv`는 5번 답까지의 77장을 별도로 재확인한 판독과 일치한다. `work/surface/main/roomsRecords.py`로 원문과 단계·크기·시간 조작·회전·다운로드를 대조했다. 요금은 제시 화면에서 별도로 읽었다.
- [예비 방문 결과](research/specimens/readings.md). 다섯 번째까지 당일 조건은 양쪽 4/4, 연출 예시까지 맞힌 답은 직접 표시 4/4와 열기 0/4. 후자 네 건은 예시를 본 기회가 없었고 추가 사용 뒤 양쪽 4/4. 복귀 화면 한 장에 두 근거가 함께 있었던 경우는 1440의 직접 표시 2건. `work/surface/main/postCaption1.log` 네 쌍의 문구 노출·달라지는 영역과 파일 확인값 통과.
- 616dd15 푸시 확인. [좌석](research/scope/seats.md), [지도·협업·사진](research/scope/views.md), [Enter 입력](research/scope/press.md) 원문 대조. VSEAT 390px 실제 두 구역과 개별 좌석, 복귀·다음 구역을 관찰했다. 임시 원본은 `work/spaces/visit-yec7Uv`와 `view-nP0mfn`에만 뒀다. 두 독립 반론은 W7 동률과 촬영실 정보 노출 차이를 지적했다. 이때 근거 노출과 문항의 반례를 실행 지시문에 추가했다.
- 708155d 푸시 확인. 공통 모델 함수는 `research/specimens/stage.py`, 기존 촬영실은 `model.py`. 원래 그림을 건드리지 않고 `work/spaces/rebuild-loaiREtM`에서 세 장을 다시 만들어 대조 중이다. 새 소풍 장면은 `research/specimens/picnic.py`와 `work/spaces/picnic-gLRuB2E6`에 별도 제작한다.
- 첫 렌더링은 41/72 시점에 종료 코드 143. 기존 파일은 그대로다. 새 폴더 `work/spaces/recheck-ZmhhlvHR`에서 같은 원본 모델 세 개를 차례로 검증 중이다. 소풍의 작은 시안 tune·evening·tea a→b에서 천이 비어 보이던 끝과 컵 안쪽을 수리했다. evening-c에서 안테나를 바깥으로 돌렸다. `work/spaces/picnic-gLRuB2E6`에서 세 장을 순서대로 1600px로 만드는 중이다.
- 촬영실 재생성 3장과 별도 분리 전 아침 1장 완료. `./with-env node work/surface/main/cmpWebp.mjs dawn noon dusk old-dawn`로 픽셀 차이 대조. [수치](research/specimens/model.md). 소풍 최종 3장과 배포 사본은 cmp 일치, 잘못된 입력 7건 거부. `work/spaces/daisy-v1/`에 첫 시제품을 따로 보관하고 입력과 복귀를 독립 검토 중이다. `work/spaces/daisy-labels-wyXyKj`의 288px 그림만 본 AI 검토에서도 세 장의 물건·색을 식별했다. 확대 아이콘이 손잡이에 걸리는 점도 지적했다.
