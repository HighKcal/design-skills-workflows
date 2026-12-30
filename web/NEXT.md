# 웹 디자인 연구 인수인계

2026-12-30 10:24 UTC. **web/ · 0007 reviewing.** 익명 검토 88행과 양방향 결론 고정, 공개 직전.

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

**재개 지점** `./with-env python3 lab.py status`와 `./with-env python3 runs/0007/checks/ledger.py`를 먼저 실행한다. `D=work/seven/packets-ct3Ovc`의 dispatch는 84건 모두 서명됐고 검토표는 `D/observations-checked.tsv`와 같다. 다시 배부·촬영·pair 금지. 0007 reviewing이면 `runs/0007/review.md`와 원표 고정·커밋 후 `./with-env python3 lab.py reveal` 한 번만. 이미 revealed면 기존 검토를 유지하고 판정 단계부터 진행.

## 결정과 근거

- [W1](runs/0001/results.md) d691f3c. 새 사이트에서 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀를 진단했다.
- [W2](runs/0002/results.md) c61d25a. 기존 제품의 사용 흐름은 후보가 네 쌍 모두 다수였다. 두 제품의 첫 비교에서 통일성 열세, 첫 웹진 037의 설명과 건물 정보 겹침으로 유지했다. [검사](runs/0002/checks/README.md)에는 조작 120경로와 키보드 288경로, [수리 실험](research/grid-repair.md)이 있다.
- [W3](runs/0003/results.md) 선확정 7fc9b77, 등록 4f649a4, 결과 bb68de2 원격 확인. [그림 판독](research/diagrams/reading.md)과 [라벨](runs/0003/frozen/bench/label-limits.md) 검증 뒤 새 그림자극 기사·편성 도구 각 두 쌍을 제작했다. 시각 검토 16명과 기술 검토 2명의 [기록](runs/0003/review.md)을 공개 전 봉인했다. 두 번째 편성 도구의 명료성은 기준 4표, 시각 완성도는 후보 4표였다. 추가 복귀 경로를 제외해도 유지다.
- [W4](runs/0004/results.md)는 15:12 UTC 종료. 604dd01 원격 포함 확인. 산책 사진 기사 첫 쌍의 명료성, 칼코등이 수업지 둘째 쌍의 시각 완성도에서 기준이 앞섰다. 다른 두 쌍에서 후보가 더 명료했다. U+0085만 쓴 메모의 파일 수신을 제외해도 유지다. 4회차 이력과 원본 서명 일치. 준비본은 work/staging-0004로 옮겼다. 당시 제작과 검토를 모두 마쳤다.
- [W5](runs/0005/results.md)는 04:51 UTC 종료. f8a68c6 원격 확인. [제작](runs/0005/making.md) 8건, 별개 AI 검토 148건의 [판정 입력](runs/0005/review.md) 152행을 공개 전에 확정했다. 후보 A는 헤엄집의 사용 장면에서 세 칸을 지지받았다. 첫인상 두 칸은 기준 B였다. Chromium에서 복귀 시 후보 세 사이트는 그림이, 한 곳은 TXT도 선택과 달랐다. WebKit 방향키 후 초점이 보이지 않는 경로는 양쪽 네 쌍 모두에서 나왔다. [제작 지침](runs/0005/frozen/draft/web-craft/SKILL.md)은 연구용이다.

AI 제작과 별도 AI 검토다. [설명문 분류](research/routing/README.md)와 명시적으로 지침을 제공한 결과만 있다. 실제 사람의 선호, 자동 호출, 실기기와 화면 낭독기 발화는 미확인이다. 개인 의견을 저장·전송하지 않는다.

## 서점 검증과 이어갈 질문

- [독립 첫 방문](research/identity/visits.md) `2bb530b`, [글자 대비](research/identity/backdrop.md) `9a90c99` 원격 확인. [세 서점](research/identity/shelf/index.html)에서 이름·판본·모임 표시를 고친 뒤 담기 직전 9회에서 모두 상호를 읽었다. 같은 좌표 재생에서 저장 내역 63시점 일치. 대비 보류 314건의 실제 글자 자리에서 최저 6.0119를 관찰했다. 보류는 통과로 세지 않는다.
- [뺀 책과 복원](research/identity/return.md)에서 네 정보가 함께 보인 경로는 이전판 279, 수정판 408, 자동 스크롤 대조 567이었다. 마지막 방식에서 두 번째 클릭이 의도하지 않은 동작을 111번 실행했다. 수정판은 0번, 키보드로 이어간 159경로 모두 복원 전후 대상과 판본이 보였다. 표지·대비·서점·복원 관련 시험 61건 통과. WebKit에서 복원 직후 1px 차이가 일시적으로 관찰됐다.
- 로컬 `work/return-readers/`에서 `site`는 `a96dd15` 사본이다. `main/guest-*.json`, `handoff/{run,sealed-*}.json`은 완료 후 보존한 기록이다. `main/final-{old,bound,blindscroll,tab}-*.log`와 `main/test-bound.log`에 브라우저 실행 결과가 있다. 초기 서점들은 `work/continuity/walk/`에 있다. 실험용 파일은 배포하지 않는다.
- [식별 판독](research/identity/recognition/results.md)은 a35ae9a에서 배정·계획을 먼저 고정했다. 새 대화 32개가 응답했다. 보기에 없는 세 번째 서점은 네 번 중 세 번 구별했다. 공통 본문은 네 번 모두 같은 곳을 골랐다. 원문은 로컬 `work/recognition/main/all.json`에 봉인했다. 같은 곳의 `receipts.json`은 `lineup-hgx7eM` 배포본 대조용이다. `work/recognition/verification/findings.md`는 별도 검산, `work/recognition/source-5DsD64`는 총괄의 재촬영이다. 노출 96곳과 다른 출처 본문 네 곳의 RGB가 맞았다.
- 앞서 [제시 순서를 살핀 결과](research/position/results.md)에서 앞뒤를 바꾸면 답이 달라졌다. [식별 단서와 첫 호감](research/identity/reading.md), [실제 제작자의 선택](research/identity/practice.md), [국내 사례](research/identity/field.md)를 함께 본다. 식별 여부를 미적 선호나 기억의 증거로 쓰지 않는다.
- [연구·검증 안내](research/README.md), [기존 구현 갤러리](gallery/index.html), [비교 전 확정 기록](research/REGISTRY.md)을 먼저 찾는다. W5의 [복귀](runs/0005/repair/return.md)와 [키보드 검증](runs/0005/repair/README.md)은 닫힌 회차 밖의 수리다. [직전 인수인계 전문](https://github.com/HighKcal/design-skills-workflows/blob/b3c9a29d8c6e504030b9b3fb1cb0eec9062c83ea/web/NEXT.md)에 W1–W5 검증·선행 연구와 작업 사본 경로를 보존했다.

## 0006 준비

- [현장](research/continuity/field.md)·[방식](research/continuity/practice.md) 4fd33d3 원격 확인. 로컬 `work/craft6/{public,methods,critical,methodology,adversary,reviewtool}`의 독립 조사와 `main/session-ZLJK0f`의 화면이 있다. 선택의 결과를 읽을 때 무엇이 누구에게 속하는지 별도로 검사한다.
- [인쇄소 검증](research/continuity/weekend.md) 7건 통과. 세 엔진에서 각각 113가지 크기와 아홉 배정, Chromium PDF 아홉 건을 확인했다. 대비 17건은 보류, 선택 후 뒷면 확인에 Shift+Tab 다섯 번이 든다. `./with-env node research/continuity/check.mjs --pdf`에 Poppler가 필요하다. 로컬 `work/craft6/main/visits{1,2,3}.json`은 첫 사용 9건의 완료 원문이다. `main/review-{7PwLSu,OnrXTL}`은 복귀 수정 전후, `main/review-NVNX3r`은 최종 레이아웃과 axe-core 결과다. `work/print-check-c82WEn`에 마지막 PDF가 있다.
- 일요인쇄소 a6963fa 원격 확인. 로컬 `work/impressions-2VNbrf`의 첫 장면 8종과 선택표 8종을 검토했다. `capture.json` SHA-256은 `9b3f69656183634ab879ecbb552badcbd9e23add9aed720ce8d67400c277c83a`다. 같은 첫 장면을 다시 그린 사례는 `work/craft6/main/review-rZFue9`에 있다.
- 질문과 배정 사전 확정 5d99c46. 32건 모두 응답과 대조 완료. 로컬 `work/craft6/main/calibration.json` 원문, 같은 폴더의 `cal-verify.json`은 독립 판독이다. 좁은 폭의 발행은 원본과 변경판 모두 8/8, 넓은 폭은 8/8과 0/8이었다. 글과 그림 불일치 8건과 일치 24건은 두 줄 모두 근거를 확인했다.
- 단독 노출 검산 7c20ccd 원격 확인. 로컬 `work/spread-IBmvBW`와 `work/spread-XDhZdg`의 40개 제시 자료를 확인했다. 후자는 5회차 재현본으로 만든 대조용이다. 두 `ledger.json`의 SHA-256이 `18858e1b8c2bc8e23da2d52f02fa4a9290462788fd0658cd73eb1af86425b215`로 같다. `work/craft6/{compact,letters,travel}`에서 5회차 지침, 활자, 키보드 경로를 별도로 검토했다.
- c2f6066에서 두 안을 보는 조건을 고정했다. `work/craft6/main/spread.json`에 40건을 보존했다. Hushwell 10, 20에서 시각적 인상과 사실 주장을 나눠 확인했다. 키보드 대조는 `work/craft6/travel/findings.md`에 있다. 740×700에서 뒤집은 뒤 이름이 화면 밖에 남는 경로에 주의한다.
- [나란히 보기](research/continuity/pairs/results.md) 146fb8d 원격 확인. 양쪽 제시 방식 모두 사전 기준 미달이다. 다음 검산의 `work/intent-zIGz7V/ledger.json` SHA-256은 `51a64c967466facc8fbb4c7feb605b7a8fb1e0b6f23ece01dc4b8138cf2b7f36`이다. 엽서 질문은 원래 두 화면, 실제 제품 질문은 앞 시험과 다른 제작쌍이다.
- dcc9445에서 확정한 관찰 방식은 동일 4/4건, 대조와 첫 만남, 변경 후 각각 4/4쌍을 확인했다. `work/craft6/main/intent.json`의 완료 응답 56개를 공개표와 대조했다. SHA-256은 `7bf9a796823cc8e8d2d23e45d3bce0482bf0b53879da8777e654e2858ddb42dd`다. 첫 만남과 세부를 살필 때 지지가 바뀌었다. 목적·구성·데이터가 함께 달라졌다.
- 6회차 후보 `work/craft6/edition`에서 SKILL.md와 참조 1개를 작성했다. 새 대화 두 곳에서 조형과 실제 사용에 관해 검토한 뒤 본문과 참조를 각각 30행과 21행으로 정리했다. 새 의뢰용 폴더는 `work/craft6/edit-{x,y}`다.

## 0006 실행

- 제작 지침 선확정 4dd1fca 원격 확인. `work/craft6/{edit-x,edit-y}/cases.json`과 `rebuild/{x,y}.json`의 15개 결과를 대조했다. 관찰 도구 15건·응답 보존 3건·판정 9건 통과. 사용 검토는 AI 대화의 기록이다.
- `runs/0006/frozen`의 원고·기준·스킬을 잠갔다. 로컬 `brief`, `bench`, `draft`는 종료까지 비교 입력이다. 새 체크아웃에서 이 세 폴더가 없다면 각 폴더를 동결본에서 같은 이름으로 복사하고 `state.json`의 서명과 일치하는지 검증한다. 기존 폴더에 덮어쓰지 않는다. Git에는 동결본만 넣는다. 빈 `{before,after}/{out,views}`는 필요하면 만든다.
- x1은 02:11:29·02:11:42 UTC에 시작했다. `work/craft6/fliptest`에서는 기존 인쇄소의 키보드 이동을 사본으로 별도 확인 중이다. 수령 대조에서 다음 조작까지 미뤄 둔 두 표와 다른 단추가 잘못 준 두 표가 같은 기록을 남겼다. 받기 생략 대조를 [사용 기록 확인법](research/README.md)에 추가했다. 다운로드·첫 사용·인수표 테스트 17건 통과.
- 수령 검사 a8bd5f9 원격 확인. [관찰표 검사](runs/0006/checks/ledger.py)의 합성 120행 2건 통과. 화면 검사 3건과 이전 5회차 136쌍 재확인. 첫 구현의 좁은 화면 `work/craft6/main/try-IAlj2Q`에서 실제 TXT 두 장은 맞았다. `try-TRenFm`에서 Chromium 뒤로 가기 직후 선택과 TXT는 20:20 꽃게길, 표시는 19:00 고래길이다. 1440에서 `try-{uNq6hL,r9CB6l,L7Oatu}`는 Chromium만 어긋난 경로다. 비교 원본은 보정하지 않는다.
- 관찰표 b9e8e6d 원격 확인. pine 02:24 완료. x1 두 구현의 기본·추가 검사 `work/0006/matrix-{RW3JNa,R70wKI}` 수령 72·44건, 폭 경고 0. [점검법](runs/0006/checks/README.md)의 테스트 7건 통과. y1은 02:24에 시작해 02:32에 두 제작이 모두 끝났고 원본을 받았다.
- x1 원본과 반복 검사 bb56b80 원격 확인. [복귀·키보드](runs/0006/making.md) 재현, `work/0006/return-Mk2xzN`과 `keys-QbpUIJ`에 총 48회 복귀와 12회 키 수령, 폭 전환 12회가 있다. 테스트 9개 통과. y1 첫 직접 조작 사본은 `work/craft6/main/try-{CPG1b5,zjOnzF}`다.
- 복귀 도구 4cb6c23 원격 확인. y1 9조합 108개, 추가 44개 `work/0006/matrix-{nNBqLN,yrWXlT}`와 `return-2aLpb9` 24경로 검산. y1에서 초점 두 장만 비교하면 빠지는 문제를 [제작 기록](runs/0006/making.md)에 남겼다. x1·y1의 `keys-gYyUi4` 48방문 재검사. 조작 11개, 관찰표 2개, 판정 9개 테스트 통과.
- 첫 실습실 5a5e2ff 원격 확인. x2의 Chromium 탐색 `work/craft6/main/try-{IQ2j6T,S9WB9l}`. `work/0006/matrix-{urTdCD,TN7icM}` 72·44건, `return-39Bo98` 24경로 두 번, `keys-FyY5mh` 24방문, `reflow-XIJ6ai` 36방문. 테스트 13개 통과. `pictures-gq0o9L`의 세 쌍 예행 촬영 24장·TXT 24개가 `pictures-{HaC4ox,4Iv6KH}`와 같았다.
- x2 1c826ae 원격 확인. sage·pearl 02:54·02:57 완료, y2의 세 파일씩 대조한 원본 수령. 제본 네 안 `work/0006/matrix-{c0E9op,OrQsKs}` 216·88개 일치, `keys-gf007J` 24개 키 수령, `return-Fgq9x9` 48경로 중 40 일치. `access-0Fy6On`과 `ink-1Txp3I`는 미결 항목 포함. `revisit.test.mjs`에서 무늬 1px 차이를 관찰해 위치와 범위를 남겼다.
- y2 원본 두 개와 공통 점검을 마쳤다. 정식 촬영 `work/0006/pictures-h2uBBU`와 예행 두 번에서 화면 32장과 파일 32개가 같았다. 장면 검사 16쌍 정상, 직접 대조 완료. 여덟 구현의 [제작 기록](runs/0006/making.md)을 갱신했다.
- a03e4c4 원격 확인, pair 한 번 실행. `packets.py work/0006/pictures-h2uBBU` 실행 완료. 독립 사용자 32명분, 쌍 비교 64장, 파일 판독 16개, 기술 검토 4쌍의 사본 준비. 제시 도구가 원본과 반전·반복한 패널의 해시를 검산했다.
- 실사용 u01~08 완료 통지 뒤 원문과 그림을 `finished.py take`로 봉인했다. u01~06 재현에서 화면별 위치를 기록하고 두 계획의 선택·수령 SHA-256이 각각 맞았다. PNG 바이트 차이가 있어 최초 그림 기준으로 별도 검토한다. 공통 그림·조작 테스트 35개, 배부 2개, 관찰표 2개, 판정 9개 통과.
- u01~12 봉인 재검·독립 재현. 수령 직전 선택과 두 파일 모두 일치. `work/0006/readers-xzxfv1ri/operator.json`에 완료 확인 뒤 봉인한 번호와 재현 폴더를 적는다. 진행 중인 답을 열지 않는다. [배부·봉인](runs/0006/checks/README.md) 테스트 3개 통과.
- 5fd013c 원격 확인. u01~21 봉인·재현, 최초 답과 당시 창을 대조한 판단 초안은 `work/0006/readers-xzxfv1ri/grading.json`. u05 첫 진술의 노란 물결은 원본과 다르고 u12는 청록으로 맞았다. 둘 다 두 번의 일정 선택과 수령은 확인했다. 첫 노출 진술은 진단 항목이다.
- u01~32 전원 완료 후 96답 봉인, 창 재현과 기록 대조, 선택 두 번·수령 64개 일치. TXT를 인용한 64개 문자열이 모두 같은 순서의 TXT에 원문 그대로 있다. 선택 목록이 열려 포인터를 보류한 8건이 있어 조작 수는 사용성 순위로 보지 않는다. 기술 검토 tx1·ty1·tx2를 03:26~03:27에 시작했다.
- u 32건과 n 16건 전체 답을 읽고 초안 기록. [조작표](runs/0006/paths.tsv)의 32경로로 255개 창의 스크롤과 진행, 수령물 64개를 별도로 다시 확인했다. 원래 방문과 첫 재현 간 90장 차이(채널별 최대 7), u03·14에서 정식 촬영과 첫 창 차이는 선택 상자 y=260~261의 21픽셀, 최대 1. 기술 검토 4건과 자동 검사 검토 1건 전원 완료, 원문 봉인. `work/0006/check-review/report.md`의 해산 문장 누락 및 `ty2/report.md`의 고정 링크 폭 전환을 확인한다.
- 재현 도구 fe1b99f 원격 확인. x1 해산 문장만 바꾼 두 대조에서 기존 검사 누락 확인 후 보완. `matrix-{XoiP2a,6FWGVD}` 72·44개, `keys-OMRnsk` 12개, `return-0c6tde` 20/24 두 차례. 같은 선택 재입력 결과 20/24 일치. u의 x1 여덟 경로 재검사와 Node 테스트 18개 통과. v01~16 원답 봉인·초안 기록. `width-xg9xXf`에서 폭 전환 증거 확인 중.
- 기술 검사 1f9745c 원격 확인. v01~32 봉인 뒤 원답·장면 대조, 초안 80행. v22의 일정 영역은 관람 일정 고르기 전체와 선택 버튼만 본 해석이 가능해 재검토한다. 폭 전환 192건 중 30건에서 전환 직전 보이던 대상이 창 밖에 놓였고 24건은 그대로 Enter로 받기가 됐다.
- v33~43 봉인 및 첫 비교와 별개로 근거 대조. `width-xg9xXf`의 네 축제에서 좁아졌을 때, y2의 고정 단추는 넓어졌을 때 Enter 결과를 그림과 대조했다.
- v01~64 모두 완료. 116건 봉인 재검사, u·n·v 240답 확인. 같은 그림 순서로 반복한 32건 모두 첫 선택과 같았다. 역순 쌍을 포함한 16칸 중 5칸은 네 번 모두 오른쪽이었다. y 1440 사용 장면 두 제작 모두 4건씩 오른쪽이어서 사전 규칙의 근거 조건 미달. 같은 그림 반복만으로 재현성을 말할 수 없다.
- 전환 192건 두 번의 경로·위치·표시·TXT 일치. `width-xg9xXf`, `width-sUJdWp`, `jump-Tq9p7O` 확인. 조작 영역 전체 30건·글자 전체 34건이 창 밖으로 밀렸다. 24건은 안 보이는 채로 실수령. y1 모바일 전용 링크 6건은 폭을 넓히면 body로 초점이 갔다. 회차 Node 테스트 20개 통과. 대비 정밀 대조 `ink-xJ6g8x`, 이름 `names-kCJ81V` 검토 중.
- d22c395 원격 확인. `access-NqD1os` 80장면·48회 axe, 앞선 분석과 공통 기록 일치. `names-kCJ81V` y1 두 안 여덟 폭에서 받기 문구와 이름을 대조했다. 원본·사본·복원 13·0·13건 경고, 16건의 단추 그림과 수령물 확인. 글자 검사에 자간 반례를 추가해 `ink-8e6LgN`과 종전 서점에서 재검토 중.
- 이름 7e042ff 원격 확인. 대조·글자·이름 테스트 10개 통과. 자간 반례 세 엔진 모두 558픽셀이 범위 밖에 있었다. [글자별 재검사](research/identity/backdrop.md) 세 서점 `work/continuity/strokes-{x8uXw6,AUM4uS,U6YvFu}` 108장면 중 314개 대상, 126건 수치 일치·188건 보류. 축제 `ink-8e6LgN` 716건 중 단서 26곳의 문구를 다시 검사해 10건에서 별을 뺀 대조와 차이를 확인했다. 글자별 범위와 문구 전체의 차이를 `work/continuity/whole-proof/` 독립 조사에 맡겼다.
- c0d7207 원격 확인. [관찰표](runs/0006/observations.tsv) 120행과 [익명 검토](runs/0006/review.md) 확정 뒤 A 기준, B 후보 공개. 후보 네 안 모두 키 요건 실패, 확인 장면 제본 1440 근거 부족과 사용 우위 미달로 hold. 규칙 9건·기록 검사 2건·회차 Node 20건 통과, 이력 6회 일치. 동결본과 같은 준비 파일 13개만 work/staging-0006으로 옮겼다.
- 44621c4 원격 확인. `work/replays/0006-m1qspvuq`의 새 32장 모두 과거 검토 사진과 바이트 일치. 독립 검산 `work/independent-w6/report.md`와 설계 제안 `work/pair-alternatives/report.md` 도착. 390 방문의 설명 시점과 실제 첫 저장 시점이 10/16 다르며, 등록 장면과 저장 위치도 6/16 다르다. 특히 u18·31에서 하단 받기를 통해 작업대를 보며 받았다. 추가 점검은 공개 후 검토로 분리한다.
- 재현 7개·전체 [갤러리](gallery/index.html?case=festival) 46개 통과. 12개 과제의 이름·이동·원본·크기·직접 조작·돌아오기 확인. 6회차 실측 자료는 `work/craft6/main/{menu-ZuFFwo,reflow-menu-FqPbqw,reflow-menu-CG8UP6,reflow-menu-tWzgSV,reflow-menu-6tixWL}`이다. Firefox에서 End 뒤 Tab으로 돌아왔을 때 잘렸던 2번 이름도 보인다.
- 갤러리 b7be594 원격 확인. [첫 저장 시점](research/continuity/at-save/README.md) 대조. `work/continuity/save-JKcavp`와 `save-QjoiQh`의 64장과 위치·범위·수령 해시 일치, 4개 시험 통과. 작은 제본 실습실에서 A33 전체와 Skylight 배정을 함께 확인할 수 있던 방문은 처음 2/8, 설명할 때 8/8, 실제 받을 때 4/8이다.
- 730cd20 원격 확인. [단독 판독·좌우 비교 설계](research/continuity/placement/plan.md)를 준비했다. `work/continuity/placement-5kFZOM`과 별도 촬영 `placement-oMReQ9`의 그림·질문·목록 113개 파일이 일치한다. `tests/placement.test.mjs`의 합성 대조 4건 통과. 32개 단독과 24개 비교 자료의 11:40 기본 장면 8장을 W6와 대조했다.
- 독립 검산 `work/placement-check/report.md`에서 질문·순서·두 장을 붙인 24개의 각 면과 단독 축소본의 일치를 확인했다. 응답 수집 전 반복·시간대·판정 해석 한계를 [계획](research/continuity/placement/plan.md)에 반영했다.
- 1236723 원격 확인. 독립 대화 56건의 완료 답 112개를 [원문·대조](research/continuity/placement/observations.tsv)에 합쳤다. 56개 로컬 사본 일치, 요약과 그림을 대조하고 최초 집계. 25번 방향어와 31번 열 정렬 의미를 별도로 본다.
- [제본 위치 결과](research/continuity/placement/results.md) 원문 112개 일치, 사전·사후 시험 7개 통과. `work/placement-audit/report.md`의 독립 판정 55/56 일치. 단독 32건의 노출 범위가 맞았다. 첫 제작은 방향을 밝힌 7건 모두 오른쪽이다. 두 번째는 B 8건이나 31번 근거를 달리 읽으면 반복 전제가 깨진다. 평가 절차에 독립 해석을 반영했다.
- ab4087e 원격 확인. 문구를 격리해 측정하는 예비 검사에서 자간 밖 획과 반투명 가림 재현. `work/continuity/phrase-{QMa3BN,DirJ7o,nEyRsh}`의 첫 구현은 기호와 줄바꿈까지 보류했다. 문구별 수정판은 `phrase-{IyGAsP,hQegxW,3R7PTL}`. 가림·대비 시험과 별도 준비한 한 채널 사례를 최종본에서 합쳐 다시 돌린다.
- 서점 문구 재검산. 문구 단위에서 글자별 126건을 포함한 290건에 수치가 나왔고, 나머지 24건은 부모와 자식으로 나눴다. `work/continuity/split-{ejfBzN,ofkhqk,jfPEXM}`에서 겹침·미일치 0건. 흐린 대조 18건 모두 최저 1.64 미만. [재현](research/identity/phrase.md) 21개 통과. 로컬 `work/craft6/main/img-*.png`, `split-45mSnJ`에서 원본과 격리한 모습을 대조했다.
- 8e5fae7 원격 확인. 일요인쇄소 원본의 두 번째 Tab과 작업대의 그림 선택 뒤 한 번을 함께 살리려고 큰 엽서와 도장을 한 동작으로 연결했다. `work/surface/main/look-sYwAJK`의 7개 크기에서는 뒷면 이름이 보였다. `look-kaNuYi`에서 559×390의 그림 변경 후 ‘달’이 위로 사라졌다.
- `work/surface/main`에서 엽서 인쇄소 시안 검증. sweep-x9l4In → UD3FMW, Chromium 1,674창 중 종이·도장·둘째 표를 한꺼번에 담기 어려운 곳 121→0. 실제 키·터치 3엔진 14크기 press-KXg1wN에서 320×320 앞면 위쪽이 사라져 press-AKFut1에서 키 입력에만 위치를 조절했다. stage-PGFu3I의 입력창 Tab 개수 오류를 수정한 stage-WI7Eoa에서 돌아온 사람 이름 잘림을 발견했다. `work/surface/{keys,product,alternative}` 수령. 원본 회차 불변.
- `work/surface/main/trial`은 두 시안의 이름창과 인쇄표를 같은 짧은 창 디자인으로 만든 새 사본. stage-xvgL2S 두 안 각 3×14×19 시점에서 단추·입력 초점 실패 0건(선택표 제목은 별도). turn-NWm4h8에서 두 장 안의 닫기 선이 위로 잘려 여백 수정. `dialogs.mjs`에서 입력 중 앞으로 가기 때 양쪽 세 엔진에서 편집창이 남았다. `trace.mjs`로 닫기 시점과 문서 복원을 나눠 순서를 고쳤다.
- 새 일요인쇄소 [편집대와 두 장 대조](research/continuity/studio.md). 세 안의 25개 시험 통과. `work/print-check-{7AKE64,cCnax9,svZTvo}`의 27건 모두 한 쪽 PDF, 이름·그림·장수·금액 대조. 선택표로 앞으로 가는 순간의 임시 이름과 초점도 검사했다.
- 3c21141 원격 확인. 엽서 [세 안 252경로](research/continuity/turn.md) 표는 `work/postcards-{RkJom9,OaiyFy}`에서 일치했다. 후자는 1,386장 촬영. Firefox·두 장·320×320·키의 첫 대조 창 뒤 문서만 8px 차이. 회전과 수동 스크롤 포함 14개 시험 통과. 원본의 뒷면 글자와 대조 단추·현재 배정 동시 노출 24/84, 새 두 안은 각 84/84. 다시 큰 앞면 전체는 각 34, 84, 54회. 편집과 확인의 출발점을 워크플로에 반영했다.
- b301ec7 원격 확인. [도면과 표, 지도, 팔레트](research/surface/field.md)의 읽던 곳과 바뀐 곳을 실제 조작해 기록했다. Bike Insights의 뒤 두 창에서 쿠키 안내를 먼저 닫고 검산했다. [iPhone 사진, Apple·Microsoft·WordPress의 설계 판단](research/surface/practice.md)을 엽서의 출발점과 확인 후 동작에 연결했다. 웹 직접 조작과 타 매체 정지 화면·발표를 구분했다.
- 3292319 원격 확인. [같은 별명으로 보이는 경우](research/surface/stars.md). `work/stars-ssRMyB`에서 별 기호에 U+FE0F를 붙인 이름과 기본 이름이 선택표 RGB 9/9쌍에서 같았다. 새 두 안의 공통 입력을 수정해 `work/stars-2ElraL`에서 12번 안내, 별·초승달 대조 12번 통과. PDF 여덟 장의 74dpi 그림과 본문 대조. 기존 39건과 별명 13건 통과, `work/surface/main/words-dbn6RM`에서 84개 경고 위치를 확인했다.
- 1bddf36 원격 확인. Firefox 최소 크기별 원판은 `work/lettering-fBrTMk`. `work/surface/type-trial` CSS 사본을 확인해 `work/surface/main/type-a1`에서 375×667 대조 닫기 뒤 같은 좌표에 선택표가 온 것을 재현했다. a2·b1·b2로 스크롤과 줄바꿈을 나눴고 b2에서 320×320 대조 닫기 선의 1px 누락. d1의 36행이 3c21141과 같음. e1은 24px에서 한 장이 사라져 f1에서 이름을 남겼다. 아직 공개 구현에 적용하지 않았다. `sweepType.mjs` 실제 창과 `sweepFast.mjs` 프레임 방식의 20px 2,886건이 `glyphs-{2hDdFV,ff1rLz}`에서 일치.
- 일요인쇄소의 [이름과 영문 교차](research/surface/lettering.md)를 수정했다. `work/lettering-sjP3fC`의 20장, `work/fit-{tTwHTz,cl8Ksc,yqjkCH}`에서 14,430개 크기 측정의 반복과 최상위 창 대조 일치. 경고가 큰 일곱 장은 획 대조로 재확인했다. `work/postcards-gq0mUK/turn.tsv` 252경로 일치, 관련 테스트 57개 통과. 최소 24에서 영문 생략과 짧은 창에서 큰 종이 위쪽 잘림이 남는다. 이전판은 1bddf36.
- 6b44734 원격 확인. [검토 중 재개 절차](research/README.md#검토를-다시-배부하지-않으려면)를 보완했다. 전에는 5fd013c·d22c395 모두 공개 단계가 제작이었다. 로컬 배정은 `.review-local/`에 보존하고 상태 검사 뒤 순서가 빠진 검토 단계와 이 문서를 첫 배부 전에 함께 푸시한다. 임시 회차 7건을 포함한 Python 시험 18개 통과. 이전 6회차 이력 일치.
- 502667c 원격 확인. [우표 점선과 글자, 지워지지 않던 안내](research/surface/lettering.md#겹침을-검사하는-동안-사라진-글자)를 분리했다. `work/surface/main/{edge,pseudo}.mjs`에서 이전판 네 이름의 공통 획과 가상 요소 세 엔진 차이 재현. 독립 재계산 122회 784쌍, `work/lettering-I8AGh1` 197장·수치와 `work/fit-wLrpgf` 자료 전부 6b44734와 동일. `./with-env node --test tests/{layers,lettering,paint,stars,turn,weekend}.test.mjs` 74개 통과.
- a440753 원격 확인. [같은 그림에서 다시 실행하기](research/surface/canvas.md). 독립 조사 `work/surface/works/`의 세 웹 제품 직접 조작과 공개 반응을 재검산했다. 총괄 사본 `work/surface/main/silk-uNQ7iA`에서 축별 가장자리, `silk-undo-Rto3q9`에서 잔상, `silk-undo-uU9qey`에서 안정된 네 장의 동일 RGB와 다음 클릭의 31,477픽셀 차이. `./with-env python3 work/surface/main/undoChecks.py work/surface/main/silk-undo-uU9qey`로 확인한다. 원본 사이트 그림은 로컬에만 있다.
- 9d82adf 원격 확인. [공개 스킬과 웹 디자인 절차](research/surface/choices.md)에서 Impeccable·OpenAI·Anthropic의 원문과 그림 아홉 장, GOV.UK 사용자 연구, Design Creativity Bench 표 2·3의 비교 대상을 대조했다. 사이트에서 실제로 사용한 근거와 정지 화면을 구분한다.
- d8a2389 원격 확인. `work/surface/main/afterglow`에 아치 도안 12조각과 세 질감, `preview-8jNVX6/window.png`에 사슬 각도와 반사광을 조정한 그림. `leaving-focus` 독립 조사 도착, room-sort·glass-material 진행.
- `work/surface/main/afterglow/` 창가·작업대·PNG 첫 시연. `preview-{ZI4gBj,PSlKNi,x1s7uD}`는 수정 전. `preview-{ClDEQq,hhsulF,4DVwOA}`는 모바일 취소 위치와 유리 선, 확대 배경과 저장표 크기를 수정한 뒤. 독립 사본 afterglow-moves, editorial-entry와 glass-material 작업 중. room-sort 도착.
- `work/surface/main/{shape1,cast2}` 고정. 첫 견본에서 여섯 칸 이동해 같은 색으로 맞춘 `glassKeys-{0MrVac,GLvP5X,988QX8}` 900장면 각각 이름·선 잘림 75→14→0건. `glassFree-mIimPN` 키보드 뒤 직접 이동. `reentry-Am8rdm` 새 문서 36회 돌아왔고 색 유지. `glassInk-GwNJjK` PNG 24개 일치, 단순 색 거리 288중 36칸 오인. `glassChart-wyZPkA` 재검산 중.
- [볕그림](research/surface/afterglow.md)의 게시 대상 코드는 `research/surface/afterglow/`다. `work/surface/afterglow-moves` 사본의 두 햇살 문제를 창가에서 `preview-{M88FV3,ZCA8I7}`로 재현했다. `roomFit-{8VQpmC,0AmKvF,CnoT92,02YHlO,6hkBXL,LsIbum}`에서 초기 확대·가림 경고 126/612, 조건을 추가한 현재 소스의 창·조합표 검사 경고 0/666. `./with-env node --test tests/afterglow.test.mjs` 13개 통과, 수신 PNG 30개. glass-material과 afterglow-moves 완료. editorial-entry와 key-probe 진행.
- d5fba03 원격 반영. `research/surface/tints.mjs`는 받은 PNG에서 두 기준과 견본 12색, 표 글자 획을 따로 대조한다. 초기 원배정의 오류 주입 다섯 가지는 `work/surface/main/crossInk-Yjc2Oq`. `./with-env node --test tests/tints.test.mjs tests/afterglow.test.mjs` 18개 통과. 폭·프로토콜 두 쌍의 전체 배정은 `work/tints-yaKv2G` 생성 중. `work/surface/glass-material/sample` 독립 금붕어 도안의 다른 광학에도 같은 기준을 시험한다.
- `work/tints-{yaKv2G,DHFs0V}` 두 번 각 120장. 검사 2,592행 중 오류를 파일 열에만 넣도록 고친 표시 60개 외 동일. [측정과 한계](research/surface/tints.md) 및 웹 절차에 반영. 회귀 18개 재통과. `work/surface/main/scaleFish-zLqXBP`에서 다른 유리의 10색 중 상당수를 판단할 수 없었다. 처음 단색 대조에서 280px만 축소 단계가 달라 재시험할 것. editorial-entry 독립 보고서 도착.
- 65e91ad 원격 확인. [금빛 소매](research/surface/refraction.md) 원판을 독립 시안에서 옮겨 `./with-env node research/surface/refraction.mjs` 재실행. `work/fins-{rx36uk,AFyeTv}`에서 측정값 일치. 기존 두 색으로 미판정 983/1680, 전체 견본에서 한 채널을 1씩 바꿨을 때 반올림값 충돌 347/2016, 합계 일치 0. 회귀 8개 통과. `work/surface/main/fishLook-lx5nLS`에서 단색, 네 곳, 투영과 배색 검토. reading-plates와 material-critique 별도 진행 중.
- 6bf6e98 원격 확인. [주석의 대상](research/surface/margins.md) 작성 중. `work/surface/editorial-entry`의 Chromium·WebKit 판독과 원문을 대조했다. `work/surface/main/notes-firefox-SM28kw` 문단 55 폭 변경 직후 인용 15,241px 아래, Tab 뒤 222px. `below-eqn7DI` 사진 위치만 바꿔 위첨자에 접근한 12번에서 세 엔진 모두 가운데 컴퓨터와 겹쳤다. `work/surface/key-probe` 도착.
- `work/surface/main/fins-plan` 두 편집안과 `brightbook` 통합 시연. `front1-WFaNQr`, `front2map-rpj66U`, `front4-Gi4xmt`, `lens{1-7rBiMf,2-1cCWcd,3-aNYhOX}`. `leaf-{Gj6OmR,qWd2Df}` 가로 세모 제목 이탈 9→0/198. `turn-{ilgAkg,0N5bZ9,PqjoFG}` 브라우저 뒤로 간 뒤 키 실패 6→0/6, 이어 높이를 줄여 초점선 확인. `letters-{KdcKgV,wFvfW4}` 글자 200% 수리. `work/surface/fins-reading/site`는 키 복귀 수리 이전의 독립 검토 사본. reading-plates·material-critique·key-probe 도착. finder-practice 진행 중.
- 초기 `work/surface/fins-reading/report.md`의 표지·본문 연결, 세모와 중복 강조 지적을 확인했다. `main/pool-jTuDYg` 28조각을 한 장씩 검게 둔 뒤 벽의 빛을 살폈다. `main/end2-H3r68Q`와 `work/surface/fins-walk/site`에서 새 4번은 꼬리와 물결 중 하나를 골라 파랗게 바꾼다. `main/findGold.mjs` 세 엔진의 고리 아래 표본이 물결에서만 바뀐다. `main/audit-VvG6SX` 18조건 axe 위반 0, 15조건의 번호 대비는 미판정. finder-practice와 composition-methods 조사 중.
- `work/surface/main/letters-lpg5Jx` 36크기 × 3글자율 × 6경로 × 3엔진에서 1,944회. 가로 넘침·확인한 글자 줄바꿈·화면 안쪽 중심점 가림 0. `recode-ZJZhBB`, `spin-2f3Guv`에서 마지막 라디오의 오른쪽 키가 WebKit에서 순환하지 않는 것은 기본 입력과 같았다. `firstTestFin5.mjs` 15개 통과. `work/projection-eyXTy8` 세 엔진에서 고리 아래 물결 면적 24,802~24,803, 아래꼬리 0. `work/surface/fins-walk/report.md` 첫 독해 완료.
- `work/surface/main/finish-{Cce5DC,RIAVZh}` 세 가지 복귀 링크, `coverkey-fFN0XF` 여섯 크기 × 세 엔진의 표지 왕복 확인. `letters-D66U02` 1,944회, `audit-3XqCKN` 60개 대비 미판정. `fink-vAm4sM`, `paintmark-0XGhD0`, `mink-{IjBRA6,oB1pJg,65eRLI}`에서 두 차례 글자색 교체로 바탕 확인. `cadence-aVOChP`에서 그리기 호출 24→12, 수정 뒤 [금빛 소매](research/surface/fins.md)·원판 26개 검사 통과. `work/surface/{finder-practice,composition-methods}` 두 보고서 도착. `work/surface/{keepvisible,read-one-print,read-one-dusk}` 별도 검증 진행.
- 32bdd9b 원격 확인. `work/surface/reading-plates` 두 산문 시안의 인쇄판 3개를 `main/replayKettle.mjs`로 다시 그리자 모두 원본 WebP와 바이트가 같았다. `work/surface/read-one-{print,dusk}/report.md`의 관찰을 대조했다. `work/surface/main/kettle/test-BToIN2`에서 원본 2편 × 5크기 × 3엔진, 해를 눌러도 30번 전부 주전자 오른쪽이 열렸다. 본문의 흰 틈과 그림에서 흰 틈을 누른 60번은 맞았다.

## 12월 29일 중단 당시 로컬 사본과 미확인 항목

```bash
./with-env node work/surface/main/gridPrint.mjs work/surface/main/kettle/site chromium
./with-env node work/surface/main/oldPrint.mjs work/surface/main/kettle/site
```

- ‘한 판만 더’ 수정 시안은 `work/surface/main/kettle/test-GIcSFQ/`에서 해 30건, 그림과 본문의 흰 틈 60건, 초점 복귀 90건을 확인했다. 세 엔진 글자 크기 검사 810건은 실행만 끝났다. 판 교체·회전 시 확대 위치 유지와 닫은 뒤 읽던 줄 복귀는 미검증이다. 판화 소스와 출력은 같은 상위 폴더의 `settled.js`, `ink-PTkENY/`에 있다.
- `work/surface/keepvisible/` 담당을 중단했다. 담당 보고상 초점 가림은 원본 88/534건, CSS와 JS를 함께 바꾼 사본 0/534건이다. 총괄은 `focus.mjs`, `reading.mjs` 등의 결과를 독립 검증하지 않았다. 0006 원본과 판정은 유지한다.

## 판화와 조작 위치 연구 재개

- 12월 30일 재개. 중단 직전 판화의 `fit-U8eANe/records.json` 810건 중 289건에 경고. 문서 가로 넘침 69건(확대창을 열고 같은 배경을 센 58건 별도), 확대창 제목과 위치 단추의 영역 교차 22건, 세로로 벗어난 조작부 또는 제목 25건이다. 세로쓰기 제목 너비 경고는 화면 확인이 필요하다. `work/surface/{down-release,tint-return,change-booking}` 독립 검증·조사 진행.
- 판화 `work/surface/main/kettle/fit-lHJRpt/`에서 가로 넘침·제목과 조작부 교차·확대창 이탈 경고 0/810. 세로쓰기 내부 경고 40건은 `glyph-ZA8DGe/`에서 대조했다. 짧은 창에서는 해 모양이 남도록 크기를 조절했다. `turn-UWL8kH`에서 읽던 줄 이탈 32/144, `turn-baJrfg`에서 0/144. `work/press-ssLUeB`의 판화 4개 동일. `work/surface/{down-release,change-booking}` 독립 보고서 수령. 0006 보류.
- `work/surface/main/kettle/keys-{PQMGYm,zrYR0L,4RBUaW,3REeKj}` 756시점의 조작 경고는 51→6→0→0. 그림이 창보다 큰 12시점은 중심만 확인한다. `work/surface/dusk-visit/report.md` 수정본 첫 읽기 뒤 내어쓰기 수정, `lines-5soL11`에서 두 줄 설명 9개 정렬. `swatch-afo4KL`의 네 지점으로 색판을 구분. 판화·금빛 소매·원판 47건 통과.
- `work/surface/keepvisible/results`의 4종 × 3엔진 × 178개 위치를 독립 계산해 88·71·0·0건 확인. `down-release`의 방향키 경합, `tint-return`의 WebKit 연속 편집 손실, `change-booking`, `public-compare`, `comparison-practice` 새 보고서 수령.
- [한 판만 더](research/surface/dusk.md) 최종 시안 `work/dusk-BIlifh`에서 크기 810건, 판 전환·줄 복귀 144건, 키 756시점 확인. 세로쓰기 제목 내부 경고 40건 기록. `work/dusk-titles-qRgQPU`는 제목 주변까지 남긴 24장, 레이아웃 810건 대조 일치. `work/surface/main/fen/trace-dxuJF8`에서 제본 실습실 원안과 사본 독립 재현 중.
- bcb6071 원격 확인. `work/surface/main/fen/trace-dxuJF8`에서 제본 y2와 첫 사본 1,068건의 대상·창·판정이 선행 관찰과 행별로 일치했다. 초점 가림은 88/534에서 0으로 줄었으나 `hands-Ue9n0U`에서 첫 사본의 클릭 20건이 빠졌다. `fen1`에서 이전 보정 취소와 배치 전환 지연을 적용한 뒤 `hands-SpFDXl` 99건과 `trace-vwoEDc` 534건, 마지막 품목 기준 `trace-m4YzZT` 18건을 확인했다. 창 크기에 따른 미세 이동과 누른 대상 소실을 분리한다.
- [제본표 수리](research/continuity/press/README.md) 최종 사본 둘 각각 초점 534건, 읽기 18건, 누르기 99건과 실제 TXT 36건 통과. Chromium·Firefox·WebKit 자료는 `work/press-n3J4fo`, `work/press-dJYPTv`, `work/press-lJRjrq`. `tests/press.test.mjs` 외 2파일의 13건도 통과했다. 초기 배치와 독립 첫 사용은 `work/surface/{inline-read,paper-reader,atlas-observer}`에 있다. 조건을 고른 직후와 마지막 배정까지 읽은 뒤 받기를 구분한다.
- 6a1639a 원격 확인. 볕그림의 초기 거부 시나리오 중 WebKit HTTP·파일 모두 방향키 107입력 중 100기록, 7회 실제 거부. 단순 지연은 Firefox 파일에서 즉시 빈 페이지로 나가면 색을 잃었다. `work/surface/main/tint/{blank-xfzOpa,blank-sYDBOX}`의 수정 사본은 12경로를 복구했다. `work/surface/visit-adversary`에서 지적한 같은 문서 복귀도 수정 전후 `hash-wFrW1s`로 재현. 경고 위치 `notice-sr8440` 162건 확인.
- [볕그림 복귀](research/surface/visit-colors.md) 60건의 화면·목록·실제 PNG 일치. 대조 WebKit의 양쪽 연속 조작 4건은 이전 편집으로 복귀, 수정판은 세 엔진 두 경로씩 HTTP·파일 12건 모두 마지막 조합 유지. 두 저장을 막은 6건과 WebKit 파일의 한도 선사용·거부 4건은 마지막 색 복구 불가. `work/colors-1xOhMs` WebKit 24건의 복귀 판정 재확인. `work/surface/main/recall`에서 메모리 복귀 대조. 기존 18건과 새 10건 통과.

## 배편 변경과 다음 비교 준비

- 56fb4d0 원격 확인. [공개 사례와 판단](research/change/evidence.md)에 독립 조사 여섯 건 중 제작에 영향을 준 내용을 기록했다. 첫 관찰은 `work/surface/{public-compare,comparison-practice,change-booking,service-practice,distinctive-choice,pending-practice}/report.md`. 총괄의 재관찰은 `work/surface/main/compare-{n4bvdg,tsvyHg,yEA1jo,MKqxX1}`이다. EloShapes 같은 주소 −11%와 +13%, 자전거 기준 변경과 휠/강제 이동 차이, Google 견적의 즉시 입력과 목록을 기다린 뒤 입력을 구분했다. 실사용자 선호 평가 전이다.
- 9680771 원격 확인. 가상 배편 변경 파랑해운(`work/change/studio/passage/index.html`) 제작 중. 구도 2개를 390·1440에서 단독 첫 사용한 기록은 `work/change/first/done.json` 네 건, 390 짝 검토는 `work/change/duo-2Vnm4T/done.json` 여덟 건과 `work/change/coding/classification.md`, 같은 두 부두를 달리 제시한 150% 화면 단독 판독 여섯 건은 `work/change/cues-H38wFv/done.json`에 완료 원문 대조 후 보관했다. 첫 사용 사본은 `work/change/first/fog/site`. `work/change/actual-2aPPwg` 세 브라우저 모두 동일한 09:20 모래항 승선권을 직접 다시 열었다. 사용자 평가는 없다. `research/change/plan.mjs`와 `tests/change-plan.test.mjs`의 임시 선택·실제 수령 분리 9건 통과.
- [편집 중 받기 판독](research/change/contract.md) 반례 10건 및 장면·수령 대조 3건 통과. `work/change/{diagnosis,single}/report.md`의 제안대로 최초 상태를 매번 내는 경우와 시각과 장소를 동시에 맞춰야 하는 경우도 구분한다. `work/passage-AN1PhI`에서 배편 수리 중간본의 뒤로 이동 6경로(세 엔진 HTTP와 파일) 각 24단계 대조 통과. `work/change/layout-S68Ttf`의 432건은 문서 폭 넘침 0. 안내에서 돌아올 위치와 WebKit의 키 이동 가림, 두 번째 배치의 저장 안내 가림은 남았다.
- 770b861 원격 확인. [파랑해운 완성본](research/change/README.md)에서 세 엔진 HTTP·로컬 24경로 576단계, 216표 통과. 발급 위치를 고친 최종 기록은 `work/passage-qYFqaO`, 키 복귀 72건·누르기 216건 `work/move-Eewdlf`, 직접 연 키 경로 24건 `work/change/keys-vkklvk`. 비교 원본과 픽셀이 같은 새 22장은 `work/passage-pair-0nfIex`·`work/passage-one-CMk6dB`. [판독 기록](research/change/readings.md)에서 현재 행이 안 보이는 320 확대 중 운임만 있으면 현재를 모른다고 했고, 잘못된 요약은 그대로 읽혔다. 선택과 근거를 별도 문항으로 나누기로 했다.
- 표준 초점 복귀는 `work/change/keys-0plp4F` 0/24에서 `work/change/keys-XVPzJg` 24/24. 늦은 글자 확대 직후 12건이 다시 가려졌고 행 위치를 따라가다가 수동 조작 시 멈추게 해 수리했다. 창 크기 재검사 `layout-hLDPF6`은 Firefox 크기 변경 도중 정지해 직접 종료했다. 안내 제목을 기다린 `work/surface/main/runBoundedScale.mjs`와 `work/change/layout-GCuCk7`에서 432건 가로 넘침 0. 미판정 대비 별도 표본은 `work/change/ink-emYDsA` 45건. 새 자동검사 14건 통과. AI 검토와 사용자의 실제 평가는 구분한다.

## 0007 준비

- fc199e2 원격 확인. [지침 선확정](research/REGISTRY.md) 전 별도 두 대화는 `work/change/{wayfinding,roster}/report.md`에 도서관과 합창단의 적용 구상을 남겼다. 취소·적용이 있는 경우와 권한 범위를 구분했다. `draft/web-craft/SKILL.md` 1,170자, skill-creator 형식 검사와 0006 머리말 일치 확인. `lab.signature`는 f54afa08461cc1db884af64d62a203a7c777d43cff9c7b46e0e08ec32c79dcbf. 자동 선택은 미검증.
- f487906 원격 확인 후 08:06 UTC에 독립 원고 작성 두 건(`work/seven/{morning,sunset}/`)과 방법론 반론 한 건(`work/seven/assay/`)을 새 대화에 맡겼다. `request.txt`만 제작자에게 배부할 계획이다. `facts.json`은 원고만 읽은 별도 확인 후 검토 기준에 쓰며 제작자에게 보이지 않는다.
- 두 원고와 답을 동결 전 보전했다. `work/seven/verify_{x,y}/`의 독립 재구성에서 네 가방의 필수값과 그림·쓰임, 여섯 배정의 부스별 재생기·소리·트레이·수량이 같았다. 별도 `words/`와 `assay/`가 지적한 유도 문항과 촬영 시점 편향을 나눠 고친다. 원자료 10개는 `work/seven/confirmed/` 두 기록과 일치한다.
- 08:17 UTC에 `lab.py begin` 1회. [원고와 지침·검토 계획](runs/0007/frozen/bench/plan.md)을 동결했다. [교차 비교](runs/0007/frozen/bench/criteria.md)에서 질문 순서를 뒤집어도 남는 우위와 같은 창에서 실제 완료한 일, 좌우를 뒤집은 선호를 구분한다. `work/seven/decision/`의 사전 반례 다섯 개를 포함해 18건 검산, 10개 결과 대조, 80개 단독·비교 배정 검증 통과. 아직 제작물·평가 결과 없음.
- ebb9bac 원격 확인. 08:18 UTC에 x1 후보 reed, 기준 larch 순으로 독립 제작 위임. `work/seven/build/{reed,larch}/`에서 원고와 해당 지침이 동결본과 일치한다. 완료 통지 전 원본·보고를 열지 않는다.
- [촬영 위치 반례](research/change/README.md)를 390×640 Chromium에서 재현했다. 선택·적용 좌표가 같아도 210px 이동 전후 현행 정보가 보이는 문서가 뒤집혔다. 고정 막대, 스크롤 방향, 받기와 배부 전 검사를 포함한 `tests/{change-approach,change-plan,first-use,review-screens}.test.mjs` 24건 통과. 한 안에서 장면 4종과 폭 2개를 촬영한다.
- c504099 원격 확인. `runs/0007/checks/`에 촬영, 원본과 배부 사본 대조, 실제 파일 경로 검사 코드를 작성 중. `./with-env node --test runs/0007/checks/{packets,journey}.test.mjs`의 합성 검산 9건은 통과했다. 실제 구현 대조와 각 화면 판독기는 미완료다. x1 이외 배부 없음.
- `./with-env python3 runs/0007/checks/test_ledger.py` 6건 및 `./with-env node --test runs/0007/checks/*.test.mjs` 12건 합성 검산 통과. 원본 그림이 덮여도 이름·:focus-visible이 그대로인 사례와 누르는 동안 6px 옮긴 단추가 취소되는 사례를 포함한다. 아직 x1 두 건 제작 중. 다음 연구 자료로 별도 `work/seven/shelves/` 상품 반응 조사 1건을 맡겼다. 지금 판정에는 적용하지 않는다.
- 08:35 UTC에 x1 두 제작 모두 완료 통지. 원고·지침 일치와 `work/seven/confirmed/{reed,larch}` 4개씩 대조 후 `runs/0007/{before,after}/out/x1/`에 각 세 파일을 그대로 보존했다. larch의 최종 회전 보정은 재검증 필요. 08:36 UTC에 y1 기준 fern, 후보 moss 순으로 각각 새 대화 `w7product_fern`, `w7product_moss`에 배부했다. 이전 회차와 대화 이름이 겹친 시도는 시작되지 않았다.
- `runs/0007/checks/`의 배정·응답·초점 도구에서 반전된 문항·이미지, 기록 누락과 보이지 않는 단추 사례를 대조했다. x1 두 안에서 390px 직접 열기 각각 단계 26건과 TXT 9개가 맞았다. `work/seven/turn-2ECXKa/`의 Chromium 회전 진단에서 선택 보존 8/8. larch는 네 경로 모두 원래 상세 단추가 보였고 reed는 포인터로 닫은 두 경로에서 그 단추가 창 밖에 남았다. 정규 검사와 구분한다.
- d085583 원격 확인. `work/seven/x1.json`에 원본별 검증 경로를 기록했다. 두 안 20경로 448단계·수령 148개, 무수령 16경로 272단계, 키 194회 및 추가 수령 12개, 포인터 정규 8건과 진단 16건 대조. 회전 진단 한계는 [제작 기록](runs/0007/making.md)에 분리했다. 정식 촬영본 보존과 독립 평가 전이다.
- e6f48a2 원격 확인. y1 moss(08:45)와 fern(08:49) 제출본·보고서를 각각 `work/seven/confirmed/{moss,fern}`에 대조하고 `runs/0007/{before,after}/out/y1/`에 원본을 그대로 옮겼다. 08:49 UTC에 x2 기준 pine 뒤 후보 lime을 각각 새 대화 `w7product_pine`과 `w7product_lime`에 맡겼다.
- y1은 `work/seven/y1.json`에 전체 경로를 보존했다. 20경로 596단계·TXT 196개 일치, 무수령 16경로, 키 162회와 수령 12개, 포인터 8건 및 높이 진단 16건 일치. 회전에서 닫기 가림이 있어 안내창 안쪽의 스크롤을 진단에 추가했다. 양쪽 재검사와 합성 검사 14건 통과. [제작 기록](runs/0007/making.md) 참조.
- d18ba6e 원격 확인. 다음 연구를 위해 [그림과 비교](research/specimens/evidence.md)에 실제 비교함·수납·소장품 탐색을 조사했다. 별도 두 조사와 공개 원문 대조. `work/seven/confirmed/{shelves,measures}`, `work/seven/{nib09,rsvp02,rijks05}` 개인·원본 자료 제외. 0007에는 반영하지 않는다.
- 32f19f9 원격 확인. `runs/0007/checks/retrace.mjs`를 390의 부스, 1440의 가방으로 사전 시험했다. `work/seven/operator-LIoGug`의 **모의 조작** 22장·4건 일치. 배부나 응답이 아니다. 수령 시점과 파일·원문을 각각 확인한다. Node 검사 16건, Python 판독 7건 통과.
- c2a2329 원격 확인. x2 lime은 09:03 UTC 완료, 보존본과 대조해 `runs/0007/after/out/x2`에 옮겼다. pine은 진행 중. 0007 밖의 입체·도면 대조용으로 `web/.local/stage3d` 아래 Python 3.11.18, Blender bpy 4.5.18 LTS, NumPy 1.26.4를 갖췄고 Cycles 지원을 확인했다. git·기본 검증 의존성과 별개다.
- 09:07 UTC에 x2 pine 완료 통지를 받아 `work/seven/confirmed/pine`과 대조 후 세 파일을 원본 보존했다. y2는 09:07 UTC에 후보 cedar와 기준 elm 순으로 새 대화 `w7product_cedar`와 `w7product_elm`에 마지막 두 건 배부했다.
- x2 두 구현에 `work/seven/x2.json`의 대조 자료. 448단계·실수령 148개 일치, 별도 무수령 272단계, 키 208회 및 추가 수령 12개, 적용 8건·진단 16건 대조. [회전 진단](runs/0007/making.md)에서 지침을 받은 구현이 가로 전환 후 두 번째 줄 단추를 보이게 되돌리지 않았다.
- 7148f9d 원격 확인. [표찰 반례](research/specimens/slots.md) 조사자 원본 `work/seven/confirmed/flaws`와 독립 재현 `work/spaces/tags-5vm82X`. 겹친 Chromium 128쌍 일치, 정답을 미리 정한 384건과 화면만으로 식별 가능 여부는 분리. 두 번째 검사에서 화면 폭 기록을 고친 뒤 다시 확인했다.
- 8f737c3 원격 확인. 09:19 UTC에 cedar 완료, `work/seven/confirmed/cedar`와 세 파일 대조 후 `runs/0007/after/out/y2`에 보존. 다른 제작자 완료 통지를 기다리며 두 부스·비교표 대조를 추가한다. 촬영실 후기 조사는 별도 대화 `room_voices`에 위임했고 `work/spaces/dev`에 직접 설계한 실내 두 곳의 작업 중 모델을 남겼다.
- elm 09:24 UTC에 완료 통지. `work/seven/confirmed/elm`과 `runs/0007/before/out/y2` 세 파일 대조. y2 두 안 파일 390px 예비 사용 각 35단계 통과, `work/seven/frames-KLiK2Z`에서 촬영 조건을 맞췄다. `work/spaces/confirmed/voices`에 별도 조사자 `room_voices`의 최종 답과 `research/specimens/model.py`의 시안 `work/spaces/rooms01, rooms02`는 분리했다.
- [y2 두 안](runs/0007/making.md) `work/seven/y2.json`에 대조 자료 위치 보존. 세 엔진 20경로·596단계·실수령 196개, 별도 16경로·368단계·수령 0개, 키 186회·수령 12개, 적용 안팎 8건 및 높이 변화 16건 확인. 대조 코드 17건, 판정표 7건 통과. `work/seven/frames-I299ep`에 전체 촬영 시작.
- 6dd084f 원격 확인. `work/seven/frames-I299ep` 64장 검증 완료, `work/seven/groups-5YShtJ`에서 실제 장면 비교. 예비 촬영과 59장 바이트 일치. 5장 변경 영역 좌표를 다시 측정했다. 09:31 UTC에 `lab.py pair` 한 번, status reviewing. 배부 준비 폴더 `work/seven/packets-ct3Ovc` 생성 중. 아직 누구에게도 배부하지 않았다.
- 배부 폴더 `work/seven/packets-ct3Ovc` 80자리·기술 네 쌍 준비. 별도 시작 화면 `work/seven/preview-tZJ88N` 32종 중 30장 바이트 동일. y2 1440 인계 둘은 12픽셀·55픽셀 색 차이만 확인. 좌표 검사창 보정 후 회귀 18건 통과.
- ada1678 원격 확인. 09:32~09:33 UTC부터 `seven_u01`~`seven_u03` 단독 사용 배부. [검토 절차](runs/0007/checks/README.md). 개별 배부·복제·재생 위치는 아래 로컬 목록에 즉시 남긴다.
- 별도 [한국·일본 촬영실 조사](research/specimens/studios.md) 원문 14곳 확인. 사진과 같은 자연광·집기·구도가 가능할지 물은 경우와 방문 후기 구분. 1600px 작업 이미지 두 장을 확인하고 세 번째를 렌더 중이다.
- 37a3fe2 원격 확인. 세 [세트 원본과 재생성 방법](research/specimens/model.md) 준비. `work/spaces/final01`에서 1,600×1,152 WebP 세 장(541,800바이트)을 확인해 복사, 메타데이터·출력 거부 6건과 세 엔진 직접 파일 디코딩 9건 확인. 0007 u01~u12 원문 보존 후 대조, u13~15 배부.
- aa70426 원격 확인. u 16자리 전부 완료. 원본 화면과 답, 방문 순서와 실제 TXT 32개를 대조. 모두 목표 달성. 첫 답에서 x는 8건 모두 뜸부기, y는 8건 모두 Salt Steps를 짚었다. 선택 표시·색·그림 중 원인은 분해할 수 없다. s 인계 검토 진행 중.
- 단독 사용과 인계 48건 완료. 최초 PNG 43장 바이트 일치, y2의 5장은 각각 최대 1~2단계 색 차이, 정보와 실제 조작을 대조했다. 인계 32건 모두 두 답 충족. s25와 s13·17·18·29·30의 해석 독립 대조는 `D/record-scope.json`에 보존. v01부터 좌우와 문항 순서 교차 중.
- 80건 응답·장면·근거 대조와 조건 순서 복원 완료. `D/grades.json`은 `D/record-graded80.json`으로 보존. 시각 표현 다섯 곳 별도 대조 `D/record-phrasing.json`. 검토 초안 `work/surface/main/review7-draft.md`에는 관찰·답변 정리만 작성. 독립 기술 검토 tx1·ty1·tx2 배부, 다음 ty2는 새 대화에서 A→B 순으로 한 번만 배부한다.
- ty2도 배부. tx1·ty1·tx2 원문 보존 완료, ty2 통지 대기 중. `runs/0007/checks/mark.mjs`로 익명 8개 방향키와 Tab·초점 해제 화면 대조. `work/seven/mark-15Xs5I`의 96경로 중 93건 완료, Firefox 종료로 y2 B 3건만 별도 시도. WebKit에서 y1·y2 A는 같은 선택에서 초점이 두 묶음에 있어도 같은 그림이었다.
- `mark-cVMfc3`에서 중단 3경로만 완료. `work/seven/probes-iDWmHw`에서 초점 포함 240장과 초점 해제 96장 대조. 같은 스크롤에서 WebKit 28장은 차이가 없고 16장은 :focus-visible에 잡히지 않아도 별도 표시. 길게 누른 Enter 입력 한 번의 반복 뒤 파일 도착 여부를 `work/seven/hold-1oIE2H`, `hold-7E1O7s`, `hold-xHKYYp`에서 검사 중. tx1·tx2·ty1·ty2의 판정은 합친 뒤 한 번만 쓴다.
- ty2까지 독립 보고 4건 도착·보존. 88행 답·판독 원문 재조립 완료. `D/grades88-checked.json`과 `D/observations-checked.tsv`는 ty2A 기술 근거 한 문장만 명확히 했다. 원본과 대조 시 답·판정은 동일. `work/seven/probes-GYPlUb` 576경로 확인, 500~526ms 사이 반복 Enter 뒤 x1A 16개, x2A 24개 수신. 키를 반복하지 않은 대조와 반복 Space 0개. 별도 320 진단 `work/seven/narrow-dVXeTr` 12경로. `runs/0007/checks/` Node 22건, 원표 검산 7건, 동결 규칙 18건 통과.
- [원표](runs/0007/observations.tsv) 88행을 [검토문](runs/0007/review.md)과 별도로 재검산. 56개 기술 칸, 두 장면 16칸, 질문 순서, 세 좁은 해석과 두 방향 결과 일치. v12·16도 유사 표현 별도 대조. 두 방향 모두 keep. 전부 AI 검토다.
