# 앱 디자인 연구 인수인계

2026-12-30 08:39 UTC · `app/` · [일곱 번째 후보](draft/design-app-flows/SKILL.md) `746191d781f15c203ada5a0fb783f5918a70a2931c5f2ccbf90cb613b2b80bc5`. [장날](runs/0013/result.md) `0013 closed / hold`. 막간의 한 창 인계 검토 준비.

[0011](runs/0011/result.md)과 [0012](runs/0012/result.md)는 여섯 번째 후보를 비교했고 모두 `closed / hold`다. 기준은 여전히 스킬 미사용이다. 옛 후보는 `runs/0012/frozen/draft`에 보존했다. 원격에서 관객 창 복구 `232e57c`, 햇조각 `1a351b0`, 새 후보와 두 의뢰 계획 `99b3833`까지 확인했다. 실사용자와 자동 호출은 미확인이다.

## 다음 실행

루트 AGENTS.md, 담당 변경과 두 diff, [지시문 v2.27](App_Design_Workflow.txt)를 확인한다. 작업 디렉터리는 `app/`, 도구는 [환경 안내](research/README.md)를 따른다.

```bash
python3 -B lab.py status
python3 -B -m research.checkpoint --frozen 0013
python3 -B -m research.archive 0013
python3 -B -m unittest tests.test_checkpoint
cat .local/plum-kite/request.md
```

- `.local/interval-desk/plan-a.md, plan-b.md, maker.template, cast.json`에 원칙과 독립 배정 준비. 아직 0014 미개시. `brief/request.md`와 `bench/plan.md`가 0013 동결본과 같은지 확인했다. 다음에는 막간 의뢰와 사전 계획으로 교체, `python3 -B lab.py begin` 한 번 실행하고 새 동결본만 배정한다. 일곱째를 바꾸지 않는다.
- [일정 근거](research/evidence.md#34-다음-약속-찾기와-그-사이에-새-일을-잡기) 원격 `66afba9`. `.local/{wild-poem,cloud-coral,flint-linen,olive-jet}/notes.md`에서 이용자·제품·판정 반례·조작 도구를 독립 검토하고 원문과 합성 사례를 대조했다. [Qt 익명 사용](research/qt-play.md)은 인계용 첫 장면과 직접 입력, 첫 관찰 마감과 최종 답, 다른 좌표에 눌러 같은 장만 본 경우를 구분한다. 이전의 두 창 기록 32개에서 이력 대조 성공. `cm-birch-a, cm-iris-a`는 과제가 없어 제외. 과거 결과를 교체하지 않는다.
- `.local/interval-desk/canary.py`로 첫 한 번은 진행자가 눌러 준비만 하고 1을 읽은 사람이 2로 만든 뒤 반대 순서도 확인했다. `.local/rejoin-30/`의 `revDesk, revDeskRun, host2, hostFull, qStages, py14a`, Qt 전용 `hostFinal`. Python 196개, Qt 최종 58개 통과. 단일·두 창 검토 12개와 양쪽 표시 환경 확인 2개를 포함한다. `python3 -B .local/interval-desk/probe.py -v`에서 날짜를 바꿔도 네 건, 통화 시작이 겹치는 경계 검산 등 5개 통과.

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
