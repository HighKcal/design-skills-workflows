# 앱 디자인 연구 인수인계

2026-12-29 08:12 UTC · `app/` · 0012 뒤 두 창 예시 제작 중

사용자가 이전 종료 후 이 대화에 직접 재개를 요청했다. [0012 한 칸의 도시](runs/0012/result.md)와 [0011 귤등](runs/0011/result.md)은 모두 `closed / hold`다. 비교 기준은 제작 스킬 미사용이다. [여섯 번째 후보](draft/design-app-flows/SKILL.md) `3e4e1a3` 지문 `d3352b93a3465846bd7d434bf637fce0223982c89d03723eddd49f69a743fc0b`은 두 의뢰에 같은 채로 제공했다. [고정 조건과 판단](research/iterations.md#두-의뢰를-마친-뒤)을 확인한다. 자동 호출이나 실제 사람의 선호를 검증한 것은 아니다.

**첫 실행.** 저장소의 공통 규칙과 `app/App_Design_Workflow.txt`, 기존 변경을 확인하고 `app/`에서 다음을 실행한다. 원래 회차의 제출물과 검토를 바꾸거나 재배정하지 않는다.

```bash
python3 -B lab.py status
python3 -B -m research.checkpoint --frozen 0012
python3 -B -m research.archive 0012 --rebuild
python3 -B -m unittest tests.test_forum
```

**재개 위치.** [두 창 검산](research/forum.md) 뒤의 독립 진단이다. [접수대 실험과 지시문](research/qt-windows.md#문구가-같을-때-실행-취소는-누구의-것일까) `5084311` 원격 반영. [이력 대조](research/forum-history.md) `fafa020` 원격 반영. [사용 순서 점검](research/qt-revisit.md) `11397e0` 원격 반영.

- `.local/bay-rooms/plan.md`와 `.local/ribbon-press/notes.md`, 두 시각 탐색 진행. `t5, r0…10, hr0…5`에서 처음과 재호출 때의 한글 가장자리 차이를 분리했다. 모형 A의 `t7,x7`과 입면 B의 `t13,y7`에서 각 6고유장, 두 환경 총 36교체 확인. `series.py`에서 시각 배정 완료. `research.firstlook compare`로 `.local/rose-casket`·`.local/teal-gable` 첫 장 AA, `.local/whitestone-ash`·`.local/camp-briar` 축소 BB, 네 그림씩 이름·소속 일치. 배정과 원문을 고치거나 되풀이하지 않는다. `navy-pail`·`flax-stone` 전체 인상 AA, 이름과 소속 24장 일치. 검토자 모두 마감했다. 제작 스킬 효과로 세지 않는다.
- 모형은 `.local/bay-rooms/RoomStudy.qml`이 관찰에 쓴 원본이고 `RoomLarge.qml`이 현재 시안이다. `t8`에 이름과 소속을 키웠고 `t9,x9`에서 그림을 직접 그릴 때 여백을 옮겼다. 12교체, 원래 장 복귀 확인. 복구할 때 `bash research/env.sh qt -m research.qt_stage .local/bay-rooms/RoomLarge.qml .local/bay-rooms/fresh --actions .local/bay-rooms/t9.json`으로 기존 결과를 덮지 않는 새 경로에 실행한다. [한글 획 대조](research/qt-windows.md#같은-이름인데-오자보다-많은-픽셀이-달라졌다) `4f51eee` 원격 반영.
- [복귀 때 달라진 획과 오자](research/qt-windows.md#같은-이름인데-오자보다-많은-픽셀이-달라졌다). `.local/chalk-twig/notes.md`의 이름만 둔 경우, `.local/bay-rooms/colors1…6`, `trtest1`에서 같은 프로세스 안의 새 창으로 시험하자 3조건이 달라진 실패, `trloop1`·`trmix1`과 별도 실행 대조. 기본 조건의 1,474와 오자 536을 구분한다. `qall7`의 Qt 전체 34개와 `ret7`의 세 시험, `doc7`에서 여섯 X11 경로의 관객 장과 52교체 확인. `bash research/env.sh qt -m unittest tests.qt_return_test`로 검산한다.
- `.local/side-alley/plan.md` 진행 창 시제품. `d1`에서 가리는 동안 복귀 문구 표시 폭 경고, 하단 이름과 복귀할 이름 혼동. `d3`에 복원할 원문과 초고 구분. `.local/tin-fir/notes.md` 독립 검토에서 편집 두 칸을 연달아 고치고 조합을 끝내면 35경로 중 21경로에서 입력칸과 미리보기가 달랐다. 두 크기. `di1,di2` 입력 신호 관찰. `d4`부터 임시로 지워진 선택과 이미 확정한 글자를 구분한다.
- `.local/side-alley/play.md`의 비교를 지킨다. A는 `.local/potters-pair/A/out/Main.qml`(c3), B는 `.local/potters-pair/B/out/Main.qml`(c4). `imeA,imeB`에서 원래 합성 입력을 두 안에 다시 실행. 두 크기 각 35경로의 마지막 입력과 미리보기 일치, 송출 전 관객 장은 안마다 610시점 유지. `use0`의 `fern-wheel`·`lichen-nook` 가림 뒤 정정은 BA(둘 다 두 번째), `use1`의 `cafe-spoon`·`shell-seat` 준비 인물 정정과 한 번 취소는 BB. 모두 마감했다. `python3 -B -m research.qt_play compare .local/potters-pair .local/fern-wheel .local/lichen-nook`처럼 기존 기록만 검산한다. 두 번째 과제에서 네 마감 기록 모두 ‘건축사무소’로 오기. `sa1/orig,solo,undo`에서 ‘건축사사무소’인 원문과 대조. 재등장도 일치, 한 글자 부족한 그림은 2,955픽셀 차이.
- [확정과 다음 조합을 한 번에](research/qt-windows.md#한-음절을-넣으면서-다음-글자를-시작할-때). `cpr1,2`의 최소 재현에서 입력칸과 상위 값의 시점 차이, `combo1`에서 두 환경의 클릭과 단축키 확인. `pair5`의 검토 도구 시험이 글자를 보낼 수 있는 칸에서도 실패 안내만 기대한 문제를 수정했다. `pyall8` Python 187개, `qall8` Qt 37개 모두 통과. [지시문 v2.21](App_Design_Workflow.txt)에 직전 안내와 입력 경로 점검 추가.
- 이어서 `.local/side-alley/Main.qml`(c5) 평소 메모와 정정할 때의 나란한 문구를 조합한 예시를 검산한다. `bash research/env.sh qt -m research.qt_stage .local/side-alley/Main.qml .local/side-alley/check-new --actions .local/side-alley/c5.json`으로 두 창을 연다. `.local/linden-press/`는 `c5/Main.qml` 고정본의 연속 조작 점검 중이다. 사라지는 글자와 실제 획, 빠른 전환과 두 크기의 최종 검산은 남았다. 예시와 그 근거를 마친 뒤에 새 후보를 만든다.

- `.local/desk-second/flow.md` 후속 탐색용 `.local/pine-satin`·`.local/canal-chalk` 시제품 모두 완성. `flow.py`와 `flowaudit.py`로 `flow0…2`의 기준 장과 176경로를 확인했다. `fa1, fa2`에 자동 준비안의 사회자 개입 뒤 임의 순번 복귀·다시 실행·끝 글자 선택 후 조합 취소 차이 각 8회. 선택 유지안의 교대 수고와 대조하고 결합한 작동 예시를 별도로 만든다. `.local/turnip-deck/notes.md`의 다국어 입력과 한 줄 표시를 점검한다.

```bash
python3 -B -m unittest tests.test_forum_history tests.test_forum tests.test_qt_revisit
bash research/env.sh qt -m unittest tests.qt_play_test tests.qt_history_test
```

- `.local/{mulberry-facade,oak-strip}/notes.md`의 전시·공연 시리즈와 방송 진행 도구 문서, 도판, 사용자 경험을 교차 확인했다.

## 0012 뒤의 별도 진단

- 0012 공개 코드와 선정 화면 `749fa10` 원격 반영. 원래 판정은 보존한다.
- [접수대](research/qt-windows.md#문구가-같을-때-실행-취소는-누구의-것일까)와 [지시문 v2.18](App_Design_Workflow.txt). `.local/walnut-arc/notes.md`·`evidence/`의 48경로·중간 관찰 없는 32회와 `.local/desk-second/independent1` 재검산 완료. `deskvisual`·`fixture/`에서 새 접수대의 248이 2와 24로 각각 돌아가는 두 창을 확인했다. `f1` 세 시험과 `qfull1` Qt 전체 29개 통과.
- 포럼 사전 진단 `.local/desk-second/`의 `plan.md`·`p0…2` 48회. `hist.md`와 `series.py`로 `h1` 160건씩, `addendum.md`의 32건 추가는 `away.py`와 `mix.py`가 각각 두 작품을 맡는다. `original.py`가 당시 코드다. A1에서 04를 띄운 채 같은 사람으로 돌아오면 다음 순서가 다르고 A2 큰 창 클릭 한 쌍에서는 2×28px 커서가 달랐다. `.local/river-stone/notes.md`의 반례 때문에 기존 녹화는 보존하고 종료 상태·지문·화면 차이 판독과 대기 경로를 보강했다. `t3` 단위 시험 21개 통과.
- [근거 29](research/evidence.md#29-같은-문구와-다른-사람의-편집-기록)와 `.local/{rattan-clip,hazel-mill}/` 대조. `.local/desk-second/h2.md`·`h2/{a1,a2,b1,b2}/runs.jsonl`은 각각 after 01,02와 before 01,02의 256건씩이다. `h2이름audit.jsonl`에서 1,024경로 16,512시점·4,416교체 검산. A1·B1·B2는 직행과 추가 대기에서만 04의 값이 바뀌었다. A2는 관객 장 유지, 한 쌍은 소속 칸 커서 2×28px 차이로 판독 결과 확인 필요 표시. `focus1`에서 별도 128건, `docH` 공개 예시, `hall` Python 전체 187개 통과. 0012 동결본 일치.
- `.local/lintel-view/{plan.md,names.json,invite/}`의 `use0…3` 8명 완료. 같은 이름으로 새로 시작하지 않는다. `blind.py`·`readA.txt`와 `.local/larch-port/notes.md`가 12211221로 일치했다. `answers.json`에서 순서 복구, `check.py` 재생 `replay1` 32회 320시점·96교체 일치. `BBAA` 2회로 모두 나중에 직접 쓴 쪽을 골랐다. `old3`·`oldc3` 기존 방식 검산, `loop3…4` 새 폴더 방식의 전체 통신 점검, `doc3` 두 경로 재생, `pall3` Python 187개·`qall3` Qt 31개 통과. [지시문 v2.19](App_Design_Workflow.txt)에 처음 쓴 안의 사전 예상과 재제시 분리 반영.

## 완료한 0012

- [검토](runs/0012/review.md)는 36명과 별도 구현 검토 2명의 AI 기록을 기준으로 했다. A 후보, B 미사용이다. 11·12·21·22 순서 P BB??, O A?A?, F A?AA, R ?B?B, 별도 D 11과 22 BB. 엇갈린 일곱 칸은 모두 각자 나중에 본 안을 골랐다. [재생 목록](runs/0012/visits.json)의 48경로는 환경마다 359시점과 180교체가 일치했다. 특수 문자 하나만 남겨도 비어 보이는 장을 송출할 수 있어 모두 정정 조건 미충족이다. 그 경우를 빼도 공통 순서 24개 전부에서 미확인의 보완에 따라 반복 여부가 달라졌다.
- [근거 28](research/evidence.md#28-지금-보이는-이름을-고치는-동안)과 제작 전 대조는 `.local/{pebble-screen,lemon-ivy,velvet-kite,rill-corner,roof-bird,sash-pool,tilted-bay}/notes.md` 및 `.local/city-desk/`에 있다. 이 폴더의 `pre0`은 준비까지 전송으로 센 첫 단언 실패, `pre1` 13경로, `pre2` 14경로. 모형 2,071상태 대조. `cast.json`·`maker.template`과 각 `이름.txt`로 배정했다. j·a·o·b는 `jade-balcony`·`alder-dew`·`orchid-slope`·`brass-arbor`다. 각자 `submissions/{first,delivery}/Main.qml`과 `notes.md` 보존. `a1`·`a2`는 첫 구현의 속성 충돌로 로드 실패다. 첫 납품 이후 추가 제작 기회는 없었다.
- [두 창 시험](research/qt-windows.md) `82a1ce0`·`d1199b7`·`07a3149`, [익명 직접 사용](research/qt-play.md) `75fa528`·`846f2dd` 원격 반영. `.local/city-desk/` 안의 `{j,a,o,b}batch`·각 `audit.jsonl`에서 512실행, 4,704시점·776교체·검정 736번을 대조했다. `extraJO`·`extraA`·`extraB` 조합·길이·크기 112경로. `glyphJO`·`glyphA`·`glyphB` 16회 글자 대조. `fast1`·`fast2`·`fastA`·`offsetA`·`fastB`·`offsetB` 624회 연속 입력. `preview12` 두 엔진, `research.cross check`, `archive`, `checkpoint` 두 동결본 확인.
- `.local/porch-{11,22,12,21}`와 `.local/city-desk/`의 `roster.json`·`invite/` 및 `follow.py`의 `repeatO1`·`repeatR1`·`repeatF2`·`repeatR2`·`repeatO3`·`repeatF3`·`repeatR3`·`repeatF4`·`repeatR4`를 보존한다. 22O 한 명은 열기 전에 종료해 같은 자리를 `garnet_reed`가 처음 열었고 21O `apricot_paving`는 기존 선택을 그대로 두고 동일 검토자가 후속 03·04를 이어 썼다. `.local/{rail-veranda,indigo-crossing}/notes.md`에서 독립적으로 지적한 반례를 `blank1`에서 448회 대조했다. 첫 집계는 코드와 지문을 직접 대조해 중단돼 등록된 지문으로 바꿔 다시 검산했다.
- `ledger1`·`reportedDelay0`에 보고서 대기 설정 누락, `ledger2` 전체 선택 검산 성공이다. `visits1` 재생 96회, `docForum1…3` 예시 재현, `pyall12` Python 177개와 `recheckQt` Qt 26개 통과. `research/forum.md`에 시험 경계와 명령을 남겼다.

## 완료한 0011과 두 창 대조

- [조사](research/evidence.md#27-이번에-다-뜬-단과-다음에-잡을-실)와 [재현 경로](research/cuffs.md). [익명 검토](runs/0011/review.md) AI 26명. 실 순서는 후보 1, 손을 바꿔 고칠 때는 후보 2가 상대 양쪽과 비교해 선호가 일치했다. 개별 목적과 종합에서 조건 전체의 반복 우세는 없었다. 공통 순서 24개 확인. `research.archive`, `research.cross check`, `research.checkpoint`, 선택용 페이지와 원본 일치. 재판정하지 않는다.
- `.local/lowland/{cast,places,roster}.json`에 배정·제출·검토 경로, `python3 -B .local/lowland/collect.py confirm`. `played11,22,12,21` 96탭과 `chosenFinal` 16좌표. `checked0…3`과 `summary.py`에서 기존 1,440상태·대표 24장 일치, 도안 768줄, 별도 128경로와 경계 112경로. `cider-lake`·`weft-coral` 구현 검토, `fog-towel` 계측 반례 보완. `firstHold`, `dialogFirst`와 납품본에서 누르던 중 손 바꾸기와 창을 닫고 다시 누르기를 별도 검산했다.
- 비공개 `.local/{yarn-wire,ink-hill,lime-stone,ocher-fan}/notes.md`와 `.local/lowland/{client0.md,plan0.md,preflight.py}`가 제작 전 대조다. 재생 `d2f1356`, 클릭 출처 `2af75df`, 경계 관찰 `401a21a`는 원격 반영했다.
- `unit11` Python 157개 통과, `separate11` 귤등·사전 40개 통과. 웹 전체 `node11` 250/252 통과. Chromium 사전 첫 새로고침 `none`에서 이전 풀이가 나타나 한 건과 상위 시험이 실패했다. `tag11`에서 새 풀이가 저장 직후 확인됐어도 같은 값이 file 첫 조회에서 4/96회 없었고, 다른 탭에 2회 남았다. 가상 오프라인 HTTPS는 0/96회 누락. [기존 현상](research/README.md#파일을-다시-열-때-저장값이-사라질-경우)이며 수업 예시로 다시 열도록 요청된 귤등의 필수 결과와 별개다. 재현 결과를 보존한다.
- [0011 결과](runs/0011/result.md) `a117725` 원격 반영. `.local/stone-fir/notes.md`의 화면·저장·오류 분리 제안을 [첫 재로드 검사](tests/editions.test.mjs)에 적용했다. `storeFinal11`에서 `none` 첫 화면이 옛 풀이였고, 그 뒤 조회도 빈 값이었다. 재시도 없이 실패를 유지했다. 반례 추가 후 웹 전체 `node12` 255개 통과. 첫 실패 원인과 영구 손실 여부는 미확인이다.
- 사전 진단 `a7feceb` 원격 반영. [지시문 v2.15](App_Design_Workflow.txt)와 [선택 시점 검산](research/task-order.md). `.local/orbit-cues/plan.md`의 8명 전부 완료. `PYTHONPATH=. python3 -B .local/orbit-cues/compare.py`에서 과제 뒤 선택 ABAA, 전 선택 BAAA. `python3 -B .local/orbit-cues/verify.py`로 지목 16점과 상태 재생을 대조한다. `strokes2,3`은 제목의 획과 대체문 비교, `strokes1`은 같은 SVG 경로를 다시 써서 10픽셀 차이로 실패한 기록이다. `.local/{willow-task,clover-sill,cobalt-ink,cream-alder}/notes.md`의 반례와 원본 교차 검증. 선택 뒤 과제 화면을 쓰는 도중 끊기면 `research.firstlook resume`으로 미응답 과제만 복구한다. Python 164개 통과. 0011 미변경.
- `6a951fb` 원격 반영. [지시문 v2.16](App_Design_Workflow.txt)에 [취소 전 위치 조회](research/touch.md#취소하기-전에-한-번-읽은-위치)를 반영했다. `.local/stone-heat/notes.md`와 `.local/green-comet/verify.py` 대조. 후자의 엔진별 `1`은 움직일 때 위치, `chromium3`은 높이 차이로 중단했다. `2`와 최종 `4`의 104건씩 결과 일치. WebKit 20/52건은 같은 곳을 두 번 눌러도 8, 나머지와 Chromium 52건은 9→10. `touch4` 20개 통과.
- `6d5545c` 원격 반영. `.local/green-comet/all4.jsonl` 웹 257개 통과. 0011 동결본 일치.
- [지시문 v2.17](App_Design_Workflow.txt)과 [두 창 시험](research/qt-windows.md)을 검산했다. `.local/{sunlit-brook,lichen-hall,cream-inlet,pier-veil}/notes.md`와 `.local/console-lab/`의 `keys2`에서 F8에 Alt가 섞인 현상, `audit1{o,x}`의 Escape 숫자 9와 보조키 해제 순서 차이를 보관했다. `audit2{o,x}` 66건 일치. `pairset3` Qt 시험 10개 통과, `desktop1` Compose·Flutter 별도 창 시험 4개 통과. `stage3-{o,x,no,nx}` 17시점, 매번 두 창의 모든 픽셀 일치. 강제로 두 번 그린 첫 장은 미확인으로 잡고, 별도 창이 잠깐 나타난 경우 중단한다. 한글은 합성 입력이며 물리 키보드·프로젝터·일반 사용자는 확인하지 않았다.

## 여섯 번째 후보 검산

- [캠핑 짐](research/return-taps.md), [밤여백](research/undo.md), [밀빛](research/milbit.md)의 독립 진단과 [공개 근거 26](research/evidence.md#26-남아야-할-신호와-남아서는-안-될-선택)을 대조했다. 시각적 차이와 손짓을 나눠 탐색하고, 작업이 달라지는 순간과 실제 다음 입력을 확인하도록 했다. 취소하고 다시 확인할 때 남는 값, 즉시 반영하는 경우도 분리했다.
- [보이는 창과 입력](research/visible-input.md)의 좌우·투명도·눌림 추가. 기존 0010 지문 확인 후 별도 사본으로 검증했다. 로컬 `.local/sunken-pond/`의 `old`와 `new` 8줄 화면은 엔진별 PNG 지문이 같다. `base1`은 8/14, 새 `test1`은 14/14. `timed`와 `militime`에서 밀빛의 필터 눌림을 확인했다. `--inspect`와 기존 명령 각각 두 엔진 12회씩, 새 표본 72개 일치. 형식 검사와 기존 설명 분류 기록 재검산 완료. 자동 호출, 사람과 실기기 검증은 미확인이다.
- 로컬 `.local/{oak-dial,acorn-morning,owl-mist,harp-river,tansy-silk}/`의 독립 반례·공개 원문·상태 코드·겹친 편집창을 대조했다. 추가 검토에서 손짓과 표현을 따로 비교할 경우, 첫 좌표와 의도한 대상을 분리할 경우를 확인했다. 기존 회차 기록은 보존한다.
- `py6` Python 157개 통과. `suite6` 웹 233/235. [기존 파일 첫 새로고침](research/README.md#파일을-다시-열-때-저장값이-사라질-경우)에서 Chromium이 최초 풀이를 읽었다. `none` 한 건과 부모 시험의 실패다. `split6`에서 사전과 검사 함수를 별도로 실행해 42/42 통과했지만 첫 실패는 유지한다. `fp1`은 행을 감춘 예, `fp2`는 실제 낱말만 감싼 예, `cv1`은 10행 대조다. `4fc3532` [사전의 낱말 검사](research/visible-input.md#칸의-상자와-글자의-모양)를 보정했다.
- `ft1`은 두 엔진 모두 정상인 글 탈락, `ft2…3`은 부분 가림·숨은 자손 대조, `ft4`는 마지막 글자 크기 0을 놓친 실패, `ft5`는 각 엔진의 23조건 보정 통과, `ft6`은 이전 함수에서 누락을 놓치는 두 경우 재현이다. 사전의 `d1-dictionary`·`-keys`·`-save` 재생, `suite7` 웹 237개 통과. 저장 방식과 첫 재로드 검사는 유지했다.

## 재개 후 별도 진단

이전 종료 기록은 `53ade03`이다. 다섯 번째 후보 `91cf041`의 0009와 0010은 모두 `closed / hold`다.

- 재개 시 `app/` 변경 없음. 0010 동결 지문, 0009·0010 공개 기록, Python 시험 150개를 확인했다. [지시문 v2.12](App_Design_Workflow.txt)에 첫 접촉점의 반복과 의도한 다음 입력, 아직 확정하지 않은 원본과 관찰용 수신기 대조를 넣었다.
- `512cc11` [캠핑 앱](examples/overnight/README.md)의 [금요일·일요일 해제](research/return-taps.md) 보정 완료. 엔진마다 재탭 96회 중 일요일 기록까지 빠지는 경우 15→0, 직접 해제·취소 각 32회 성공. [배치](research/cases/pack-places.mjs) 833곳, Chromium 확대 120상태, 웹 시험 185개와 기존 조작 시나리오 통과. 이전 파일의 시간 대조 중 Chromium 첫 저장소 누락은 실패로 남겼다. AI 8명의 16회 판단과 실제 입력을 대조했다. iPhone, 실제 사용자와 VoiceOver는 확인하지 않았다.
- 로컬 `.local/lamplight/`에 `previous.html`(`20e0bd4`), `bounds`·`slip`·`tag2`·`tag6` 비교, `votes1`·`votes6` 예측 재생, `tag7`의 회귀와 `tag15` 최종 사본(`c9609a74`), `pack-a`·`pack-final`, `rapid-a` 중단과 `rapid-b/e` 대조를 보관했다. `geos1`은 글자 확대 실패로 폐기했다. `.local/{cove-tick,sparrow-cairn,fircape-*}/` 독립 검토를 마쳤다.
- `d8bd4ff` [획 직후 첫 탭](research/touch.md#선을-그은-직후-다른-단추를-눌렀을-때) 대조 완료. `.local/whittling/after1.jsonl` 96건, `after2.jsonl` 120건은 단순 그림판이다. Chromium의 V 끝·25px 직후에 첫 탭이 도착해도 클릭은 없었다. 이동 중 기본 동작을 막은 조건에서는 있었다. `sweep1` 24건은 0010 B2 사본에 입력 수신기를 달리한 것이다. WebKit에서 두 환경의 정상 종료 경로는 모두 클릭이 왔다. 실제 기기 손가락 속도나 구현 내부 원인은 미확인이다.
- `18e7e9e` [밤여백](examples/snowcut/README.md)과 [한 번만 메우기](research/undo.md) 완료. 회차 원본은 유지했다. [근거 24](research/evidence.md#24-되돌릴-한-곳과-계속-쓰는-종이)를 포함한다. 같은 모양으로 도달한 과거와 누르는 동안의 판단, 접기 반복과 의도한 빠른 되돌리기를 구별했다. 도구가 사라진 가로 끝 장에는 실제 눈꽃이 찍힌다. 최종 [오프라인 파일](examples/snowcut/index.html)은 `2da47ca1`로 시작하는 SHA-256이다. 두 엔진에서 65장씩, [접기 재생](research/cases/snow-return.mjs) 64건씩 두 버전, [크기 조합](research/cases/snow-layout.mjs) 1,050개와 조작 시험 24개를 대조했다.
- 최종 `.local/whittling/suite14` 웹 211개와 `py14` Python 150개 통과. `suite13` 209/211은 `tests/editions.test.mjs`의 기존 Chromium 첫 재로드 누락 한 건과 상위 실패였다. 별개로 `ink14-chromium`은 32장 중 4장 측정 중단, 176/200. `ink14-whole`(측정 전용 옵션), `ink14-webkit`은 200/200이다. 원래 실패는 유지했다. [재생](research/undo.md#재생)의 마지막 명령은 미확인 항목이 남으면 1로 끝난다.
- 로컬 `.local/lamplight/ready2`, `.local/whittling/`의 `original`·`beam4`·`rest`·`join` 이후 시안과 `join14.html`이 남아 있다. 최초 검토와 사전 약속은 `plan.md`·`roster.json`·`points5.json`, `plan-verse.md`·`verse-keys.json`·`verse-result.json`, `plan-stamp.md`·`seal-keys.json`, `.local/{thimble-*,verse-*,signet-*}`의 AI 16·12·6명 기록이다. 중복하지 않는다. `return2original`과 `return14`, `img14chromium`·`img14webkit`, `places14`가 공개 코드의 재생 결과다. `sntry3`의 낙관은 `wktest`로, `v9-key`의 키보드 취소는 `v10-key`로, `raw11`에서 감지한 1/64px 종이 이동은 `raw12m`으로 보정했다. 초기 누름과 취소, 중간 글자 크기, 색 계측의 실패까지 보관했다.
- 지금은 일상 앱에서 **현재 자리에 더 머물지 판단할 때와 한 건을 옮길 때** 필요한 단서가 달라지는지 검토한다. `.local/{quill-spring,folio-blue,slate-shine,lake-manor,tulip-quartz}/notes.md`의 Pocket Casts·iPhone 위젯·Outlook·VS Code·Clear·Thunderbird를 공개 원문과 코드로 교차 확인했다. `.local/{atlas-spar,spruce-ember,prism-veil,chime-river,bask-moss}/notes.md`의 미적용 사례는 독립 메모다. `.local/range-mica/check.py`의 공통 환경을 칸마다 다르게 가정한 반례와 도움 뒤 개선량의 반례를 재현했다. `e0824b1` [환경별 검산](research/repeat.md#같은-환경에서-얻은-네-작품의-결과)을 [지시문 v2.13](App_Design_Workflow.txt)에 반영했다. 수치로 가능한 51가지 표의 두 환경 조합 2,601건, 기존 두 항목 대조와 Python 시험 157개를 통과했다.
- `.local/{bellglass,linseed-sonata}`에 빵집 밀빛 세 지점의 오전 픽업 안내 시안 두 가지를 독립 위임했고 양쪽 모두 제작과 자체 검증을 마쳤다. 읽기는 지점별 대기 팀 확인, 조작은 지점이 달라도 같은 번호인 주문을 안내한 뒤 나중에 복구하는 일이다. `.local/bakehouse/`에 각각 `bellglass.html`(e2b01f08), `linseed-sonata.html`(be2424dd)을 보관했다. 시안의 실행 교차 검증을 마쳤다. 이 탐색은 새 의뢰의 제작 스킬 비교에 넣지 않는다. 원래 비교 0010과 동결본은 보존한다.
- `a34159b` [밀빛](examples/milbit/README.md)과 [지점 간 비교](research/milbit.md), [근거 25](research/evidence.md#25-다른-곳의-상황을-보고-나중에-한-건을-찾기), [지시문 v2.14](App_Design_Workflow.txt) 검증 완료. 최종 `examples/milbit/index.html`은 `ba3cde2c`로 시작하는 SHA-256이다. 지점·번호와 안내 순서를 구분한다. 입력 시연은 서버·고객 연락·실제 저장이 없다. 사용자 및 실기기 검증은 남아 있다.
- 로컬 `.local/bakehouse/`의 `pilot2`는 2안·6창·2엔진, `hist1`은 먼저 안내한 점포를 판별할 수 없던 14쌍씩이다. `twice1`의 같은 자리 재탭으로 Chromium 9/48회, WebKit 8/48회가 바로 안내 완료됐다. `opposite.html`은 3건씩 취소, `light1`은 24곳씩 질문 유지. `pilot1`은 개행, `q1`은 중복 확인창 검출로 시험을 고쳐 재실행했다. `.local/ume-shell/notes.md`의 독립 검토와 `.local/snowbell-vista/notes.md`의 Mail·미리 알림을 대조했다.
- `plan-sign.md`, `sign-keys.json`, `.local/wafer-*/` AI 8명 모두 지점별 표시 한 줄은 자주 볼 안, 두 줄은 지원 판단용으로 골랐다. `plan-action.md`와 `task.md`에 따라 `light3`, `.local/{frostledger,dawnledger}`와 `.local/fen-*/`에서 순서·이력을 바꾼 검토 완료. `log1.json`·`log2.json`, `fen1` 4명 8경로 70장 지문 일치. 2명이 이미 한 일을 다시 실행했다. 지점별 탭과 전 지점 기록을 함께 둔다. 검토 프로세스는 모두 종료했다.
- `light4…8`은 기록 복귀 위치 비교, `forced6`과 `forced8`은 49px 스크롤 재현, `light9…10`은 코드 정리와 지점 표시 보정. `suite10` 웹 229개 통과(밀빛 시험 18개 포함). `touch10` 엔진별 54건, `layout10` 1,628·1,623곳. `time10` 최초 탭 캡처 요청 시 Chromium 10/12건 눌림 유지. `scenes10chromium`, `scenes11chromium`, `img12default`는 정지 파일의 추가 차이로 중단됐다. 두 번째부터 눌림을 기다렸으나 1~5px 차이가 남았다. `img12whole`과 WebKit `scenes11webkit`은 17쌍 중 안내 순서를 보여 준 4쌍만 다르다. 검사 보류와 재생 조건은 [상세 기록](research/milbit.md)에 있다.

## 다시 시작할 때

1. 담당은 `app/`다. 루트 Bash에서 Git 상태부터 확인한다. 다른 담당자의 변경은 보존한다.

```bash
track=app
git status --short --untracked-files=all -- "$track/"
git diff -- "$track/"
git diff --cached -- "$track/"
git log -5 --oneline -- "$track/"
```

2. 이후 모든 명령은 저장소의 `app/`을 작업 디렉터리로 지정한다. 중복 실행이 없는지 보고 지시문과 현재 기록을 대조한다.

```bash
cat ../AGENTS.md App_Design_Workflow.txt NEXT.md
python3 -B lab.py status
python3 -B -m research.checkpoint --frozen 0012
python3 -B -m research.archive 0011
python3 -B -m research.archive 0010
python3 -B -m research.archive 0009
python3 -B -m unittest discover -s tests
```

기대 결과는 0012 진행 단계와 상단 기록 일치, 여섯 번째 후보·동결본·인수인계 지문 일치, 이전 회차 공개 원본·검토·익명 순서 일치다. 비공개 검토 계획은 이 작업 환경에만 있다. 새 복제본에서는 미검증 표시를 확인한다. [연구 환경](research/README.md)과 [가로 입력 재현](research/android/place.md#다시-확인하기)을 참고한다.

3. **0011은 닫았다.** [네 앱](runs/0011/result.md)과 [검산](research/cuffs.md)을 대조한다. 첫 구현과 제출 사본은 편집하지 않는다. 맨 위의 다음 행동과 실제 파일을 대조하고 미완료된 범위에서 재개한다. 다음 비교도 [제작자 분리와 교차 짝](research/repeat.md)을 따른다.

## 이전 종료 시점의 검증

- `449f09b` [그림책](examples/moonbook/README.md)의 [가로 입력과 편집 복귀](research/android/place.md)까지 `origin/main`에 반영했다. 복귀 뒤 꽃의 위치, 현재 쓰는 줄, 비교 화면의 양쪽 위치와 키보드 초점을 보존한다. 줄바꿈 없는 공백만으로 지난 장을 덮는 경우도 막았다. `.local/nest/old`가 이전 앱, `dusk`가 가상 기기 시안, `shade-c`가 최종 보정 사본이다. 재실행 기준은 공개한 소스와 시험이다.
- 단위 시험 **150개**, Android 통합 시험 **9개** 통과. 후자에 그림책 JUnit **15개**가 포함된다. API 35·Java 17 클래스 20개, DEX 정의 41개, 시험 APK v3 서명 검증. `.local/nest/delivery/`의 `with-res` 164상태, `repeat` 18장, `history` 8장 대조 통과. [예제 명령](examples/moonbook/README.md#android-15-시험용-apk)에 새 출력 경로를 사용한다. 로그·시험 키·APK·검토자 기록은 게시하지 않는다.
- `3f98034` [가로 가상 기기](research/android/guest.md#가로로-시작해-키보드를-올리기). `lakeside`와 `hemlock` 모두 종료했다. 640×360의 이전 APK와 두 칸 시안은 영문 화면 키보드로 `no`를 쓴 뒤 같은 연필 자리를 다시 누르고 `now`까지 마치는 경로와 최대 글꼴을 대조했다. 최종 보정은 Android 15 호스트에서 확인했다. 물리 기기·한국어 소프트 키보드·실제 사람의 사용성·iOS 실행은 확인하지 않았다.
- `e357607` [같은 자리 반복 탭과 실제 버리기](research/android/again.md). `.local/blossom/` 시안, `.local/lace-*/` 8명 16회·46장과 `.local/wisp-*/` 4명 8회·16장 대조. 열기와 버리기가 겹치는 경우가 21개 중 18개에서 0개로 줄었다. 720×1280 `pinepad`·`plumtree`에서 18개 결과를 대조하고 종료했다.
- `64c21c1` [짧은 창](research/android/moon.md), `a515305` [중간 상태에서 출발](research/android/README.md#같은-화면-다른-이전-장면에서-시작하기), `94f241f` [같은 화면과 다른 과거](research/android/return.md) 및 [지시문 v2.10](App_Design_Workflow.txt). `.local/{turnpage,backleaf}/`의 첫 실험은 새 대화의 AI 9명·12명·2명이 확인했다. 한 번 취소와 직전 완성본 복귀가 실제로 달라지도록 두 곳 이상을 고쳤다.

## 이전 종료 당시 독립 검토와 아직 적용하지 않은 조사

- `.local/{ink-robin,hazel-wren}/notes.md`의 반례와 `.local/{lake-willow,flax-tree}/notes.md`의 출처를 가로 입력과 복귀 검증에 사용했다. `.local/maple-corn/notes.md`의 작은 확인창에서 원문을 대조할 때의 비용은 미결이다.
- 독립 조사는 모두 종료했다. 다음 재개 시 `.local/{ember-pear,lapis-route,tide-marks}/notes.md`의 반복 입력·이력, `.local/{cotton-shore,owl-mist}/notes.md`의 그림 사이 이동·문장 강조·Microsoft 연구를 원문과 대조한다. 후자는 위임한 조사 메모이며 총괄의 교차 검증과 제작 스킬 반영은 남았다. 공개 근거와 기존 파일만 있는 환경에서는 위의 재개 지점에서 출발한다.

아래는 각 시점의 실험 이력이다. 당시의 다음 행동보다 맨 위의 최신 상태와 사용자 요청을 우선한다.

## 모바일 창과 버튼의 실제 표시

- `.local/pearl-device/vm1…8` 및 `.local/guest/`의 iris, indigo, quartz, flint는 종료했다. QEMU 10.2.1 KVM에서 BlissOS 20.2 Vanilla Android 17. 재현 도구는 `research/android/guest.py`, `display.py`다. vm8과 iris 360×640의 32장씩에서 16가지 장면별 본문과 하단 요청만 바꾼 표시줄이 같았다. 자체 PNG의 색판 네 칸은 창의 수치와 일치, QMP는 빨강·파랑 반전. 일괄 변환하지 않는다. 독립 판독은 `.local/{hazel-pine,gray-proof}/notes.md`. APK와 호스트 검사 근거는 [재현 문서](research/android/guest.md)에 있다.
- indigo에서 그림책 원본과 `.local/calibrate-one/night-book`의 시스템 버튼 받침을 비교했다. 3버튼 10쌍의 앱 본문, 제스처 읽기·복귀 2쌍의 본문·하단 일치. 명도 차이는 3버튼에서만 바뀌었다. 예제에 적용한 뒤 좁은 편집창과 키보드도 따로 확인했다.
- quartz에서 0009 A1과 B1의 마지막 선택 자리에 눌린 표현이 계속 남았다. flint에서 `research/cases/pressed.py`를 사용해 별도 사본으로 다시 그리자 6경로 해소. 수정 사본만 드래그 직전 눌림 표시도 보였다. `.local/calibrate-one/{presspass,dragpass}.py`에 확인 절차가 있다. [검산](research/android/pressed.md). Android 15 호스트에서는 38쌍 모두 버전 차이 없음. 다시 그리기와 실제 표시를 구분하도록 지시문 v2.9에 반영했다. Python 기본 시험 141개, 통합 시험 4개 통과. 회차 원본과 판정 유지.
- 다음 후보의 독립 반론 `.local/white-sedge/notes.md`, 실제 사람의 반응 `.local/sea-sprig/notes.md`, 제작 과정 `.local/mica-petal/notes.md`. 출처를 대조해 행동을 바꿀 근거만 반영한다.

## 0010 · 접힌 종이에 남은 선

- [결과](runs/0010/result.md)와 [검토](runs/0010/review.md). A가 미사용, B가 후보. 제품 ???? · 기념 ??BB · 첫 오림 BA?B · 손질과 마감 ?B?B. 검토 26명. 실제 사용 16건 모두 3획 7탭, 첫 입력 16개 예상 모두 일치. 공통 우선순위와 미확인 해석 472,392가지에서 두 조건과 유보가 모두 가능했다. 비공개 검토 계획은 동결본에 둔다.
- 검토 전용 자료 `.local/pine-lab/`의 `roles.json`, `roster.json`과 `.local/lamp-round/`에 지시·순서와 근거가 있다. 11·22 다음 12·21을 검토했다. 네 브라우저 호스트 모두 종료. 제작자별 첫 구현과 납품은 `.local/이름/submissions/`, 독립 교차 검산은 `.local/{pale-quartz,silver-mesa}/notes.md`다. 공개 파일만으로 `.local/snow-public-xy7egflr/`에 복사해 익명 페이지와 순서를 복원했다. 비공개 계획은 미검증으로 표시됐다.
- [재생법](research/solstice.md)과 `.local/pine-lab/` 첫 재생, 같은 위치 `repeat-{core,extra}` 두 번째 재생. 주 48개와 추가 132개 브라우저 컨텍스트, 580입력·2,464장씩. `predict*-*`는 예상 입력 15회. `reverse1`과 `back1`에서 역순 16건과 중복·의도 72건을 별도 검산했다. `measured{,-2,-3}.log`에 열두 면 방향과 좌표 투영. 원판 밖 점은 `56242e5`로 추가 대조했다. 경계에서 중단 뒤 WebKit 클릭 누락은 빈 문서까지 재현. 전체 Python 121건 통과.
- 도구와 외부 근거는 [연속 터치](research/touch.md) `4d21874`, [접힌 선](research/folds.md) `787e09c`, [실물과 디지털 오리기](research/evidence.md#21-오리는-동안-보이는-선과-펼쳤을-때-알아보는-손길)·[Cutfold](research/cutfold/README.md) `9618a92`, [직접 조작](research/web-play.md) `5a1359e`, 입력 좌표 `cf3aedd`, 중단 대조 `992831a`다.

## 비교와 별도로 진행한 진단

- Python 110건 통과. 웹 기본 검사 122건 통과 뒤 새 5건을 포함해 다시 확인했을 때 126/127. 기존 사전 합성 대조 `tests/editions.test.mjs:87`의 Chromium 파일 재로드가 이전 풀이를 읽었다. `.local/cut-lab/all-2.log` 원래 실패와 `.local/reed-storage/`에 별도 재현을 보존한다. 추가로 저장을 기대한 원본 조건 256회 중 2회, 계측한 파일 192회 중 4회에서 첫 재로드 시 새 내용이 사라졌다. 영구 삭제 여부는 미확인. 가상 HTTPS 192회는 0건. 숨은 필드와 다른 행의 글자가 겹쳐도 검증기가 통과하는 별도 문제를 재현했다. 0004 양쪽과 사전 예제에서 숨긴 제목이 있는 18개 대조 모두 새 검증기가 거부했다. 사전 관련 46건 통과, `8e8715d` 푸시. `tests/check_editions.mjs` 추가 파일·오프라인 가상 HTTPS 96쌍 중 파일 88회차 첫 재로드 누락, 후속 탭에는 남아 있었다. 전체 웹 검사 `.local/pine-lab/suite1.log` 152/154. 사전 검사 통과, 소리섬 WebKit `tests/soriseom.test.mjs:283` 제목·중앙 가림 한 건으로 상위와 함께 실패. 원검사 순서만 38회 재연 시 같은 실패가 없었으나 별도 조사 `.local/cedar-focus/`에서 키를 놓는 시점과 이후 실제 이동이 달랐다. 확대 및 회전 순서를 바꾸거나 작은 창에 선택 안내를 띄우면 초점과 이름이 계속 가려졌다. `.local/pine-lab/{check_focus,lineup-window}.mjs`, `row-focus.html` 등 임시 사본과 독립 대조 176회 후 [소리섬](research/airtime.md)의 선택과 이동을 고쳤다. `tests/check_lineup.mjs`의 2,100가지 상태에서 각각 3개 시점과 별도 배치 624건 확인. 전체 웹 재실행 `.local/pine-lab/suite2.log` 158/158. `a2ef902` 푸시. 처음 한 건의 정확한 원인은 미확인. 0010은 새로고침 보관 요구가 없다.
- `.local/glass-sample/` 코드로 vm7에서 Android 17 창 PixelCopy와 게스트 자체 캡처를 다시 열어 각 기준색 25픽셀이 모두 일치함을 확인했다. 바깥 QMP PNG·PPM은 적청 반전. vm8의 `tests/fixtures/bars/` 16조합을 두 번 재생(`.local/pearl-device/measure8.py`와 `vm8/meter-{4..35}.png`). 상·하단 밝기 요청·대비 보정 반환은 32/32 일치. 실제 3버튼은 32회 모두 흰색, 배경 녹색값 25·205·244·249. 상단 시계는 지시대로 변함. 여기서만 관찰했다. 공개 SDK와 호스트의 창 접근자 해석 차이를 `--public-api`로 분리했다. 19건 통과, `d50ce33` 푸시. 별도 [가상 기기 실행과 재현](research/android/guest.md)을 참고한다.

## 0009 · 두 번 찍는 밤

- [첫 의뢰 네 작품](runs/0009/result.md) 모두 필수 결과를 충족했다. 360×640·412×892에서 24개 단일 전이, 편집과 인계의 종이 영역 64쌍, 같은 프로세스 재생성과 크기 변경 등 총 496장. [판 분리](research/cases/separations.py)로도 전체 렌더 64장 일치. [한 줄 버튼의 최소 재현](research/android/README.md#눌리는데-글자가-보이지-않는-버튼) `4ccd7a6`, [교차 위치](research/pigments.md) `8bf8dba`. Python 기본 검사 100건 통과.
- [검토 기록](runs/0009/review.md)은 독립 AI 26명. 반대 순서 제품·그림·직접 사용, 구현 별도 검토. 예상 첫 터치 16개 모두 직전 편집 조합, 직접 사용 16번 모두 8탭으로 완료. A가 후보, B가 미사용이다. 첫 판독은 AAAA여도 제품 BBBA, 그림 ??BB, 선택·수정 BB?A, 판 확인·교대 AAA?로 종합 판단이 달라졌다. 채택 보류.
- 제작자와 검토자별 보관 위치는 `.local/pearl-lab/packets.py`, 검토 지시 원문은 `.local/quiet-reading/`이다. 첫 짝 B1→A1, 둘째 A2→B2. `.local/{tile-even,stone-flour}/notes.md`에서 연타 직후의 초기화와 23·24px 경계를 재현했다. [작은 그림과 실제 효과](research/evidence.md#19-작은-그림을-보고-고르는-것과-큰-그림에서-확인하는-것) `a39d9d8`와 함께 후속 과제다.

## 이번 재개에서 완료한 작업

- [캠핑 앱](examples/overnight/README.md) `e983fcc`·`20e0bd4`. 도중에 대상이 바뀐 누름을 거르고 초점과 선택을 구별했다. [그림 위 글자](research/paint.md) 진행 문구 대비 문제 26/112→0/112. 원본과 대안은 `.local/ink6-{before,apart}`, 선택안은 `.local/ink7-final`이다.
- [여울라디오](examples/yeoul/README.md) `e8f47a0`·`06305a7`·`37ec6ca`. [네 번의 독립 대조](research/airtime.md)에서 여백과 글의 효과를 분리했다. 빈칸 터치 오작동 63/72→0/72. 기록이 남지 않을 때 상세에서 재시도한다. 두 엔진 12조건, 252개 화면 크기·배율, Node 102건 통과. `.local/radio-reading/`에 실패와 재현이 있다.
- [반복 검산과 네 작품의 대응](research/repeat.md) `ad32892`·`12044f5`. 두 항목 65,536개 조합, Python 81건 통과. 최초 제출과 최종 전달을 분리한다. 화면과 코드 속 표식, 장면 의미는 직접 확인한다.
- [Android 호스트](research/android/README.md#activity가-가로채는-터치와-화면에서-보이는-범위) 교정. Activity 차단, 창 배경, 그리기 요청, 재생성 시점과 빠른 글 선택을 나누어 14건 통과. 그림책 기존 입력 경로의 110장은 이전 파일과 같고 새 공통 테마와 입력에서도 110개 상태를 따로 확인했다. [익명 PNG 검사](research/repeat.md#android-원본-png) `097037e`, 136장 확인. Python 82건 통과.
- 재개 전 인수인계는 `6578b2c`다. 아래의 과거 계획은 작성 당시 기준이다.

## 두 의뢰를 열기 전의 기록

첫 번째는 스킬을 고정하고 원격에 반영한 뒤 열었다. `.local/pearl-letter/` 의뢰 `e58353168ddcd617d405609b0e7bfac3f247a71803f4cac050ab99a55d9809a7`, 별도 메모 `027c9c8160b93f979ec04046af15d9c1710b078f8ed201773373538a2fb7dc52`를 확인했다.
두 번째 의뢰는 첫 의뢰를 닫은 뒤 `.local/pine-letter/`에서 열었다. 의뢰 `cb5d8acbf60d86a6ee5ad843c9cc3f0d8a429c165e3a86fd6973a28ea99b1a68`, 별도 메모 `75a2887b5368e9e1161bb2ee0e05a16f9ae4bee6651bb94860cff18407949fb5`.

## 지난 실행에서 완료한 세 작업

- [Qt 이름 비교](research/names/README.md) `8327077`. 두 이름 묶음에서 96장과 조작 전후 12장이 독립 재실행과 일치했다. 인화 이름의 가운데 생략과 두 줄이 각각 9/27쌍을 같게 그렸지만 사라진 단서가 달랐다. 폭 320~390을 1px씩 검사했다. 로컬 결과 `.local/move-filenames1/`.
- [인화 봉투](examples/printroom/README.md) `4cf5225`. 두 시안에서 각 5장을 대조했다. 최종 API 35 시험 APK `.local/trials/printroom-final.apk`의 v3 서명과 DEX를 확인했다. 호스트의 선택·교체·확정·재생성 19장을 검증했다. 리소스 적용 두 번의 38개 파일이 일치했다. 최종 결과 `.local/press-final/`.
- [산 너머 한 밤](examples/overnight/README.md) `4dc8d87`. Chromium·WebKit 두 크기 및 오프라인 파일에서 가방별 일괄 취소, 직접 재체크, 일요일 연동과 새로고침을 검사했다. 색 대비 자동 판정이 엔진별 4건 남았다. 로컬 결과 `.local/overnight-final/`.

세 작업은 비교 밖에서 수행했다. 실제 단말, 보조기기 발화와 사람의 선호는 미검증이다. 각 링크에 재실행 명령이 있다. `.local/`의 독립 시안과 로그, 시험 APK는 이 작업 트리에만 남겼다.

재개 시 루트 공통 규칙, [실행 지시문](App_Design_Workflow.txt), 앱 Git 변경, `python3 -B lab.py status`와 최근 회차를 대조한다. 모든 실행은 `app/`에서 한다. 앞 회차의 동결본과 공개한 검토를 변경하지 않는다. 설치와 검증은 [연구 환경](research/README.md)을 따른다.

## 0008까지의 판단

- [첫 후보](runs/0001/result.md)와 [GTK](runs/0002/result.md), [두 번째 후보](runs/0003/result.md)와 [모바일 사전](runs/0004/result.md)에서 각기 선호가 갈렸다. 네 번째 회차 뒤 [순서를 바꾼 독립 검토](research/order.md)를 도입했다. [후보별 변경 이유](research/iterations.md)와 [원문 근거](research/evidence.md)를 이어 쓴다. 실제 사용자의 선호, 스킬 자동 호출, 실기기 반응은 미검증이다.
- [세 번째 후보](runs/0005/frozen/draft/design-app-flows/SKILL.md) `5873ac0` 지문 `f862667f2d32774efcc61d3c6ca8faeb0aae852d9deaf502b48c9098d373445d`. [그림책](runs/0005/result.md) `851cb20`에서 초안 보호와 손·선물의 맞닿음, [산란](runs/0006/result.md)에서 구간 유지와 저장 예고가 갈렸다. 후보를 쓴 안이 두 번 모두 직접 사용에서, 미사용 안이 두 번 모두 정지 검토에서 선택됐다. 같은 모델의 AI 검토다. 미채택 후보를 기준으로 올리지 않는다.
- 0006은 `e4ff67e`로 반영했다. 두 크기에서 각 72개 지점·7개 구간과 저장 목록 21개, 5개 장면의 대응을 검증했다. `python3 -B -m research.archive 0006`과 두 엔진 미리 보기 확인. 포인터 뒤 화살표와 Space, 움직이는 목록, 가운데가 가려진 막대의 별도 검사를 남겼다. 검토자의 원문을 보존했다.
- 비교와 별개로 다듬은 예제는 [겹길](examples/gyeopgil/README.md) `d6cd5b6`, [달꽃 퀼트](examples/dalkkot/README.md) `a0b17d2`, [항구의 모양](examples/harbor/README.md) `473cb75`, [한집 한말](examples/housewords/README.md) `3c4979d`, [달아, 아직 안 자?](examples/moonbook/README.md) `ae3d026`, [산란](examples/scatter/README.md) `19eef1f`. 결과를 별도 승리로 합산하지 않는다.
- 0006을 닫은 뒤 [별도 시험](research/intent.md)에서 새 AI 두 명은 조작 전 여섯 상태의 결과를 모두 맞혔다. 이웃을 본 뒤의 명확함에서는 원래 정지 선호와 달리 독립 선택을 골랐다. 비교의 승패에 포함하지 않는다. 절차 v2.4 `47d0e48`부터 예측이 중요한 경우 결과를 공개하기 전에 관찰을 보관한다.

## 비교 밖에서 확인한 실행 환경

- [Android 15 호스트](research/android/README.md) `e4e1481`에서 범위 밖 선택의 거짓 성공을 고쳤다(`8391908`). 입력란 3개에서 24개 상태와 줄 끝·조합 범위를 시험했다(`2f5c7cc`). [공개 API 검사](research/android/README.md#공개-api와-호스트-전용-참조) `78e0df7`로 5개 앱과 호스트 전용 참조 대조군을 컴파일했다. [APK 생성 및 리소스](research/android/package.md) `7faf1ae`로 테마에 따른 56px 차이를 확인했다. 0005 양쪽 110장과 예제 56장은 같은 조건에서 재실행 시 일치했다.
- [그림책](examples/moonbook/README.md)의 테마를 적용하니 아홉 줄을 다 읽어도 여백 15px 때문에 ‘더 읽기’가 보였다. 마지막 글자가 든 줄의 경계에서 판단하도록 바꿨다. 리소스 유무 두 조건에서 각각 11회 164개 상태를 확인했다(`35df71b`). 실기기 설치·시스템 입력·실제 사용자의 독해는 미확인이다. [산란](examples/scatter/README.md)은 범위와 한 점을 따로 유지하고, 키보드 초점과 저장 행 가림을 추가 시험했다.
- [Compose JVM](research/compose/README.md) `d484018`은 두 JVM 각 13장 일치. [Flutter 위젯](research/flutter/README.md) `7967d43`은 17장과 8장의 두 시나리오를 각 두 셸에서 확인했다. 실기 키보드·OS 전달·실제 터치는 확인하지 않았다.
- [v2.5 순차 검토](research/firstlook.md) `c543aae`는 사전 목표 제공과 첫 관찰 뒤 제공을 새 AI 둘씩으로 시험했다. 알려진 0006에서 이웃을 본 뒤 고른 첫 동작은 한쪽은 구간 선택, 다른 쪽은 저장이었다. 두 차례 재실행해 같은 네 장에서 이를 검산했다. 마우스만 옮겨도 구간의 색이 바뀌었다. 안별 두 장을 쓸 때 `python3 -B -m research.firstlook prepare`의 `--goal`로 두 번째 장의 질문을 분리할 수 있다. Python 기본 37건 통과.
- [일정의 끝과 시작](research/evidence.md#12-시각을-읽을-수-있어도-간격이-다르게-보일-때)을 FullCalendar 6.1.15 두 엔진 36개 장면에서 확인했다(`4bf77a1`). 72개 탭이 정확히 전달돼도 1분 빈틈·맞닿음·겹침의 세 화면이 완전히 같을 수 있었다. [틈](examples/teum/README.md) `7e67fca`에서 시간축과 조작부를 나눴다. 제목 줄바꿈·스크롤에 따른 고정 위치 재탭 실패 9/18을 0/18로 고치고 파일 실행 시 두 엔진에서 각 1,521개 상태를 대조했다. [소리섬](examples/soriseom/README.md) `2856850`의 [구도 대조](research/lineup.md)에서 시간표와 포스터 모두 대상은 맞혔다. 여백과 고리를 어디까지 읽었는지, 목표별 선호는 달랐다. 검토 뒤 추가한 간격·복귀·확대 보정은 당시 4장과 같은지 대조했다. Node 검사 68건 통과.

## [네 번째 후보](runs/0008/frozen/draft/design-app-flows/SKILL.md) 고정 `acaf0e1`

- [근거와 검사](research/iterations.md#네-번째-후보). 함께 볼 대상의 면적과 정렬, 판단이 바뀌는 경계와 같은 위치 재탭을 추가했다. 지문 `7c7d41d72669213dca37920a16c17da9ca4bef3ba4bac52a882a495f7e5c322b`. 설명은 유지했다. 자동 호출은 미검증이다. 두 브라우저에서 중심과 직전 위치의 차이를 재현했다. WebKit 초점 직후에 스크롤이 끝나지 않은 2/96을 확인해 검사 시점을 고쳤다. 스킬 형식 및 Node 70건 통과.
- [그림자극 의뢰](runs/0007/frozen/brief/request.md)와 앞서 보관한 지문을 대조했다. [마우스·터치 구별](research/compose/README.md) `5378c4e`는 6건, 두 JVM 각 31장과 상태 일치. [투영과 가림의 반례](research/shadows.md) `c074726` 9건. [두 문서 지문 확인](research/iterations.md#네-번째-후보) `b6f1107`로 기록 맨 앞의 불필요한 0을 고쳤다. `acaf0e1`과 세 파일 일치. Python 기본 48건 통과.
- [그림자극 0007](runs/0007/result.md) `fcc2989`는 네 검토자 모두 A(후보)를 골랐다. 두 안에서 키보드 88장, 포인터 혼합 32장, 예측한 동작 5장씩을 두 JVM에서 확인했다. [실행](research/cases/rehearsal.py)과 전체 Python 50건, 아카이브와 두 엔진 미리 보기 확인. 스킬 지문을 그대로 유지하고 미사용 기준으로 다음 새 의뢰를 비교한다. 첫 과제만으로 채택하지 않는다.
- [Compose 일반 창과 독립 가상 창](research/compose/README.md#직접-조작하는-linux-창)을 준비했다. 누름 뒤 첫 이동 전 렌더링에 따른 마우스 선택 차이와 터치를 대조했다. 오프스크린 6건(각 37장·두 JVM), 가상 창 검사 2건(각 8장·두 시간 조건) 완료 `ee51ed4`. [0007의 창 재실행](research/shadows.md#두-렌더러의-차이)에서 64장의 조작부가 픽셀까지 일치했다. 장면의 채널 차이는 최대 2였다. 끝이 잘릴 때의 안내와 저장 표식의 위치를 누를 때 차이는 그림자극 후속 예제에서 검증한다. 지난 검토의 목표별 이견은 후속 연구로 진행한다.
- 두 번째 의뢰와 별도 메모를 지문과 대조한 뒤 열었다. [점수판 사용 근거](research/evidence.md#14-점수를-읽는-사람과-마지막-공을-기록하는-사람)와 [공개 구현의 실행](research/ponghub/README.md) `0066d47`을 확인했다. 두 엔진에서 마지막 공의 정정이 터치와 키보드에 따라 달랐다.
- [교대와 취소](research/rally.md)에서 159개 점수쌍, 318경로, 오류 모형 22종을 대조했다. [Flutter의 전환 중 터치](research/flutter/README.md#물체가-움직이는-중에-터치할-때)에서 같은 위치의 16ms 차이로 다른 물체가 입력을 받았다. Python 기본 56건과 Flutter 10건(17·8·63장씩 두 테스트 셸) 통과. 보정은 `bf45e05`에 기록했다.
- [탁구 판정 0008](runs/0008/result.md) `a90eebd`에서 두 정지 검토자는 모두 각자 처음 본 쪽을 골랐다. 사용·구현 검토는 A(미사용)를 선택했다. B에서 5 대 5를 5 대 4로 되돌리면 실제 자리는 맞아도 과거 교대 표시까지 되살아났다. 같은 네 번째 후보가 두 의뢰에서 일관되게 앞서지 못해 채택을 보류한다. [점수판](research/cases/umpire.py) 각 115장·22셸, 다시 컴파일해 각 241개 파일 일치. 독립 첫 행동 세 위치·복귀 비교와 두 브라우저 미리 보기·아카이브 확인. Python 기본 59건, Flutter 추가 3건 통과. 이전 계획과 동결본, 검토 기록은 변경하지 않는다.
- [가상 창 교차 검증](research/shadows.md#두-렌더러의-차이) `752be6c`을 마쳤다. [Flutter Linux 창](research/flutter/desktop.md) `9f5b277`과 Compose의 독립 가상 화면 준비를 공통화했다. `bash research/env.sh python3 -B -m research.flutter.desktop --setup` 뒤 `--exercise`로 새 창 안에서만 마우스와 키를 재생한다. 실제 실행 파일로 8개 화면과 AT-SPI를 확인하고 Compose 두 조건과 0007 두 안 64장을 다시 대조했다. Flutter 15건(창 2건 포함)·Compose 창 2건과 기본 59건 통과. 접근성 좌표 조회가 응답하지 않아 보이는 상태와 좌표 입력을 따로 검증한다.
- [0008 두 원본의 Linux 창 검산](research/rally.md#점수를-복원했을-때-생긴-두-번의-교대-안내) `4f622ab`은 각 18장과 AT-SPI를 독립 2회에 걸쳐 확인했다. 비공개 후속안은 .local/ink-rally와 .local/lime-rally에 있다. 새 정지 검토자 4명의 첫 관찰과 목표별 예측을 기록했다. .local/mark8-ink와 .local/mark8-lime에서 이전 취소와 다음 취소는 구분했으나 다음 취소 뒤 두 사람의 위치가 바뀔 것을 짚은 경우는 없었다. 후속안에서 영향을 함께 예고하고 실제 입력을 대조한다. [풀숲의 토끼](examples/playhouse/README.md)는 직접 표식을 잡을 때만 원래 거리를 복원한다. 44장·두 JVM과 이 중 30장의 일반 창 입력을 대조했다. 확대 시 양끝 글자 간격을 넓히고 무대가 제목의 한 줄에 그려진 것을 고쳤다. 투영 높이 여섯 곳과 0.1cm 간격 1,200개 계산도 검산했다.
- 그림자극 후속 예제는 `c95923b`로 반영했다. [점수판 후속안 비교](research/action-reading.md)에서 AI 10명이 두 명씩 반대 순서로 다섯 번 비교했다. 여덟 검토자의 예측 16개를 상태·좌표 14곳에 다시 보냈다. 점수는 맞혔어도 취소할 때의 위치 반전을 짚지 못하던 문제와, 이미 끝난 교대로 읽힌 지시를 구분했다. 기록과 초안은 `.local/window8-board/`, `.local/ink-rally/`, `.local/lime-rally/`, `.local/copy8-previews/`에 남겼다. 비공개 검토 계획은 게시하지 않는다.
- [금요 탁구](examples/rallyday/README.md)에서 첫 교대와 정정 뒤의 호명, 취소 예고를 분리했다. `bash research/env.sh python3 -B -m unittest tests.rallyday_test -v`로 19개 조건 173개 상태를 두 번씩, Linux 창 18개 상태를 확인했다. 코트를 누른 뒤 손을 떼기 전에 다른 입력이 경기를 바꾸면 처음 누름은 취소한다. 실행 파일 `.local/trials/rallyday/preview`도 전용 창에서 18장 및 기본 크기 2장을 대조했다.
- 금요 탁구와 비교 기록은 `8cdc834`로 반영했다. [Flutter에서 공지 수신 확인](research/flutter/desktop.md#이름이-바뀐-것과-공지가-도착한-것)은 가방 시험 3건과 기존 Flutter 15건·Compose 창 2건을 통과했다. 두 입력 순서의 7장씩에서 픽셀과 접근성 트리가 같아도 자동 갱신과 직접 공지의 수신 여부가 달랐다. `--events`는 새 전용 창에서만 동작한다. 도구는 `d839fb2`로 반영했다.
- [금요 탁구 공지](examples/rallyday/README.md#점수와-서브-공지)는 새 빌드 `.local/trials/rallyday-a11y/preview`를 쓴다. 54쌍의 화면·트리는 같아도 실제로 점수가 바뀐 45번의 공지는 각 0건에서 1건으로 늘었다. 두 번 빌드한 결과에서 장면별 162개 파일이 같았다. 회귀 검사는 173개 상태 두 번·Linux 창 52개 상태를 확인했다. 직접 공지는 Linux 분기에 한정했다. 실제 발화와 모바일은 미확인이다.
- Linux 공지 앱 보완은 `414eca6`으로 반영했다. [현재 상태와 새로 해야 할 일](research/evidence.md#15-지금-읽는-결과와-새로-해야-할-일)을 대조했다. [Tasks.org 15.15 재현](research/checklist/README.md)은 별도 원본을 내려받아 지문 27개를 확인하고 제한된 JVM의 공개 검사 114건과 30가지 초기 목록을 두 순서로 검산했다. 원래 완료 상태와 시각이 즉시 취소는 30개, 직접 해제는 4개에서 같았다. 수정 시각·다시 쓸 목록·저장 전 편집을 구분했다. 실제 Room과 Android 창은 미검증이다.
- 체크리스트 교차 검산은 `ff01f37`로 반영했다. [v2.6의 근거](research/priorities.md)에서 여섯 회차의 같은 관찰을 대조하고, 0006의 첫 상태와 이웃을 본 뒤 저장의 방향이 뒤집히는 반례를 확인했다. [검산기](research/priorities.py)는 1~5개 항목의 1,364가지 근거, 필수조건과 이름 교환 144가지에서 확인했다. 이전 판정은 변경하지 않는다. 주된 일과 근접한 일을 먼저 정하고 직접 사용 선호도 결정을 좌우한다면 반대 순서 두 명으로 확인한다.
- 위 세 작업의 독립 제작·검산 원본은 `.local/pocket-ink/`, `.local/quartz-roll/`, `.local/cotton-names/`에 보존했다.

| 앱 내부 폴더 | request.md SHA-256 | note.md SHA-256 |
|---|---|---|
| `.local/mesa-task/` | `e60cbbb0615f1848aaccb188bfd878d1aa15bf10bce44197d62ca9b38b8a4023` | `d1a8e60aadbb0536d927e579ae41533de16081c465a76d21e68623d4afe4a12c` |
| `.local/flax-materials/` | `4adae7b0123f79d2178dbe04688278dfc308c993211b69bd97765b70fa4ec654` | `230994b55ebeefae48faa3a01c11d689ce2f1d12f61083d076544afaad6f7105` |
