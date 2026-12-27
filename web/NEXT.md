# 웹 디자인 연구 인수인계

2026-12-27 14:46 UTC. **web/ 전담, 0004 reviewing, 기준은 제작 스킬 미사용.** 채택본·seed·배포본 없음. 루트에서 web/만 Git 상태와 두 diff를 확인한 다음, web/에서 `python3 lab.py status`와 `./with-env python3 -m research.history`를 대조한다. 같은 회차를 다시 시작하지 않는다.

## 결정과 근거

- [W1](runs/0001/results.md) d691f3c. 새 사이트에서 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀를 진단했다.
- [W2](runs/0002/results.md) c61d25a. 기존 제품의 사용 흐름은 후보가 네 쌍 모두 다수였다. 두 제품의 첫 비교에서 통일성 열세, 첫 웹진 037의 설명과 건물 정보 겹침으로 유지했다. [검사](runs/0002/checks/README.md)에는 조작 120경로와 키보드 288경로, [수리 실험](research/grid-repair.md)이 있다.
- [W3](runs/0003/results.md) 선확정 7fc9b77, 등록 4f649a4, 결과 bb68de2 원격 확인. [그림 판독](research/diagrams/reading.md)과 [라벨](runs/0003/frozen/bench/label-limits.md) 검증 뒤 새 그림자극 기사·편성 도구 각 두 쌍을 제작했다. 시각 검토 16명과 기술 검토 2명의 [기록](runs/0003/review.md)을 공개 전 봉인했다. 두 번째 편성 도구의 명료성은 기준 4표, 시각 완성도는 후보 4표였다. 추가 복귀 경로를 제외해도 유지다.
- AI 제작과 별도 AI 검토다. [설명문 분류](research/routing/README.md)와 명시적으로 지침을 제공한 결과만 있다. 실제 사람의 선호, 자동 호출, 실기기와 화면 낭독기 발화는 미확인이다. 개인 의견을 저장·전송하지 않는다.

## 재현과 다음 단계

1. [W3 검사](runs/0003/checks/README.md)에서 3엔진 264경로를 두 번 실행해 8개 집계가 일치했다. work/0003/main/에 진단·배정·내부 집계가 있다. [판정 재계산](runs/0003/checks/verdict.mjs)과 세 회차 공개 이력 확인, 새 [익명 비교](research/replay.py) 4개 테스트 통과. `./with-env python3 -m research.replay 0003`으로 다시 렌더링한다. work/staging-0003은 동결 입력과 대조한 과거 준비본이다. 이전 후보를 다음 기준으로 쓰지 않는다.
2. [작업 절차](Web_Design_Workflow.txt)에 복귀·포인터·숨은 설명 진단을 반영했다. 장면 검사 59dfc3a, 픽셀 진단 d92a5ba, 행 대비 8d1d5d4, 검사 개선 d69c5cc 원격 확인. 원본은 유지했다. 뒤로 가기 등 240건에서 현재 선택과 결과가 다른 30건이 사본에서는 0건으로 줄었다. 브라우저의 실제 복원 순서는 별도 확인한다.
3. c26aa90 원격 확인. [갤러리](gallery/index.html)에 W3 두 사례와 각 두 차례의 비교를 추가했다. WebKit이 다른 문서를 보여 주는 문제와 검증 기록 위치를 거쳐 돌아올 때의 선택 초기화를 발견해 고쳤다. 3엔진 4폭 미리보기와 직접 사용, 창 크기·초점·복귀를 검사했다. 전체 실행 중 Firefox에서 미리보기 대기 한 건이 실패했다. 코드 저장과 시간이 겹쳤다. 독립적으로 3엔진 5회씩 다섯 진입을 반복했고, 코드 고정 후 최종 전체 Node 90건과 Python 2건 통과. 진단은 work/0003/main/의 Core3-final.log와 deep-check.txt에 있다.
4. [사진의 역할](research/photo-direction.md) 6dce854, [사진 선택과 가림](research/framing/keys.md) 1c3ccba, [위치 계산](research/framing/cover.js) 00d8c21 원격 확인. 3엔진에서 21조건·4회 전환씩 대조하고, 3,675회 독립 투영과 소수 경계 반례 두 건을 확인했다.

## 사진을 쓰는 새 웹 작업 준비

- [사진 한 칸](research/framing/index.html)을 직접 열 수 있다. 9b5a531 원격 확인. 공개 사진 여섯 장의 [기관 원문과 촬영자](research/framing/photos/CREDITS.md)를 확인했다. work/art/trial 독립 편집 검토, work/art/main에 조작과 오류의 재현 기록이 있다. [검증 방법](research/framing/README.md)에 키보드·복사·터치·창 크기·파일 교체를 남겼다. 여섯 비율과 13개 영역 중 14개는 위치, 21개는 비율을 바꿔야 했다. 키보드로 창을 바꾼 뒤 현재 항목이 보이지 않는 문제가 처음 76/180건, 추가 조건 2/120건에서 수리 후 각 0건이다. 전체 Node 128건, Python 2건 통과와 세 회차 공개 이력 일치를 확인했다.
- [픽셀 측정](research/framing/pixels/README.md)은 work/art/pixel의 독립 실험과 work/framing-pixels의 새 촬영에서 18장의 화면, 312칸 전체 보고서가 같았다. 30,000회 계산과 잘못된 입력도 확인했다. 591f36c 원격 확인.
- 3개 독립 조사와 총괄의 [실운영 사례 대조](research/photo-sequence.md)에서 사진의 순서와 중간 여백 변화, 장소의 분위기, 작은 화면의 잘린 날짜를 확인했다. work/art/main의 facts.log, prose.log, gaps.log는 로컬 진단이다. [설명문 판별](research/routing/photos.json)은 두 AI가 20건씩 기대와 일치했다. 자동 호출은 미확인이다.
- [단일 화면 대조](research/framing/pilot.md)를 afb24eb에서 먼저 공개했다. work/framing-readers/pilot-9Qlt5D와 work/art/main/tickets의 6장을 각각 다른 대화에서 한 번씩 읽은 [결과](research/framing/pilot-results.md)다. 세 단서 중 하나만 잘려도 나방을 고를 수 있었고, 사진이 없어도 글에서 세 답을 알 수 있었다.
- 6ad4d9f 원격 확인. 두 독립 검토의 [축척·해상도·전환 반례](research/framing/counterexamples.md)를 검산하고 지침과 연구 절차를 보완했다. 원문·실행은 work/art/applic와 work/art/main의 draft-v1, density·delay 기록을 참고한다.
- 33cbc7d, [제작 지침 선확정](research/REGISTRY.md) 69735bd 원격 확인. 0004 지침을 선확정한 뒤 work/art/story와 objects의 새 의뢰를 열었다. [기관 사진](runs/0004/frozen/brief/story/assets/CREDITS.md) 5장과 [미술관 자료](runs/0004/frozen/brief/objects/assets/CREDITS.md) 6장의 권리와 원문, 바이트를 대조했다. 미술관 자료는 같은 공식 주소에서 다시 받은 파일 6장을 쓴다. 5장은 부속 정보에 차이가 있으나 세 엔진 18회 대조에서 화면 픽셀은 같았다. 원문은 work/art에, 대조 기록은 work/0004/main에 남았다.
- 새 의뢰의 글에서 알 수 있는 단서와 사진에서 확인할 단서를 구분했다. 원본과 350px 화면을 각기 처음 본 4명의 응답을 비교했다. [평가 계획](runs/0004/frozen/bench/plan.md), [단일 노출](runs/0004/frozen/bench/first.md), [실제 사용](runs/0004/frozen/bench/tasks.md)을 동결했다. 판정·자료와 파일 검사 15단위 통과. 0004는 making이다. work/0004/main/makers.json의 순서로 격리된 8명에게 같은 조건을 준다. e108cfa 원격 등록과 서명을 확인했다. 13:30 UTC에 tide·clay·reed를 각각 독립 배정했다. 제작당 20분이 상한이다. 제작 시작과 완료는 work/0004/main/times.md에 기록한다. 작업 중인 제작자와 같은 폴더에 새 제작을 시작하지 않는다.
- [가림 화면 검사](research/framing/exposures.md)를 추가했다. 작은 사진 배경까지 사라진 WebKit과 큰 음수 좌표의 표기를 개별 재현했다. 3엔진·2배율·6배치, 원본 복귀와 가림·내용 변동 반례를 3회 다시 실행했다. 세 차례 모두 9단위 통과. 구현을 보기 전 검사 구현의 수리다. 관찰 기준은 바꾸지 않았다. work/0004/main/exposure-confirm-*.log에 결과가 있다.
- aa5c963 원격 확인. [실제 다운로드 검사](research/README.md)를 추가했다. 기본값은 수신 차단으로 유지하고 허용한 실험에서만 직접 열기와 HTTP를 대조한다. 3엔진 6경로와 시간차·중복·실패 반례 등 9건 통과. work/0004/main/download-2.log에 결과가 있다.
- 06ec742 원격 확인. [화면 검토 도구](research/review-console.mjs)에 마우스·키보드·파일 수신과 익명 검토 순서를 넣었다. work/0004/console-test의 직접 시험과 tests/review-console.test.mjs에서 다른 너비를 본 다음에도 둘째 사이트가 배정한 너비에서 새로 시작함을 확인했다. 단일 노출 32개와 실사용 16개 배정은 runs/0004/checks/schedule.mjs로 검산한다.
- 13:45 UTC에 tide·clay·reed가 두 차례를 마쳤고 loom·arch·wave를 새로 배정했다. 자리가 비면 차례로 bell·soil을 배정한다. 드래그 직후 누른 전체 보기 탭이 누락된다는 제작자 보고가 있어 검증 시 양쪽에 같은 경로를 적용한다. 제작자 보고는 work/0004/main/notes.md에 있다.
- 공통 검사 Node 149건, Python 2건 통과. 로그는 work/0004/main/core-web.log와 core-python.log다. 이 실행 중 추가한 검토 도구와 다운로드는 따로 8건 통과했고 전체 재실행은 별도로 한다. 끝난 제작물은 work/0004/main/verify.py --collect에 해당 폴더명만 전달해 바이트를 대조하고 복사한다.
- 9822334 원격 확인. 첫 두 기사에서 원고·출처·선택 24경로, 키보드·확대·터치·외부 복귀 48경로 예비 확인. 36번의 복귀 중 선택과 답이 어긋난 경우는 없었다. work/0004/main/eyes.md, story1-*-paths.jsonl, exposures-KaZzeH에 직접 관찰과 대조가 있다. 모의 터치에서 양쪽 모두 빠른 드래그 다음 탭이 빠졌다. [체크박스로 원인 분리](research/framing/gesture.md) 52회씩 2세트와 가림·입력 검사 2건을 확인했다. swipe.jsonl와 gesture-timing.jsonl은 별도 추가 진단이다. 클릭 도착·상태 변화를 구별한다. 실제 휴대전화 결과는 미확인이다.
- d834ddd 원격 확인. 13:58 UTC에 loom 완료, bell 배정. work/0004/main/times.md에서 남은 배정을 확인한다. 첫 편성 도구 두 안을 390에서 직접 사용해 Study부터 시작한 뒤 잘못 고른 Warm-up을 교체하고 내려받은 두 파일에서 번호·문구를 확인했다. 운영자의 관찰은 별도의 표로 세지 않는다.
- 14:00 UTC에 arch 완료. soil까지 여덟 제작자를 모두 배정했다. work/0004/main/times.md로 완료를 확인한다. 먼저 완료한 tide, reed, clay, loom, arch의 원본 사본과 동결 자료를 대조했다. 현재 0004 making이며 중복 배정하지 않는다.
- 14:01 UTC wave 완료, 동일성 확인. 여섯 원본을 수집했다. objects1 화면 예행은 work/0004/exposures-4e8psd. 최초 관찰은 work/0004/main/eyes.md에 추가했다. bell·soil이 각 두 차례를 마치면 동일성 확인 후 수집한다.
- 공통 검사 Node 153건과 Python 2건 통과. work/0004/main/core-next.log와 core-next-python.log다. 그 뒤 추가한 [키보드 경로](research/focus/README.md)는 36조건 3회 일치, 3엔진 회귀 검사 두 차례 통과. Firefox에서 편성 도구 세 안 모두 Tab만 반복하면 메모로 돌아갔다. 스크립트 없는 문서의 단추·입력란·링크로 재현해 순방향이 반복되면 역방향도 시도하도록 절차를 고쳤다. smoke-lesson.jsonl와 smoke-ff-2.jsonl에 수리 전후가 있다. 공통 검사와 원본에 같은 절차를 다시 적용한다. 기술 항목 판정은 미완료다.
- 21ddcba 원격 확인. 14:13 UTC bell 완료, 자료와 사본 대조. soil만 남았다. 첫 쌍들 예행은 work/0004/main/audit-earlier(Chromium 64)와 audit-recheck1(Firefox 64)이다. Firefox 두 도구에서 390과 1440 모두 키보드 경로당 방향 전환이 4번 있었다. order-first에 두 도구 각 30조합의 수업지 일치. work/0004/main/dispatch.py는 lab.py pair 후에만 사용한다.
- 14:14 UTC soil 종료. 8개 구현 완료. 각 첫 화면을 직접 보고 work/0004/main/eyes.md에 관찰 기록. work/0004/main/verify.py --collect tide clay reed loom arch wave bell soil로 원본·동결 입력·이미지를 대조할 수 있다. 아직 making. captures는 예행 후에만 확정한다. 0004 배정을 새로 시작하지 않는다.
- 14:17 UTC. 사전 검사 20건과 52장 26쌍의 장면·치수·식별값·메타데이터 대조 후 lab.py pair를 실행했다. 0004 reviewing. 공개 전 배정이나 state.json 열람 금지. work/0004/main/dispatch.json에 32회 단일 노출과 16명 실사용의 배정이 있다. 가림은 work/0004/exposures-QMgFRC다. 예행 대비 달라진 9장과 확대 장면의 픽셀 차이, 직접 관찰은 work/0004/main/eyes.md에 있다. 단일 노출부터 배정한다. 384경로와 120조합은 matrix-{chromium,firefox,webkit,orders}.jsonl로 별도 검사한다.
- 14:24 UTC. r01~r32 단일 노출을 모두 새 대화에 배정하고 답을 work/0004/main/answers에 수집했다. 같은 질문의 새 응답을 다시 선택하지 않는다. 세 엔진 각각 128개 핵심 경로 실행 완료. WebKit 4개 초점 경고에서 실제로 선택선과 체크를 확인했다. work/0004/main/key2-watch.log와 key2-after-1.png에 추가 관찰이 있다.
- 장면 검사에 기사 7장씩·편성 도구 6장씩 별도로 등록했다. 공통 테스트의 장면 검사 3건과 work/0004/main/approved-views.log의 26쌍 일치. v01~v03 실사용 검토를 배정했다. work/0004/live/vNN/assignment.txt만 새 대화에 주고, 각각 first.md·second.md·verdict.md와 visit-*/events.jsonl로 실제 진행을 확인한다. v04~v16도 순서대로 배정 후 기술 검토를 따로 진행한다.
- 384경로·120조합에서 격리 브라우저가 받은 444개 파일을 해시와 내용으로 재확인. work/0004/main/summary.json은 runs/0004/checks/report.mjs에 matrix-{chromium,firefox,webkit,orders}.jsonl을 넘겨 재생성한다. 기사 복귀 72번 중 선택 유지 30, 초기화 42였다. 수업지 복귀 24번은 모두 빈칸이었다. 실제 판정과 보조 진단은 진행 중이다.
- 4cd1ff2 원격 확인. 14:33 UTC v01~v04 완료, v05~v07 배정. 다음은 v08부터다. work/0004/main/stroke-four.jsonl에서 64경로 중 드래그 직후 20회 클릭 미전달, 재시도 20회 전달. 모의 환경의 진단이다. states-base, states-others, states-large의 세 상태와 보조 확대 조건을 확인 중이다. 글자 경고를 [분리한 실험](research/focus/labels.md)에서 9단추와 이름 없는 단추·숨은 상태·참조·중복 및 초점 5개 검사 통과.
- 2d7f65c 원격 확인. 14:40 UTC v01~v08 완료, v09~v11 진행. 다음은 v12다. work/0004/main/first.json과 answers/vNN.json에 읽은 답을 채점하고 있다. 원래 배정과 검토 원문은 그대로 보존한다. checks/report.test.mjs와 판정표 검산을 포함해 work/0004/main/postchecks.log에서 26건 통과. 원고 순서, 메모·사진 교체, 실제 파일, 키보드와 사진 관계는 독립 기술 검토로도 교차 확인한다. 실사용 v02와 v06에서 언급한 세부 확대가 다섯 구멍을 함께 보여 주는지 별도 재현한다.
- 14:46 UTC v01~v12 완료, v13~v15 검토 중. 다음은 v16이다. work/0004/main/seen.py --partial로 완료한 12명의 두 폭 노출, 파일 받기, 답을 쓰고 다음 안을 연 순서와 사본을 확인했다. 기술 검토 배정문은 work/0004/tech/{story,objects}/assignment.txt에 별도로 준비했다. Node 공통 158, Python 2건 통과. work/0004/main/core-final.log와 core-final-python.log를 참고한다.
- [확대 창 진단](research/framing/detail.md)에 독립 1만 조합과 경계 등 4개 검사 통과. checks/detail-paths.mjs --paired의 3엔진×4폭×4개 도구×2사진에서 96경로 672개 상태를 측정했다. work/0004/main/windows-{chromium,others}.jsonl와 details-vyjzTF에 있다. 390 화면에서 4배는 구멍 하나가 거의 잘렸고 3배는 윤곽이 잘렸다. 직접 눌러 2배에 다섯 구멍을 함께 볼 수 있었다. 기존 기준에 없는 추가 판정은 하지 않는다.
