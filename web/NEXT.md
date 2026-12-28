# 웹 디자인 연구 인수인계

2026-12-28 03:36 UTC. **web/ 재개. 0004 closed · keep. 0005 making.** 기존 채택본·배포본 없음. 재개 시 web/ 변경과 스테이징이 없었고 원격과 로컬이 48178cf에서 일치했다. 네 회차 공개 이력이 모두 맞았다.

## 결정과 근거

- [W1](runs/0001/results.md) d691f3c. 새 사이트에서 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀를 진단했다.
- [W2](runs/0002/results.md) c61d25a. 기존 제품의 사용 흐름은 후보가 네 쌍 모두 다수였다. 두 제품의 첫 비교에서 통일성 열세, 첫 웹진 037의 설명과 건물 정보 겹침으로 유지했다. [검사](runs/0002/checks/README.md)에는 조작 120경로와 키보드 288경로, [수리 실험](research/grid-repair.md)이 있다.
- [W3](runs/0003/results.md) 선확정 7fc9b77, 등록 4f649a4, 결과 bb68de2 원격 확인. [그림 판독](research/diagrams/reading.md)과 [라벨](runs/0003/frozen/bench/label-limits.md) 검증 뒤 새 그림자극 기사·편성 도구 각 두 쌍을 제작했다. 시각 검토 16명과 기술 검토 2명의 [기록](runs/0003/review.md)을 공개 전 봉인했다. 두 번째 편성 도구의 명료성은 기준 4표, 시각 완성도는 후보 4표였다. 추가 복귀 경로를 제외해도 유지다.
- [W4](runs/0004/results.md)는 15:12 UTC 종료. 604dd01 원격 포함 확인. 산책 사진 기사 첫 쌍의 명료성, 칼코등이 수업지 둘째 쌍의 시각 완성도에서 기준이 앞섰다. 다른 두 쌍에서 후보가 더 명료했다. U+0085만 쓴 메모의 파일 수신을 제외해도 유지다. 4회차 이력과 원본 서명 일치. 준비본은 work/staging-0004로 옮겼다. 당시 제작과 검토를 모두 마쳤다.

AI 제작과 별도 AI 검토다. [설명문 분류](research/routing/README.md)와 명시적으로 지침을 제공한 결과만 있다. 실제 사람의 선호, 자동 호출, 실기기와 화면 낭독기 발화는 미확인이다. 개인 의견을 저장·전송하지 않는다.

## 구현과 재현

- [갤러리](gallery/index.html) 386af8f 원격 확인. 여덟 과제의 구현을 직접 열 수 있다. 작은 화면에서 목록을 접고 펼칠 수 있다. WebKit에서 빠른 전환 중 방문 기록 한도에 도달해 중복을 줄이고 마지막 선택을 보존했다. 갤러리 조작·복귀 28건 통과.
- [사진 한 칸](research/framing/index.html)과 [확대경](research/framing/detail.html) a8854c6 원격 확인. [위치와 배율](research/framing/detail.md)을 따로 바꿔 볼 수 있다. 사진 영역을 직접 바꾼 뒤 돌아왔을 때의 안내도 함께 보존한다.
- [W4 재현](runs/0004/checks/README.md)에서 28건과 판정·순서 검산 통과. `./with-env python3 -m research.replay 0004`로 별도 폴더에 52장과 익명 페이지 네 개를 다시 만든다. 로컬 work/0004/main/seen-final.log에 실사용 검토 16건의 두 안·두 폭 확인, 694개 화면과 16개 파일 수신 대조가 있다. 원시 로그와 과거 검토 화면은 Git에서 제외했다.
- [글자를 키운 조건의 CSS 대조](runs/0004/repair/README.md) 39b5ffd 원격 확인. 원본을 유지하고 별도 방문에서만 수정했다. 주 실험 144건과 보조 80건을 반복해 측정 파일 147개가 바이트까지 같았다. 로컬 work/0004/type-repair와 work/0004/repair-WfYb2BRM에 두 실행을 보존했다.
- 최종 Node 공통 192건, Python 2건 통과. 로컬 work/0004/main/core4-final.log와 python4-final.log에 있다. 원본 504경로에서 실행 오류 0건, 정상 파일 444개 일치. WebKit 방향키 초점 경고 4건과 별도 공백 메모 입력·붙여넣기 두 집계도 첫 검사와 같았다. [남은 한계](runs/0004/checks/README.md)를 확인한다.
- 재실행 중 종료 코드 143으로 중단된 뒤 WebKit 수업지 72건을 다시 실행했다. 앞선 315건 중 이들과 겹친 3건은 결과가 일치했다. 312건과 72건에 추가 순서 120건을 합산했다. 로컬 work/0004/main/verify-resumed.sh와 work/0004/repeat-RpbywFzs에 보존했다. 새 체크아웃에서는 [공개 명령](runs/0004/checks/README.md)만으로 처음부터 실행할 수 있다.

## 5회차 진행 기록

- 기존 환경에서 Chromium 161.0.8219.4, Firefox 162.0.1, WebKit 27.2의 입력 작동과 4회차의 배정 반례를 재확인했다. work/0005/reasons, process, measure에 독립 조사 세 건을 보존했다. work/0005/main은 총괄의 현행 서비스 대조와 진단 기록이다.
- [조리법 두 곳](research/at-use/field.md)의 첫 시도와 다시 누른 시도, [제품과 제작 과정](research/at-use/practice.md)을 대조했다. `python3 work/0005/main/check-field.py`로 로컬 관찰 세 묶음을 확인했다. 배수 버튼을 눌렀다는 사실과 실제 선택, 지금 읽고 있는 양을 나눠야 한다. 외부 화면 원본과 원시 로그는 로컬에만 있다.
- 관찰 기록 733f980 원격 확인. [한여름 금붕어](research/at-use/beads/index.html) 제작과 검증을 마쳤다. 5회차 판정에는 쓰지 않는다. 도안을 누르거나 줄을 고르고 왕복·왼쪽 고정으로 읽을 수 있다. 독립 검토 네 건은 work/0005/bead-{read,use}-{a,q}/verdict.md, 검토 당시 초기·중간·수정 시안은 work/0005/main/{initial,strand,quiet}에 있다. 선택 상자 좌표 문제는 work/0005/main/native.mjs로 기본 select에서도 재현됐다.
- [반복 조작 대조](research/at-use/README.md) 384경로를 세 번 실행했다. 첫 실행과 나머지에서 도달한 줄은 전부 같았다. 다른 동작을 추가로 확인한 두 번째와 최종본의 세 번째는 기록별 수치도 전부 같았다. 로컬 work/0005/main/steady{1,2,3}.jsonl, beadtest3.log와 focus4.log. 기능 12건, 실제 TXT 36개와 Python 공통 5건을 검증했다.
- work/0005/form, past, judgment의 독립 조사와 [시각 근거](research/at-use/attention.md), work/0005/main/shared-b.log를 바탕으로 다음 지침을 정한다. work/0005/main/dispatch/{entry.txt,requests.json,key.json}에 설명문과 24개 요청을 기록했다. work/0005/route{1,2}/choices.json의 두 독립 분류 모두 일치했다. 별도로 위임한 16건도 정·역순 2회 일치했다. 실제 자동 호출은 미확인이다.
- 7f3567f 원격 확인. work/0005/main/alpha 아래 지침 초안으로 work/0005/{moss,pine}에서 목적만 달리한 책갈피 웹 두 가지를 제작했다. 정식 평가 전 탐색이다. work/0005/readonly에 읽기 전용이라는 말이 붙는 요청을 따로 준비했다. [수령증 검사와 배정](research/at-use/benchmark.md) 18종은 두 폭에서 받은 파일 184개를 대조했다. work/0005/main/m-18.log와 m-18b.log가 일치했다. `python3 research/at-use/order.py`에 검산이 있다. 검사와 워크플로우 c86df48 원격 확인.
- [설명문 2개와 의뢰 64건](research/routing/README.md)을 검토했다. 이전 단계에서 고른 규격을 확인하는 읽기 전용 페이지에서 한 판독자가 제외했다. 그 과정을 명시한 work/0005/main/dispatch/entry2.txt는 두 순서에서 모두 기대와 일치했다. work/0005/route1부터 route12까지 분리된 응답이 있다. 6e954cd 원격 확인.
- [산잠 공방 두 곳](research/at-use/sanjam/README.md)과 [단독 검토 도구](research/first-use.mjs) 제작. work/0005/g1~g8, h1~h8은 독립 판독 16건으로 화면 58장, 답 52개, 파일 8개. work/0005/main/check-san.py로 확인. 첫 화면 1장의 선택선 6픽셀 차이, 자동 스크롤 27px를 대조했다. 원본·변형 검사 8건과 TXT 102개, 검토 도구 8건 통과. 작업대에서 위치와 용도를 따로 드러냈다.
- work/0005/inspect-use의 초기 반례를 반영해 준비 중 경고와 늦은 파일의 노출을 보완했다. main/first-test3.log, san-final.log, redo.log에 검증 기록. 80300fa 원격 확인. lens/note.md, falsify/critique.md에서 결정 전 확인할 단서와 판단 기준의 반례를 검토했다.
- [제작 지침 선확정](research/REGISTRY.md) 0005. `draft/web-craft/SKILL.md` 형식과 서명을 확인했다. 8936cba 원격 확인. 이후 두 편집자가 새 의뢰를 만들었다. 지침의 서명은 같다.
- 02:35 UTC. 독립 검산한 20개 조합과 질문의 답 일치. work/0005/ready, reference-ready, rule-audit의 반례를 검토하고 검산 8+15개와 배정 144건을 점검했다. 동결 전후 서명과 배정표가 일치한다. 이 회차 결과는 결정 뒤 공개한다. 등록 ad5077b 원격 확인.
- 02:36 UTC에 첫 제작쌍을 별도 대화에서 시작했다. [단독 검토 기록](research/first-use.mjs)에 좌표와 이동 조작을 추가했다. [검토 경로 재현](research/verify-visit.mjs)은 첫 시험에서 파일을 누른 사건을 처리하지 못했다. 시도와 실제 도착을 따로 대조하여 보완했다. 혼합 화면 크기와 방문 기록 검사 13개 통과. work/0005/main/prepare-test3.log 참고. 9d94034 원격 확인.
- 첫 쌍은 02:55 UTC 제작 완료, 원본 각 세 파일의 복사 전후 바이트 일치. 0005의 동결 기준과 제작물은 건드리지 않는다. [라디오 초점 검산](research/focus/radio.md)을 별도로 수행해 화살표로 이동한 직후 검토를 지시문에 추가했다. 3개 엔진 × 6가지 구현 × 19단계를 두 번 검사했다.
- work/0005/main/x1-matrix-*.log와 x1b-access-*.log에 첫 쌍 검사 위치가 있다. 모든 조합 144건과 별도 접근 82경로를 구분한다. Chromium 뒤로 가기에서 조작부와 결과가 달라졌다. work/0005/radio-return에서 별도로 재현했다. x1-capture.log는 사전 점검이며 실제 검토용 촬영은 따로 한다. 같은 경로로 다시 잡은 인계 화면 한 장에서 그림 상단 일부 픽셀에 차이가 있었고 선택과 수량이 같았다.
- 5d9d5d5와 e41beac 원격 확인. [뒤로 가기 복원](research/focus/restore/README.md)에서 B 선택이 복귀하면서 요약과 저장은 A에 남는 경우와 모두 A로 돌아오는 경우를 나눴다. 독립 제작과 재검산 각 374회·1,423개 파일. work/0005/main/rest-{1,2,3}.log. 실제 BFCache 복귀 미관찰. 같은 링크를 빠르게 누른 경우는 rapid1.log와 rapid2.log에서 두 구현과 일반 링크가 모두 같은 양상을 보였다.
- 03:10 UTC 두 번째 쌍의 제작을 마치고 x2를 시작했다. y1-matrix-*.log와 y1-access-*.log의 96건과 별도 82경로에서 Chromium 복귀 문제를 확인했다. 치수선 표시 여부를 바꾼 96건은 y1guide-matrix-*.log다. y1-marks.log와 y1guide-marks.log에서 치수선을 켤 때만 어두운 띠의 위치 자동 판독이 크게 빗나갔다. 장애 신호와 제품 결함을 구분한다.
- 별도 실험인 [같은 문서의 선택 복원](research/focus/restore/README.md)에서 선택이 방문 기록을 따라가는지 검산했다. work/0005/same-doc/check.jsonl과 main/same-{1,2}.jsonl이 일치했다. 36경로와 파일 144개씩이다. 워크플로우에 기록된 목표를 따로 확인하는 조건을 추가했다.

- b8fa227 원격 확인. 03:27 UTC x2 보정 단계. runs/0005/checks 아래 단위 검사 Node 10개와 Python 9개 통과. 첫 쌍의 눈 위치와 겹침을 검토하는 첫 모음은 work/0005/main/fish1-sheets.log, 조립 안내창의 대조는 x1-instructions-*.log다. 전체 실행은 네 제작쌍이 끝나면 다시 한다.
- work/0005/obscured에서 독립적으로 불투명한 표식이 이동을 감추는 경우를 확인했다. 제어 그림 960장에 대한 측정표와 표본 PNG 24장은 총괄의 두 번 실행에서도 같았다. 로컬 work/0005/main/obs1.tsv 및 obs2.tsv, work/0005/obscured-tMpmFG 및 obscured-U7MdJY다. work/0005/main/dry-m8i9YI는 **보정 전** 두 화면을 점검한 자료이며 검토에 쓰지 않는다.

- x2는 03:30 UTC 완료, y2의 wren·fern이 그 순서로 제작 시작. 6개 원본 세 파일씩 전부 복사 전후 바이트 일치. work/0005/main/x2-matrix-*.log와 x2-access-*.log, 두 쌍의 x1end-instructions-*.log와 x2-instructions-*.log에 추가 경로 위치가 있다. Chromium 복귀 때 두 사이트 모두 표시와 파일이 달랐다. work/0005/main/x2-rapid{1,2}.log에서 빠른 연속 저장은 일반 링크와 함께 확인했다.
- work/0005/ledger-audit의 독립 검산에서 장면 표식만 맞는 경우와 원표를 잘못 옮긴 경우를 확인했다. 실제 배정 전 각 장면의 선택과 표준 파일을 대조하고, 공개 전 reading.py --brief --compare로 v의 원표도 대조한다. 검사 Python 12개 통과. n의 의뢰별 역할 안에는 순서가 치우쳐 있어 효과를 따로 볼 수 없다.
- [조작 재현](research/verify-visit.mjs)에 파일을 요청하기 직전과 화면을 본 직후의 선택을 구별하는 검산을 추가했다. work/0005/main/reader-replay3.log의 11건과 practice2.log에서 5개 합성 경로를 확인했다. 한 경로에서 여울 파일을 받은 뒤 물수제비를 눌러, 파일만 맞고 답변 때의 선택은 다르게 했다. 실제 판독에 포함하지 않는다.

## 재개 절차

1. 루트에서 `track=web`으로 지정해 AGENTS.md의 세 Git 조회를 실행한다. 이후 명령은 web/에서 실행한다. [실행 지시문](Web_Design_Workflow.txt)과 이 기록을 읽고 `python3 lab.py status` 및 `./with-env python3 -m research.history`를 대조한다. 0005를 중복 실행하지 않는다.
2. [0005 입력 확정](research/REGISTRY.md)의 서명과 runs/0005/frozen을 대조한다. draft, brief, bench는 로컬 준비본이다. 제작부터 검토까지 동결본만 사용한다. 채택본과 seed가 없다.
3. making에서는 동결한 bench/plan.md 순서로 work/0005/의 분리한 환경에서 제작한다. 중복 배정 전에 진행 중 대화와 main/makers.json, 각 build.md 및 원본 유무를 먼저 확인한다. 제작자가 만든 원본 세 파일은 각 조건의 out/에 그대로 둔다.
4. 각 조건에서 동결한 panels.md의 열 장면을 확인한다. 같은 식별값과 실제 표시를 확인한 뒤 pair한다. 이후엔 배정표의 익명 경로만 검토자에게 전달한다. review.md에 판정 입력을 고정하고 reveal한다. 세부 절차는 동결한 계획과 지시문에 있다.

### 남겨 둔 선행 자료

`work/identity/<이름>/findings.md`의 독립 조사 7건은 로컬 참고용이다. 새 체크아웃에서는 아래 공개 원문에서 시작한다. 회차 입력·검토 결과와 구분하며 다음 실험의 판정 조건은 정해지지 않았다.

| 기록 | 다시 확인할 위치 |
| --- | --- |
| users | [Canada.ca의 신뢰 단서](https://design.canada.ca/research-summaries/trust.html)와 [길찾기](https://design.canada.ca/research-summaries/wayfinding-on-canada-ca.html), [공연의 회차와 예매 과정](https://ixd.prattsi.org/wp-content/uploads/2025/12/NYU-Skirball-Usability-Testing-Report-1-1.pdf) |
| implementation | [Wikipedia의 Paris](https://en.wikipedia.org/wiki/Paris#History)와 [Wikivoyage의 Paris](https://en.wikivoyage.org/wiki/Paris#History)의 목차에서 History를 찾는 경로 |
| praise | [생강빵 글의 LeeAnn 댓글](https://sugarspunrun.com/gingerbread/comment-page-11/)과 [쿠키 글의 Nikki·Holly·Alaina 댓글](https://beyondthebutter.com/classic-peanut-butter-blossoms/comment-page-2/)에서 단계에 분량을 반복한 이유 |
| kitchen | [쿠키의 배수·단위 변경](https://beyondthebutter.com/classic-peanut-butter-blossoms/comment-page-2/#wprm-recipe-container-190)과 [버터 레시피](https://www.recipetineats.com/cowboy-butter/#recipe)의 인원 범위. 독립 Chromium 관찰에서 두 폭 모두 슬라이더를 두 칸 올리자 2–3명이 4–3명으로 바뀌었다. 좁은 데스크톱 창에서의 관찰이다 |
| foil | [Squoosh](https://squoosh.app/)의 압축 전후 비교와 [Chronophoto](https://www.chronophoto.app/)의 정답 공개 전후. 정보를 옆에 붙이지 않고도 대조할 수 있는 경우와 먼저 보이면 과제가 성립하지 않는 경우 |
| method | [iPhone 전화의 두 보기](https://support.apple.com/en-us/126076)와 [Apple 검색 시연](https://developer.apple.com/videos/play/wwdc2026/292/?time=348), [Microsoft Teams 회고](https://microsoft.design/articles/designing-the-new-era-of-teams/)와 [메일의 구분선 변경](https://microsoft.design/articles/digital-design-is-never-done-evolving-windows-10-mail-and-calendar/). 문서와 발표에 근거하며 실기기·계정에서 직접 조작하지 않았다 |
| skills | [Impeccable의 신규 작업 절차](https://github.com/pbakaus/impeccable/blob/main/skill/reference/new-work.md)와 [기존 웹 스킬의 검증 절차](https://github.com/zstvns/design-skills/blob/main/skills/web-design/SKILL.md#validate-before-you-ship). 지침을 읽었고 자동 호출과 실제 효과는 검증하지 않았다 |

제품의 실제 조작 결과와 외부 원문의 설명, 사용자가 자발적으로 쓴 의견과 모집 연구는 따로 다룬다. 공개 사이트가 변경될 수 있으므로 채택에 쓸 내용은 다시 확인한다.
