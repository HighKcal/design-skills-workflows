# 앱 디자인 작업실

**보이는 차이를 믿고 한 번 누르면, 예상한 일이 일어날까?** 앱을 만들어 움직여 보고, 덜 헷갈리게 하는 제작 방법을 새 의뢰에서 다시 시험한다. 모든 명령과 경로의 기준은 이 저장소의 `app/`이다.

[제작 스킬 후보](draft/design-app-flows/SKILL.md) · [후보별로 고친 이유](research/iterations.md) · [실행 환경](research/README.md) · [연구 절차](App_Design_Workflow.txt) · [현재 상태](NEXT.md)

## 브라우저에서 바로 해 보기

각 앱은 HTML 한 파일이다. 저장소 웹 화면에서는 해당 파일을 내려받아 브라우저로 연다. 모두 가상의 자료를 쓴다. 서버가 필요 없다.

| [틈](examples/teum/index.html) | [소리섬](examples/soriseom/index.html) | [한집 한말](examples/housewords/index.html) | [겹길](examples/gyeopgil/index.html) |
|---|---|---|---|
| [![1분 비는 두 일정](examples/teum/gap.png)](examples/teum/README.md) | [![여섯 장의 공연 포스터](examples/soriseom/posters.png)](examples/soriseom/README.md) | [![한 단어를 다른 뜻으로 쓰는 두 집](examples/housewords/preview.png)](examples/housewords/README.md) | [![같은 이름의 인쇄 골목 두 코스](examples/gyeopgil/preview.png)](examples/gyeopgil/README.md) |
| 첫 일정의 **+**를 같은 자리에서 두 번 누른다. | **소금 정원**을 고르고 격자로 전환한다. | 풀이를 고친 다음 방문자에게 공개된 사전을 본다. | 동쪽 코스 안내 저장이 실패한 뒤 관심을 해제한다. |
| [맞닿았다가 겹치는 경계](examples/teum/README.md) | [시간과 그림을 읽는 두 구도](research/lineup.md) | [두 집의 초안을 오가는 법](examples/housewords/README.md) | [실패한 기록을 찾아 재시도](examples/gyeopgil/README.md) |

파일로 연 브라우저의 저장 방식은 환경마다 다를 수 있다. [같은 내용을 쓴 직후와 다시 열었을 때의 차이](research/README.md#파일을-다시-열-때-저장값이-사라질-경우)를 재현했다.

## [새벽 우유](examples/dawn-milk/index.html) · 둘 다 900 mL인데 어떤 팩을 바꿔야 할까

| [여섯 종류 챙기기](examples/dawn-milk/README.md) | [계획만 고치기](examples/dawn-milk/plan.png) | [합계가 같을 때](research/dawn-milk/README.md) |
| --- | --- | --- |
| ![금요일 목장 장보기](examples/dawn-milk/list.png) | ![멸균우유는 2팩으로 늘리고 이미 담은 수량은 유지](examples/dawn-milk/plan.png) | ![하나를 덜고 옆의 초록 팩을 하나 더 챙기기](examples/dawn-milk/bag.png) |

여섯 줄에서 한 번씩 **담기**를 누른다. 파란 우유 계획을 한 팩 줄이고 초록 멸균우유 계획을 한 팩 늘린다. **가방 보기**에서 먼저 고칠 두 줄을 찾아본다. [한 줄과 두 열을 비교한 기록](research/dawn-milk/README.md)도 남겼다.

## [햇조각](examples/haetjogak/index.html) · 같은 고래 두 점 중 어느 쪽을 손볼까

| [고래 세부와 적용할 두 자리](examples/haetjogak/README.md) | [크게 본 북쪽 나비](examples/haetjogak/north.png) | [바뀐 부위를 확인한 뒤 다음 한 점](research/haetjogak.md) |
| --- | --- | --- |
| ![세 점을 고른 시안](examples/haetjogak/before-1.png) | ![포도색 나비와 맑은 물방울](examples/haetjogak/north.png) | ![서쪽 물방울과 북쪽 두 부위의 새 색](examples/haetjogak/after-1.png) |

**네 점 모두 → 바다 → 꿀빛**을 누르고 남쪽 체크를 뺀다. 북쪽 나비 그림에서 주문과 시안을 살핀다. 돌아와 확정한 뒤 남쪽 물방울만 맑게 바꿔 본다. [처음 주문에 따라 달라지는 것](research/haetjogak.md)을 대조할 수 있다.

## 먼저 처리한 주문과 마지막으로 오린 무늬

| [밀빛](examples/milbit/index.html) · 모바일 웹 | [밤여백](examples/snowcut/index.html) · 모바일 웹 |
| --- | --- |
| [![점포마다 대기 중인 팀과 그중 안내할 수 있는 팀](examples/milbit/wide.png)](examples/milbit/README.md) | [![손으로 오린 종이와 그 무늬로 찍은 작은 낙관](examples/snowcut/wide.png)](examples/snowcut/README.md) |
| 두 점포의 12번을 안내하고 숲점 15번까지 기록한다. [먼저 처리한 12번만 되돌린다.](research/milbit.md) | 접은 종이 두 곳을 오린 뒤 펼친다. [한 곳만 메우기 전에](research/undo.md) 어디까지 돌아갈지 눌러 본다. |

## 중계표, 캠핑 짐과 인화 사진

| [여울라디오](examples/yeoul/index.html) · 모바일 웹 | [산 너머 한 밤](examples/overnight/index.html) · 모바일 웹 | [인화 봉투](examples/printroom/README.md) · Android View |
|---|---|---|
| [![중계 종료 후 45분이 비는 세 행](examples/yeoul/even.png)](examples/yeoul/README.md) | [![텐트 본체와 말뚝을 챙겼다](examples/overnight/pack.png)](examples/overnight/README.md) | [![같은 사진에서 이름의 방향과 번호를 보고 고른다](examples/printroom/three.png)](examples/printroom/README.md) |
| 포구 사람들과 장날 라디오를 차례로 연다. [44분과 45분을 구분하게 한 단서](research/airtime.md)도 비교해 본다. | 남은 두 물건을 한 번에 체크하고 다른 가방에 다녀온다. [일괄 취소](examples/overnight/README.md)와 [그림에 겹친 글자](research/paint.md)를 확인한다. | 골목 사진 중 남쪽을 고른다. 세 장을 채운 뒤 한 장을 바꾼다. [두 줄로 늘려도 사라진 번호](research/names/README.md)를 살펴본다. |

## 앱으로 조작하기

| [달아, 아직 안 자?](examples/moonbook/README.md) · Android View | [달꽃 퀼트](examples/dalkkot/README.md) · GTK 4 |
|---|---|
| [![고슴도치와 달이 꽃줄기를 잡고 있다](examples/moonbook/flower.png)](examples/moonbook/README.md) | [![비슷한 두 천의 변을 비교한다](examples/dalkkot/preview.png)](examples/dalkkot/README.md) |
| 친구와 선물을 골라 말을 적는다. 아이 앞에서 그림을 짚어도 편집 화면이 나오지 않는지 본다. [시험 APK 만들기](examples/moonbook/README.md#android-15-시험용-apk) | 천과 자리를 번갈아 고른다. F2로 전체 무늬를 본 뒤 마지막 조각을 되돌린다. [실행과 저장](examples/dalkkot/README.md#실행) |

| [항구의 모양](examples/harbor/README.md) · Qt Quick | [산란](examples/scatter/README.md) · Qt Quick |
|---|---|
| [![먹판과 주홍판의 교정쇄](examples/harbor/preview.png)](examples/harbor/README.md) | [![지금 짚은 막대와 먼저 고른 구간](examples/scatter/pinned.png)](examples/scatter/README.md) |
| 맞춤표를 겹쳐 확정하고 0.1mm 더 옮긴다. 다른 쪽을 거쳐 돌아와 Esc로 직전 확정값을 확인한다. | 12~15초를 고르고 왼쪽 키로 11초를 본다. 위쪽 저장을 누르면 어느 초가 추가되는지 살핀다. |

### [금요 탁구](examples/rallyday/README.md) · Flutter

| [![첫 자리 교대](examples/rallyday/change.png)](examples/rallyday/README.md) | [![같은 점수, 다른 안내](examples/rallyday/undo.png)](research/action-reading.md) | [![승리 뒤 마지막 공 정정](examples/rallyday/win.png)](examples/rallyday/README.md) |
|---|---|---|
| 4 대 4에서 왼쪽을 누른다. | 왼쪽을 한 번 더 누르고 취소한다. | 승부가 난 뒤 마지막 공을 고친다. |

두 선수가 자리를 맞바꿔도 심판은 같은 의자에 앉아 있다. [한 번 더 취소하면 무엇이 달라질까?](research/action-reading.md)

### [풀숲의 토끼](examples/playhouse/README.md) · Compose Desktop

[![무대에서 풀잎과 귀가 맞닿는 지점을 찾는다](examples/playhouse/preview.png)](examples/playhouse/README.md)

줄자를 당겨 귀가 보일 때 `M`을 누른다. `Home`으로 돌아갔다가 민트색 깃발을 짚어 1mm까지 같은 위치가 되는지 본다.

### [한 칸의 도시](examples/han-kan/README.md) · Qt Quick

| [진행 창](examples/han-kan/console.png) | [모퉁이책방을 소개하는 무대](examples/han-kan/stage.png) |
|---|---|
| [![다음 발표자의 핀 마이크를 확인하는 진행석](examples/han-kan/console.png)](examples/han-kan/README.md) | [![책방 모형과 사회자 이현](examples/han-kan/stage.png)](examples/han-kan/README.md) |

`Ctrl+4`로 원격 발표자를 준비하고 `F8`로 가린다. `F2`로 사회자의 이름을 고친 뒤 `F8`과 `F5`에서 각각 어느 문구가 나오는지 본다. [단일 파일 실행과 정정 연습](examples/han-kan/README.md) · [두 시안과 진행석을 고른 근거](research/han-kan.md) · [관객 창을 닫은 뒤 `F6`로 복구](examples/han-kan/README.md#관객-창만-사라졌을-때)

### [막간](examples/makgan/README.md) · Qt Quick

| [내일 집에서 읽을 대본](examples/makgan/tomorrow.png) | [통화가 끝나면 바로 녹음](examples/makgan/monday.png) |
| --- | --- |
| [![공사가 끝나는 시각과 낭독 일정](examples/makgan/tomorrow.png)](examples/makgan/README.md) | [![11일 두 약속이 이어지는 시간표](examples/makgan/monday.png)](research/makgan.md) |

11일 녹음만 먼저 한 시간 늦춘다. 6일에서 **녹음 시간 변경**을 열고 ‘각각 1시간 늦게’와 ‘모두 15:00 시작’을 번갈아 누른다. [같은 네 날짜를 고르고도 세 번만 바뀌는 이유](research/makgan.md)와 [기존 여섯 작품의 차이](runs/0014/result.md)를 볼 수 있다.

후속 앱은 비교가 끝난 뒤 다시 다듬었다. 추가 제작 기회가 있었으므로 스킬의 효과를 판정할 때는 아래의 동결 원본만 쓴다.

### [막간 · 여섯 작품 비교](runs/0014/result.md) · Qt Quick

| [다음 녹음 두 번 찾기](runs/0014/before/views/01/01.png) | [11일 통화가 들어간 시간표](runs/0014/after/views/01/04.png) |
| --- | --- |
| ![주별 목록과 6일 녹음을 표시한 대본](runs/0014/before/views/01/01.png) | ![통화가 끝나는 15시에 바로 이어지는 낭독](runs/0014/after/views/01/04.png) |

각각 다른 설계다. 8일 합독을 그대로 두고 집 녹음을 한 시간 늦춘다. [이어서 쓸 때도 어느 시간이 비는지](runs/0014/review.md), [통화가 아래에 오면 왜 다시 누른 자리에 삭제가 생기는지](research/interval.md) 살펴본다.

### [장날 · 여섯 작품 비교](runs/0013/result.md) · 모바일 웹

| [평소 목록](runs/0013/before/out/02/index.html) | [고른 물건 중 부침용을 뺀 뒤](runs/0013/after/out/02/index.html) | [내일 도착한 세 줄](runs/0013/before/out/01/index.html) |
| --- | --- | --- |
| ![냄비와 부친 두부로 용도를 나눈 목록](runs/0013/before/views/02/01.png) | ![담당을 바꿀 애호박만 버튼 위에 적힌 안](runs/0013/after/views/02/02.png) | ![먼저 옮긴 세 줄이 한 묶음으로 보이는 안](runs/0013/before/views/01/03.png) |

서로 다른 세 설계다. **찌개용 두부를 잘못 샀다고 표시한 뒤** 다시 누르고 부침용만 산 것으로 바꿔 본다. [어느 쪽을 다시 꺼내 쓸지](runs/0013/review.md)는 첫 장의 인상과 직접 고친 뒤에 갈렸다. [담당 창을 닫은 자리에 다시 손을 댄 결과](research/market.md)도 확인했다.

### [한 칸의 도시 · 첫 비교](runs/0012/result.md) · Qt Quick

| [진행석에서 보이는 것](runs/0012/after/views/02/06.png) | [마이크가 넘어간 뒤의 무대](runs/0012/after/views/02/07.png) |
| --- | --- |
| ![서도윤을 복원하고 서도연을 준비한 진행 창](runs/0012/after/views/02/06.png) | ![원격 연결할 서도연의 관객 장](runs/0012/after/views/02/07.png) |

[네 비교 원본](runs/0012/result.md#실행) 중 하나다. 무대에서 보는 이름과 진행석에서 고치는 이름을 나눠 확인한다. [특수 입력에서 비어 보이는 문구](research/forum.md#실제로-글자가-비어-보이는가)와 연속 클릭의 차이가 남아 있다.

## 제작할 때 꺼내 쓰기

[design-app-flows](draft/design-app-flows/SKILL.md)는 현재 시험 중인 제작 스킬이다. 화면 구성과 실제 조작을 함께 다루는 요청에 쓴다. 해당 폴더에는 본문, [상황별 확인법](draft/design-app-flows/references/interaction-checks.md), [브라우저 검사 함수](draft/design-app-flows/scripts/inspect-web.mjs)가 들어 있다. 기존 프로젝트의 실행 환경을 따른다.

> `design-app-flows`를 사용해 이 앱의 좌석 선택 화면을 개선해 줘. 동행 두 명이 같은 줄에 앉을 수 있는지 보고, 다른 날짜를 살펴본 뒤 돌아와 이어서 고르고 싶어. 기존 예약 자료는 그대로 두고 시험 데이터로 좁은 창과 키보드 조작을 확인해 줘.

[이름과 설명의 분류 시험](research/routing/README.md)과 스킬을 제공한 뒤의 제작 비교를 구분한다. 자동 호출과 실제 사용자의 선호는 검증하지 않았다. 채택본과 진행 중인 후보의 상태는 [인수인계](NEXT.md)에서 확인한다.

## 어떤 근거로 바꿨나

- [공개 제품과 제작 과정](research/evidence.md)에서 iPhone 기본 앱의 맥락, Apple과 Microsoft의 공개 방법, 실제 이용자의 호평과 이견, 오픈소스 구현을 대조했다.
- [정지 검토의 순서](research/order.md), [조작 결과를 미리 알려 주는 문제](research/firstlook.md), [어떤 일을 먼저 볼 때 결론이 달라지는지](research/priorities.md)를 따로 시험했다. 검토자는 한 안씩 보고 첫 기록을 남긴다. 직접 사용과 코드를 확인하는 사람도 분리한다. 여기 기록한 익명 비교는 AI 검토다.
- [반복 제작](research/repeat.md)에서는 같은 의뢰의 상대를 바꾸거나 한 작품을 빼도 남는 장점을 찾는다.
- 비교 원본과 검토, 선택 이유는 [0001 산책](runs/0001/result.md) · [0002 퀼트](runs/0002/result.md) · [0003 교정쇄](runs/0003/result.md) · [0004 사전](runs/0004/result.md) · [0005 그림책](runs/0005/result.md) · [0006 측정](runs/0006/result.md) · [0007 그림자극](runs/0007/result.md) · [0008 탁구](runs/0008/result.md) · [0009 그림책](runs/0009/result.md) · [0010 종이 오림](runs/0010/result.md) · [0011 손목토시](runs/0011/result.md) · [0012 건축 포럼](runs/0012/result.md) · [0013 장날](runs/0013/result.md) · [0014 막간](runs/0014/result.md)에서 살펴볼 수 있다.

## 검증을 다시 실행하기

```bash
python3 -B lab.py status
python3 -B -m research.checkpoint
python3 -B -m unittest discover -s tests
python3 -B -m research.archive 0006 --rebuild
```

Python과 Pillow가 필요하다. 마지막 명령은 종료한 비교의 익명 사본과 오프라인 비교 페이지를 복원한다. 비공개 계획이 빠진 공개 사본에서는 그 부분이 미검증으로 표시된다. 실행을 준비할 때는 [모바일 웹·GTK·Qt](research/README.md), [Android](research/android/README.md), [Compose Desktop](research/compose/README.md), [Flutter](research/flutter/README.md) 중 필요한 환경을 고른다. 각 문서에 실제로 실행한 범위와 실기기에서 더 확인할 일을 구분했다.
