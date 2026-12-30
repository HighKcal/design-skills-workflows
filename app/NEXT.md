# 앱 디자인 연구 인수인계

2026-12-30 10:41 UTC · `app/` · [일곱 번째 후보](draft/design-app-flows/SKILL.md) `746191d781f15c203ada5a0fb783f5918a70a2931c5f2ccbf90cb613b2b80bc5`. [장날](runs/0013/result.md)과 [막간](runs/0014/result.md) 모두 `closed / hold`.

[0011](runs/0011/result.md)과 [0012](runs/0012/result.md)는 여섯 번째 후보를 비교했고 모두 `closed / hold`다. 기준은 여전히 스킬 미사용이다. 옛 후보는 `runs/0012/frozen/draft`에 보존했다. 원격에서 관객 창 복구 `232e57c`, 햇조각 `1a351b0`, 새 후보와 두 의뢰 계획 `99b3833`까지 확인했다. 실사용자와 자동 호출은 미확인이다.

## 다음 실행

루트 AGENTS.md, 담당 변경과 두 diff, [지시문 v2.29](App_Design_Workflow.txt)를 확인한다. 작업 디렉터리는 `app/`, 도구는 [환경 안내](research/README.md)를 따른다.

[막간](examples/makgan/README.md) 후속 제작과 검증을 마쳤다. 다음은 `.local/qnames30/clashes.py`와 `.local/{lyric-wasp,interval-desk}/`의 Qt 이름 충돌을 공식 구현과 대조하고 재현법을 정리한다. 다음 후보 근거의 독립 검토 `.local/{basil-sky,moss-rose,harbor-ivy}/notes.md`는 배정을 되풀이하지 않는다.

```bash
python3 -B lab.py status
python3 -B -m research.checkpoint --frozen 0014
python3 -B -m research.archive 0014
python3 -B -m unittest tests.test_checkpoint tests.test_appointments tests.test_interval_visit
```

- 별도 탐색 `.local/dawn-study/variants.md`에 새벽 우유 v11까지 저장했다. 키보드 수량 끝, 가려진 품목의 적용·취소·Esc 복귀를 수정했다. 독립 사용 전에 두 구조의 동작과 조건을 정한다. `.local/interval-desk/anchors.py, five/, lint-first.json`은 Qt 이름 충돌 반례. 다음 스킬 비교 전에 일반 조언과 제작자에게 보이는 자료를 확인한다.

## 막간 후속 예제

- `examples/makgan/Main.qml`. [실행](examples/makgan/README.md)과 [검증 근거](research/makgan.md). `bash research/env.sh qt -m unittest -v tests.qt_makgan_test`는 Linux Qt offscreen과 가상 X11. 기본 두 순서, 8일 왕복, 서로 다른 원시각, 이력, 큰 글자에서 9시각 × 2제안과 단추 가장자리, 눌러 둔 삭제의 대상 교체. `.local/rejoin-30/allMk22.log` 14개 통과. 그중 X11에서 여섯 경로를 반복했다. 별도 제작으로 0014의 결과를 고치지 않는다.
- `.local/paper-calls/{plan,approach,size,mixed}.md`와 `look.py`에 시안 진행. `.local/{coffee-rail,dove-score}/` 조작 모형, `.local/dry-olive/notes.md`와 [공개 사례](research/evidence.md#35-같은-곳을-다시-눌러야-할-때와-거기에-반대-명령이-생길-때), [사전 맥락](research/context.md) 원격 `1caaae1`까지 확인. `a02, a04` Qt 이름 반례는 별도 프로브로 보존한다.
- `.local/paper-calls/a06, a07`는 그림 폭 473과 317. `size.md`와 `scale.review`, `.local/sorrel-lane, marsh-wind` 반대 순서 두 AI가 모두 작은 쪽. 공개 전 8일 후속 검토와 분리했다. `a0{6,7}forecast{s,w}`에서 처음 짚은 두 좌표 4회 재현. 공사 메모와 제안 표시를 다시 배치했다. `a10proof{c,x}`의 취소·확정 자리에서 11일까지 이동하던 문제를 `a11proof{c,x}`에서 고쳤다.
- `.local/paper-calls/mixed.md`, `mixed.py`, `.local/paper-modes/`에 a12와 a13의 차이와 시작점. `.local/{lake-kite,honey-finch}` 같은 시각과 복귀, `.local/{palm-ridge,june-reed}` 각 시각 이동 및 합독. `mixed0.json`, `mixed1.json` 두 순서와 각각 다른 과제에서 모두 구체적인 선택지 B 선호, 결과·입력 수 동률. `bash research/env.sh qt .local/paper-calls/retrace.py 0 1`로 8경로 44입력의 화면과 저장 상태를 재현했다. 원본과 다른 추가 제작 기회가 있다. 미리 알았던 햇조각과 관객 창의 조언은 있으나 막간과 표현 차이를 언급한 사람은 없었다. 실사용자 결과가 아니다.
- `a13→a16`에서 수정안을 열고 첫 선택지까지 Tab 7회→1회. `a17-a/960-9.png` 눈금과 2시간 표기 충돌, `a18mid/07-editor.png` 90분 표기와 버튼 겹침. `a19edge`에서 11일 16시 확정 상단을 누르고 981,677을 다시 누르면 통화도 등록됐고 `a20edge`에서 해결했다. `.local/ink-marsh/notes.md` 독립 QA와 `.local/paper-calls/{nav,hold,negatives,held-mouse}.py`에서 17시 끝과 Space를 누른 삭제의 다른 통화 재실행을 확인했다. `.local/rejoin-30/{limit-a20,limit-a21,mh20,mkPrevLimits2,hm22}`에서 이전 실패와 수정 대조. 최종 `a22`, `showcase.py`로 대표 10장 전후 동일. 지시문 v2.29에 영역과 키보드 전환을 추가했다.
- `.local/rejoin-30/{mPy22Full,mQt22Full}.log`에서 Python 212개, Qt 전체 72개 통과. 0014 공개 사본과 동결본 일치. 최종 제작본 `qmllint --max-warnings 0` 통과.

## 막간 완료

- [0014 막간](runs/0014/result.md) 2026-12-30 09:46 UTC `closed / hold`. A 미사용, B 일곱째, D 여섯째 진단. [공개 전 기록](runs/0014/review.md)은 봉인됐다. 다시 제작·배정·공개하지 않는다. [재현 안내](research/interval.md)의 Linux Qt Quick 한 창 6편 × 2크기 × 2환경 기본 경로, offscreen 추가 84개. f 24점과 h·r 32경로 135입력 재현. 첫 예측과 인계 모두 동률, 우선순위 24개 모두 반복 불성립. 제작자 일부가 재개 조언이나 실행 지시를 읽어 독립 효과 해석도 제한된다. 장날과 막간 두 의뢰 모두 끝냈으며 일곱째 승격 보류다.
- `.local/interval-desk/`에 `cast.json, selection.log, reviewers.json, packets.py, m14-*.md, episode.py, recheck.py, judge.py`. 원자료 `u0..u5`(작은 창 s, X11 x·xs), `test0..test5`, `predictions, visits-h, visits-r`. `.local/rejoin-30/`의 `act14*, side14*, preview14*, predictions14, visitsH14, visitsR14, diffH14`. 첫 flatMap 미지원 검사 시도는 `failed-flat-*`에 보존. 진행자와 독립 구현 검토 기록 `.local/{reed-almond,linen-east}/notes.md`.
- 배정 밖 검증. 11일만 미리 옮긴 뒤 전체 조정 `late-stages/` 6경로. 추가와 삭제가 맞닿은 위치 `recontact/` offscreen 30경로와 A2 추가 X11 8경로. `postcheck.md` 및 `.local/rejoin-30/repeat14{,s,x}`. A2의 시각순 정렬이 반복 클릭에서 통화를 지우거나 빈 초안을 남긴다. A1은 같은 값 수정 중 ‘미적용’ 표기. 구현 원본은 변경하지 않는다.
- [Qt 한 창 도구](research/qt-play.md) 원격 `08f826b` 확인.
- [일정 근거](research/evidence.md#34-다음-약속-찾기와-그-사이에-새-일을-잡기) 원격 `66afba9`. `.local/{wild-poem,cloud-coral,flint-linen,olive-jet}/notes.md`에서 이용자·제품·판정 반례·조작 도구를 독립 검토하고 원문과 합성 사례를 대조했다. [Qt 익명 사용](research/qt-play.md)은 인계용 첫 장면과 직접 입력, 첫 관찰 마감과 최종 답, 다른 좌표에 눌러 같은 장만 본 경우를 구분한다. 이전의 두 창 기록 32개에서 이력 대조 성공. `cm-birch-a, cm-iris-a`는 과제가 없어 제외. 과거 결과를 교체하지 않는다.
- `.local/interval-desk/canary.py`로 첫 한 번은 진행자가 눌러 준비만 하고 1을 읽은 사람이 2로 만든 뒤 반대 순서도 확인했다. `.local/rejoin-30/`의 `revDesk, revDeskRun, host2, hostFull, qStages, py14a`, Qt 전용 `hostFinal`. Python 196개, Qt 최종 58개 통과. 단일·두 창 검토 12개와 양쪽 표시 환경 확인 2개를 포함한다. `python3 -B .local/interval-desk/probe.py -v`에서 날짜를 바꿔도 네 건, 통화 시작이 겹치는 경계 검산 등 5개 통과.
- `.local/interval-desk/{recheck.py,judge.py}`로 공개용 입력과 순서·검토자의 선택을 대조했다. `.local/rejoin-30/{py14suite,qt14suite}` Python 212개와 Qt 58개 통과. 0014 공개 사본 대조 통과. 지시문 v2.28에 정렬의 양쪽 순서와 사전 정보 확인을 추가했다.
- 원격 `cbcb37b`까지 0014 판정과 공개 사본을 확인했다.

## 장날 완료

- 원격 `e9aec34` 확인.
- [장날](runs/0013/result.md) 6편 × 4환경 × 6경로 144개, 직접 짚은 예측 24점과 조작 24경로 140회 모두 재현. Python 196개와 브라우저 307개 통과. 완료된 마감·납품·검토는 다시 시작하지 않는다. `research/archive.py`로 지문을 확인할 수 있다.
- 공식 11·22·12·21 순서로 확정 직전 예측은 모두 동률, 일상은 ?BBB, 첫인상은 ?AAA. 도착 뒤 배정은 모두 두 번. 이동을 처음부터 해 본 4명은 나중에 본 안을 골랐다. AI 34명의 서로 다른 역할을 [공개 전 기록](runs/0013/review.md)에 구분했다. [재현 자료](research/market.md)에는 동일 지점과 첫 버튼 안 근처에 다시 손을 대서 다른 품목이 바뀐 경우도 있다. 원본은 고치지 않는다.
- `.local/market-desk/`에 제작·검토 배정표 `cast.json`, `readers.json`, `maker.template`, `full13-0`~`5`와 `jump/`, `points.json`, `layer.notes.md`를 남겼다. `.local/rejoin-30/`에는 `m13-{f,v,d,r,i}.md`, `coords.py`, `visits.py`, 검산 `vis13, near13, land13012, land13345, repeat13final, py13full, node13full`가 있다. 필요하면 [첫 답 고정](research/firstlook.md) 원격 `821dead`, 실제 순서 대조 `fd3b77b`를 참조한다.
- [새 비교 계획](research/iterations.md#일곱-번째-후보). 장날 여섯 편 제작·납품·검증 기록 마감 뒤 07:57 UTC에 두 번째 독립 일정 의뢰 `.local/plum-kite/request.md`를 열었다. `막간`은 작업실 컴퓨터에서 두 주의 녹음 예외와 통화 약속을 다룬다. 한 과제에서 얻은 결과로 다음 제작 전 지침을 바꾸지 않는다.
- 독립 조사 자료는 `.local/{breeze-hazel,wheat-ash,bloom-pine,elm-melon,cloud-pea,cassia-loom,birch-oar}/notes.md`다. [공개 근거](research/evidence.md) 32·33절 원격 `ac83d5f` 확인. 행과 그림 타일의 차이는 별도 `.local/orchard-log/notes.md` 조사와 원문 확인을 마쳤다. 별도 시안 `.local/dawn-study/plan.md`는 장날 제작자와 분리하며 채택에 쓰지 않는다. `.local/rejoin-30/`에서 끝낸 시각·조작 진단을 채택 근거로 섞지 않는다.

## 햇조각 완료

- [실행](examples/haetjogak/README.md) · [설계와 재현](research/haetjogak.md) · [출처](research/evidence.md#31-유리-장식의-빛과-편집할-부위). 최종 `index.html`은 `.local/rejoin-30/gK.html`의 큰 글자용 열 간격까지 조정한 판이다. `bash research/env.sh node --test tests/haetjogak.test.mjs` 28개, 최종 `ornaments.mjs` 220경로, `ornament-colors.mjs`의 재료 비교 288쌍 통과. `testK, countK*, paintK*, sizeK, inkK0, inkK1` 보존. 첫 대비 검증에서 일부 영역 변화, 안정 후 다시 측정했다. AI 조작, 모바일 웹 에뮬레이션이다.
- 중단 당시 인수인계 원문을 `.local/rejoin-30/before.md`에 보존했다. `.local/agate-cup` 서쪽 주문 과제의 `milk-jute`·`fresh-hay`는 미판정이다. 새 검토자 `new-amber`·`new-lake`만 새로 배정해 완료했다. 시안 확대, 남쪽 제외, 서쪽 주문 확인 세 쌍 모두 그림과 체크를 나눈 안을 선호했다. `.local/sea-halo/{optics,use,use2,split}.md` 및 `gCE.html`·`gDE.html`에 근거가 있다. 문구 비교에서는 주문 확인과 시안 확대의 선택이 달랐다.
- `.local/sea-halo/gF.html`은 앞선 gE와 별도로 `.local/rejoin-30/partsF.mjs`와 `ordersF.mjs`로 확인했다. Chromium·WebKit 두 크기의 각 55경로, 총 220경로. `baseF*.out` 및 `sz0,inkF0,paintF*` 보존. `matchF.mjs`의 서로 다른 원주문에서 같은 시안과 같은 범위 문구가 나온다. WebKit 412의 연속 캡처 차이는 `matchF1.mjs`로 따로 확인했다.
- `.local/rejoin-30/gR.html`의 자리별 표시와 `.local/kettle-apricot/index.html`의 확정 버튼 요약을 두 주문에 배정했다. 각자 처음 본 안에서도 모두 변경 부위를 맞혔다. 네 AI 모두 자리별 표시를 골랐다. 실사용자는 미검증이다. 버튼의 변경 수와 완료 후 안내의 선택 수가 다른 현상을 `.local/cedar-maize`와 `.local/perch-oak`에서 발견했다.
- gR에서 확대를 두 번 누른 뒤 남쪽 견본 자리를 짚으면 서쪽 주문이 적용됐다. 초점만 다른 자리로 옮겼다가 Esc로 나오면 다음 키의 대상도 달라졌다. `visitR.out`과 `visitH.out`에 전후를 보존했다. 2배 글자의 작은 화면도 `headerH.out`의 4곳에서 재현, `headerI.out`의 20곳에서 해소했다.
- `gI.html`에서 실제 변경 수와 복귀 동작을 고쳤다. `gF.html`의 별도 `specialF.out`에서도 빈 공간·연타, 원주문 둘의 적용·취소와 후속 한 점을 확인했다.
- `.local/rejoin-30/glass-plan.md`의 첫 사용 대조는 gF와 gI다. `python3 -B -m research.web_record compare .local/sun-walk .local/linen-wren .local/oak-canary`와 `.local/perfume-tree .local/honey-field .local/coral-bean` 마감. 실제 터치 재현 `again.mjs` 8회 16번 확정값 일치. 최종본에서 자리별 안의 4경로도 다시 실행했다. `receipt-plan.md`에서 마지막 적용 결과의 실제 색을 적은 `gJ.html`과 gI를 비교했다. petal-grey / ruby-dune, field-fog / amber-daisy의 네 명 모두 gJ를 골랐다. 정지 화면 비교의 적용 전후 네 장은 최종 파일 캡처와 일치했다.

## 관객 창 복구

- [한 칸의 도시](examples/han-kan/README.md)에서 관객 창만 닫고 `F5`를 누르면 송출 기록이 서도윤에서 문가람으로 넘어갔다. `.local/rejoin-30/base.qml`과 `reopen.py`, `.local/loft-coral/notes.md`에 원인과 재현을 보존했다. [후속 결과](research/han-kan.md)에는 복구가 미치는 범위와 첫 화면을 읽지 못한 경우를 기록했다.
- `bash research/env.sh qt -m unittest tests.qt_hankan_test tests.qt_hankan_output_test`. 기존 8개 통과. 새 중단 시험 6종도 Qt offscreen과 격리 X11에서 각각 통과했다. 문구 조합은 합성 입력이다. 실제 영사기와 물리 입력은 미확인이다.

## 앞서 마친 진단

- [작은 그림의 금속선](research/canvas-lines.md)을 검산했다. `.local/sea-halo/lines.md`·`l0…3`에서 첫 시험의 빈 열만 봐서는 차이가 드러나지 않았다. 열별 농도·간격·위치를 나누고 시작점을 바꿨다. 64조건에 그린 448개 측정은 설명을 붙이기 전후 일치했다. `edge1,edge2` 표본과 공개 그림 재현도 확인했다. 관련 시험 3개 통과.
- `web0`의 웹 전체 258/260 통과. [파일 첫 재로드](research/README.md#파일을-다시-열-때-저장값이-사라질-경우)에서 합성 사전 `none`과 상위 단위가 실패했다. Chromium에서 화면은 원래 뜻, 저장값은 비었다. 캔버스 없는 `onlyEdition`에서도 저장 직후 정상인 파일의 29·51번째는 누락됐다. 51번째만 다른 탭에 새 풀이가 있었다. 오프라인 가상 HTTPS는 96/96 정상. 앞선 간헐 실패와 함께 보존한다. 실제 사전 예시의 누락 후 마지막 판 표시와 발행 방지 시험은 두 엔진 모두 통과.
- `46687fc` 원격 반영. `.local/sea-halo/{plan.md,client.md,decide.md}`를 보고 `.local/{fan-mint,lyre-petal}/index.html` 두 흐름을 `sail0`·`sail1`에서 80회 612탭 대조했다. 최종값 일치. 남쪽 시안에서 주문만 보여 주는 경우를 새 색을 고른 시험으로 드러냈다. `python3 -B .local/sea-gauge/check.py`를 검산했다. 이미 같은 색이 있는 55건 중 52건은 지정한 수만큼 달라지지 않는다. 선택 외 속성도 확인한다.
- `.local/sea-halo/g1.html`에서 작은 화면 제목 가림과 크게 볼 때 실제 크기를 고쳤다. `optics.md`의 정지 화면 5쌍에 독립 AI 열 명을 배정했다. `opt1`의 두 큰 그림은 강한 반사, 작은 견본은 약한 반사 선택 일치. `cap1`의 북쪽만 변경은 일치, 세 곳 모두 변경은 엇갈림. 기존 색을 모른다는 지적과 맑은 방울 오독을 확인했다. `g3.html`에서 반사·작은 물방울과 큰 글자 배치를 손봤다. `m0`·`m1` 각 100장면, 가로 넘침 0. 대비 자동 판독 미확인이 있다.
- 시간순 연구 자료 중 사진·Lightroom·VS Code·공예 사용자 사례를 골라 [공개 근거](research/evidence.md#31-유리-장식의-빛과-편집할-부위)에 연결했다.

- 이전 회차, 도구, 예시별 실행 경로와 검증 내역은 [46687fc 시점의 인수인계](https://github.com/HighKcal/design-skills-workflows/blob/46687fc5e17e8f9eeab639efe7434bbc7dba4541/app/NEXT.md)와 [연구 색인](research/README.md)에 있다.
