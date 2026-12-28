# 웹 디자인 연구 인수인계

2026-12-28 07:54 UTC. **web/ · 사용자 요청으로 작업 종료 · 0005 closed · hold.** 진행하던 세 서점과 위임한 검증을 마쳤다. 0006을 시작하지 않았다. 채택판과 배포본은 없다.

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
./with-env node --test tests/plates.test.mjs tests/books.test.mjs
```

**재개 지점은 수정한 서점의 첫 방문 확인이다.** [사용 기록과 재현](research/identity/visits.md)을 총괄만 읽고, [세 서점](research/identity/shelf/index.html)의 주소에서 `?shop=binding`, `?shop=jong`, `?shop=midnight`를 구별한다. 최초 사용 기록은 수정 전 버전이다. 새 검토자에게 처음 보이는 상호와 제목 순서, 담기와 빼기 직전의 판본·모임, 새로고침 뒤 남은 책을 확인할 때까지 수정 효과의 사용자 판단은 미확인으로 둔다. 자동 검사에서 보류한 대비 32장면도 남았다. 서비스 식별의 조건과 판단 규칙은 고정하지 않았고 본 비교는 시작하지 않았다. 로컬의 `work/continuity/method/findings.md`는 설계 제안이다. 첫 사용 결과를 식별 시험이나 정식 스킬 채택 근거와 구분한다.

## 결정과 근거

- [W1](runs/0001/results.md) d691f3c. 새 사이트에서 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀를 진단했다.
- [W2](runs/0002/results.md) c61d25a. 기존 제품의 사용 흐름은 후보가 네 쌍 모두 다수였다. 두 제품의 첫 비교에서 통일성 열세, 첫 웹진 037의 설명과 건물 정보 겹침으로 유지했다. [검사](runs/0002/checks/README.md)에는 조작 120경로와 키보드 288경로, [수리 실험](research/grid-repair.md)이 있다.
- [W3](runs/0003/results.md) 선확정 7fc9b77, 등록 4f649a4, 결과 bb68de2 원격 확인. [그림 판독](research/diagrams/reading.md)과 [라벨](runs/0003/frozen/bench/label-limits.md) 검증 뒤 새 그림자극 기사·편성 도구 각 두 쌍을 제작했다. 시각 검토 16명과 기술 검토 2명의 [기록](runs/0003/review.md)을 공개 전 봉인했다. 두 번째 편성 도구의 명료성은 기준 4표, 시각 완성도는 후보 4표였다. 추가 복귀 경로를 제외해도 유지다.
- [W4](runs/0004/results.md)는 15:12 UTC 종료. 604dd01 원격 포함 확인. 산책 사진 기사 첫 쌍의 명료성, 칼코등이 수업지 둘째 쌍의 시각 완성도에서 기준이 앞섰다. 다른 두 쌍에서 후보가 더 명료했다. U+0085만 쓴 메모의 파일 수신을 제외해도 유지다. 4회차 이력과 원본 서명 일치. 준비본은 work/staging-0004로 옮겼다. 당시 제작과 검토를 모두 마쳤다.
- [W5](runs/0005/results.md)는 04:51 UTC 종료. f8a68c6 원격 확인. [제작](runs/0005/making.md) 8건, 별개 AI 검토 148건의 [판정 입력](runs/0005/review.md) 152행을 공개 전에 확정했다. 후보 A는 헤엄집의 사용 장면에서 세 칸을 지지받았다. 첫인상 두 칸은 기준 B였다. Chromium에서 복귀 시 후보 세 사이트는 그림이, 한 곳은 TXT도 선택과 달랐다. WebKit 방향키 후 초점이 보이지 않는 경로는 양쪽 네 쌍 모두에서 나왔다. [제작 지침](runs/0005/frozen/draft/web-craft/SKILL.md)은 연구용이다.

AI 제작과 별도 AI 검토다. [설명문 분류](research/routing/README.md)와 명시적으로 지침을 제공한 결과만 있다. 실제 사람의 선호, 자동 호출, 실기기와 화면 낭독기 발화는 미확인이다. 개인 의견을 저장·전송하지 않는다.

## 구현과 재현

- [갤러리](gallery/index.html) 386af8f 원격 확인. 4회차까지 여덟 과제의 구현을 직접 열 수 있다. 작은 화면에서 목록을 접고 펼칠 수 있다. WebKit에서 빠른 전환 중 방문 기록 한도에 도달해 중복을 줄이고 마지막 선택을 보존했다. 갤러리 조작·복귀 28건 통과.
- [사진 한 칸](research/framing/index.html)과 [확대경](research/framing/detail.html) a8854c6 원격 확인. [위치와 배율](research/framing/detail.md)을 따로 바꿔 볼 수 있다. 사진 영역을 직접 바꾼 뒤 돌아왔을 때의 안내도 함께 보존한다.
- [W4 재현](runs/0004/checks/README.md)에서 28건과 판정·순서 검산 통과. `./with-env python3 -m research.replay 0004`로 별도 폴더에 52장과 익명 페이지 네 개를 다시 만든다. 로컬 work/0004/main/seen-final.log에 실사용 검토 16건의 두 안·두 폭 확인, 694개 화면과 16개 파일 수신 대조가 있다. 원시 로그와 과거 검토 화면은 Git에서 제외했다.
- [글자를 키운 조건의 CSS 대조](runs/0004/repair/README.md) 39b5ffd 원격 확인. 원본을 유지하고 별도 방문에서만 수정했다. 주 실험 144건과 보조 80건을 반복해 측정 파일 147개가 바이트까지 같았다. 로컬 work/0004/type-repair와 work/0004/repair-WfYb2BRM에 두 실행을 보존했다.
- 4회차 기준 Node 공통 192건, Python 2건 통과. 로컬 work/0004/main/core4-final.log와 python4-final.log에 있다. 원본 504경로에서 실행 오류 0건, 정상 파일 444개 일치. WebKit 방향키 초점 경고 4건과 별도 공백 메모 입력·붙여넣기 두 집계도 첫 검사와 같았다. [남은 한계](runs/0004/checks/README.md)를 확인한다.
- 재실행 중 종료 코드 143으로 중단된 뒤 WebKit 수업지 72건을 다시 실행했다. 앞선 315건 중 이들과 겹친 3건은 결과가 일치했다. 312건과 72건에 추가 순서 120건을 합산했다. 로컬 work/0004/main/verify-resumed.sh와 work/0004/repeat-RpbywFzs에 보존했다. 새 체크아웃에서는 [공개 명령](runs/0004/checks/README.md)만으로 처음부터 실행할 수 있다.

## 5회차의 조사와 검증

- 733f980의 [현행 제품](research/at-use/field.md), [제작 과정](research/at-use/practice.md), [시각 근거](research/at-use/attention.md)와 [한여름 금붕어](research/at-use/beads/index.html) 7f3567f. [반복 조작](research/at-use/README.md) 384경로의 도달한 줄을 세 번 대조했다. 2·3회차의 수치까지 일치했다. work/0005/main/steady{1,2,3}.jsonl과 독립 검토 work/0005/bead-{read,use}-{a,q}가 로컬에 있다.
- [수령증 반례](research/at-use/benchmark.md) c86df48은 18종과 TXT 184개, [설명문 분류](research/routing/README.md) 6e954cd는 의뢰 64건과 별도의 경계 사례를 확인했다. [산잠 공방 두 곳](research/at-use/sanjam/README.md) 80300fa는 독립 검토 16건, 화면 58장, 답 52개, 파일 8개다. [단독 사용](research/first-use.mjs)과 [조작 재현](research/verify-visit.mjs)은 저장을 시도한 순간과 마지막 화면을 나눴다. 9d94034, 484e4a0 원격 확인.
- [라디오 초점](research/focus/radio.md) 5d9d5d5와 [다른 문서를 거치는 복귀](research/focus/restore/README.md) e41beac의 374경로, 같은 문서의 36경로 b8fa227, [두 선택의 복원](research/focus/restore/groups/README.md) 6480c82의 1,344경로를 대조했다. 독립 실험은 work/0005/group-study 등에 있다. 실제 BFCache 복귀는 미확인이다.
- [제작 지침 선확정과 입력 등록](research/REGISTRY.md) 8936cba, ad5077b 원격 확인. 02:35 UTC 시작. 실제 사용 대화 u 64건, 시각 비교 v 64건, 파일만 판독한 n 16건과 기술 검토 4쌍. work/0005/main의 starts.jsonl과 decisions.jsonl은 원답의 시각 및 판정 표, dockets.py와 replayed는 당시 로컬 자료 검산용이다. work/0005/cross-use와 cross-votes의 별도 검토도 일치했다. 공개 자료는 [검사 안내](runs/0005/checks/README.md)를 따른다.
- 368개 답과 조작 234회, 화면 298장, 실제 받은 파일 64개 대조. 원래대로 조작하면 128장의 픽셀이 달랐고 표시한 대상은 일치했다. work/0005/main/{verified-read.log,replay64.log,pixels64.log}에 있다. work/0005/main/{x1,x2,y1,y2}paired-combined.log, arrow{b,c}-*.log, counts{,b,c}-*.log는 별도 기술 검사다. 의뢰와 벤치마크·후보 준비본은 동결 서명을 대조하고 work/staging-0005로 옮겼다.
- 04:51 UTC 공개 대조에서 원표 서명 92fe22b7…와 보류 판정 확인. 다섯 회차의 공개 기록과 서명 일치. work/replays/0005-lt594myt는 별도 재현 80장과 익명 페이지 4개다. [갤러리](gallery/index.html)는 이제 열 과제다.
- 갤러리에서 태블릿 목록 번호가 나뉘고 10번을 누른 뒤 상단 조작부가 사라졌다. work/0005/catalogue-audit/report.md와 work/0005/main/g-list-{original,numbers,compact,built}.jsonl의 별도 관찰을 대조했다. [추가 검사](tests/gallery-navigate.test.mjs)는 수정 전 6건에서 실패했고 수정 후 빠른 End도 포함한 9건이 통과했다. work/0005/main/trace-{real,guard}.jsonl, gallery-views4.log, catalogue-guard.log에 있다. 다른 문서까지 넘어갈 수 있는 뒤로 가기와 실험 선택 이력은 별도 문제다.
- 원본과 같은 환경에서 새로 그린 80장 전부 바이트 일치. W5 자체 검사 Node 11건·Python 16건, 동결 판정과 정답 23건 통과. 가림 실험 960장 재검산 일치. work/0005/main/core.log의 공통 Node 222건과 pycore5.log의 Python 5건 통과. 목록 수정 뒤 갤러리 전용 37건이 통과했다. work/0005/main/g-all.log와 work/0005/g-Z9Uk3N에서 확인한다.

## 화면과 설명의 순서

- [사전 계획](research/position/plan.md) 38d258a 원격 확인. 추첨값 126. 독립적인 자료·반례·수식 검산은 work/position/{sources,critique,math}에 있다. 05:12–05:34 UTC에 두 단계 64건을 완료했다. [원표](research/position/ballots.md)와 [결과](research/position/results.md)에서 설명만 바꾼 경우 30/32, 화면만 바꾼 경우 8/32에 같은 실물을 골랐다. 56/64가 나중에 본 쪽이었다. W5 결정은 그대로다.
- work/position/main/starts.jsonl은 열람(o)·근거 지시(s) 기록이다. r26·r27 작성 도중 읽은 문장에 근거해 r27을 오독이라고 잘못 보고했다. 두 완료본을 다시 읽고 오류 표시를 지웠다. **완료를 확인한 뒤에만** work/position/read/r번호/answer.md와 같이 개별 지정해 로컬 사본을 만든다. work/position/main/finished.json은 64건 전체의 완료본이다. `./with-env python3 -m work.position.main.reconcile`로 별도 work/position/count-audit의 원답 해시·배정·수치와 대조했다. x-audit, y-audit는 공개용 요약을 보지 않고 확인한 이미지와 응답이다. 원본·재현본의 256장과 질문이 일치했다.
- 위치 실험 Python 15건, 공통 Python 8건 통과. 공개 환경에서 [검산 안내](research/README.md)와 `./with-env python3 -m research.position.ballot`을 쓴다. 로컬 원답이 없는 새 환경에서는 과거의 대화 내용을 재현했다고 간주하지 않는다.

## 입력한 곳을 잃는 경우

- 화면과 설명 순서 결과 0099d69 원격 확인. [초점 수리 대조](runs/0005/repair/README.md)는 원본 8곳을 복사해서만 했다. 192번의 크기 변경 경로에서 2,496개 상태의 선택·글자·상자·선·스크롤을 두 실행에서 대조했다. work/0005/main/{c,w,f}{focus2,ink2,intent1}-stat.json은 전체 검산 결과다. 640구간의 실제 선 픽셀 수를 sideaudit.py로 재확인했다. 별도 조작 432경로 중 follow로 직접 떠난 176경로에서 읽던 위치 유지 후 재조작 확인. 클릭 후에도 선은 남는다.
- work/0005/targets-wgXHdK 기반 첫 검토 자료 work/0005/active-read와 다시 만든 work/0005/predict-43To0i/1이 전부 일치했다. 나머지는 그 폴더의 2~4에서 판독했다. 1차의 대상 편중을 2차에서 뒤집고 3·4차는 섞었다. 독립 AI 대화 네 건에서 선택값 64/64, 다음 방향키는 원본 모름 32/32, follow 적중 32/32다. 완료 후 근거까지 보존한 work/0005/main/a-read-번호.json과 화면·답·키를 `./with-env python3 -m work.0005.main.vote-focus 4`로 검산했다. 공개 재현은 [안내](runs/0005/repair/README.md)를 따른다.
- 뒤로 가기의 실제 메모리 복원을 보려고 `./with-env node node_modules/playwright/cli.js install chromium --no-shell --no-remove`로 web/.local에 동일 버전의 전체 실행 파일을 추가했다. work/0005/main/cache-calibrate.mjs의 최소 두 문서에서 전체 실행 + 비활성화 기본 인자 제외 조건만 pageshow.persisted가 참이었다. 공방 도구는 아래에서 별도 확인했다.
- 초점 수리 ea2e39b 원격 확인. [복귀와 저장](runs/0005/repair/return.md)에서 504경로, TXT 1,632개, 화면 276장, 도해 기준 384개를 대조했다. 전체판의 기본 실행과 캐시 허용 실행에서 첫 문서 요청이 한 번이어도 메모리 복귀 여부가 달랐다. 9칸 이동 후 다시 짧게 왕복한 원본 16건에서 화면은 8건, TXT는 12건만 맞았다.
- 즉시 기록하는 대안도 WebKit의 빠른 입력에서 16경로 모두 101번째에 처음 어긋났다. 총 144경로에서 17,424번 변경하고 TXT 144개를 받았다. work/0005/main/check-{return,burst}-last.jsonl은 15개 조건의 결과를 다시 읽은 기록이다. repair-latest.log의 초점과 복귀 테스트 19건 통과. 도중에 바꾼 두 작업을 세 엔진에서 저장한 여섯 건은 위 합계 밖이다.
- 독립 대조 work/0005/{back-independent,cache-independent}/report.md와 메모리 복귀의 화면 근거를 확인했다. work/0005/main/cache-check.json에 후자의 보고서·판독·표를 보존했다. 로컬 원본을 재사용할 경우 `work/0005/main/{c,w,f}{paused1,normal1,file1,burst1}.log`, `c{enabled1,disabled1,loop3}.log` 첫 줄의 폴더명으로 verify-return.mjs를 실행한다. 중단한 WebKit 대기·긴 이동의 초기 시도는 별도다.
- work/0005/return-check의 독립 검산 완료본 14개를 work/0005/main/return-check.json에 보존했다. 처음의 집계기는 repeat와 changed도 첫 출발과 대조했다. 각 단계 요청 기준으로 고친 뒤 `./with-env python3 work/0005/main/match-return.py`에서 단계별 120개와 빠른 입력 144건 일치. 첫 복귀·도해·파일 수와 W5 판정 유지. 화면 276장 중 선택과 도해 불일치 28장에 스위치와 선 불일치 15장이 포함됐다. 별도 반례 세 가지는 정규 표와 합치지 않는다.
- 180af83 원격 확인. [직전 작업이 남은 복귀](runs/0005/repair/previous.md)에서 세 엔진의 51경로를 두 번 대조했다. 매 실행 TXT 60개와 화면 파일 63개. 로드 뒤에는 51건 모두 현재 값과 도해·파일 일치, 13건은 떠났던 값 손실. Firefox에서는 첫 프레임에 직전 문서뿐 아니라 떠날 때의 그림도 나왔다. 첫 프레임, 시간, 프레임 수를 제외한 검산 결과가 두 번 모두 같았다. work/0005/main/previous{3,4}.jsonl과 double-previous.py, repair-final.log의 24건 통과 기록이 있다. WebKit의 조기 PNG 촬영과 첫 프레임만 읽은 시행은 본 표에서 제외했다.

## 어디서 본 어떤 것인가

- 직전 작업의 복귀와 프레임 검사 6cce1c0 원격 확인. [첫인상과 식별](research/identity/reading.md) d0304de에서 이어진 [이용자와 제작진](research/identity/practice.md), [국내 매체](research/identity/field.md), [판본](research/identity/books.md)을 대조했다. 독립 조사 work/continuity/{praise,native,ms,live,method,skills,book-practice}/findings.md는 작성 완료 뒤 각각 work/continuity/이름-check.json에 보존하고 검산했다.
- 총괄은 work/continuity/main에서 direct.mjs의 주소·홈 두 경로를 orig-{direct,search}.log와 direct-{otiY9l,r0lNlz}에, book-links.mjs와 press-check.mjs의 재방문을 books{1,2}.log와 press-{tww8vQ,vD2NrK}에 남겼다. 카카오페이 검색 두 종류가 세 폭 모두 첫 화면에서 같았다. 출판사 검색의 제목·가격 가림도 재현했다. 외부 원본과 화면은 로컬 자료다.
- 출처 조사 1e2cb91 원격 확인. [표지와 판독 실험](research/identity/plates.md)에서 독립 AI 여섯 대화에 시트를 한 장씩 보여 줬다. 140px에서도 같은 제목의 밤 표지 저자와 출판사가 두 번 다 불확실했다. 1,024회 확대·복귀와 PNG 4,096장을 재검산했다. WebKit 18회에서 종이 결의 픽셀이 달랐다. 첫 촬영의 대기와 다른 방문의 같은 장도 대조한다.
- 로컬 work/continuity/main의 art-*, mark-*, type-*.json은 작성 종료를 확인한 원문이다. mail.mjs가 해안선 낮·밤의 원본이다. compact.mjs와 type/{a..f}의 화면은 공개 boards.mjs의 재생성본 boards-Z3UbSg와 동일하다. check_plate.py로 plate-*-{2,3}.log, plate-webkit-{4,5}.log가 가리키는 전체 파일을 확인했다. 번호 1은 대기 조합이 달라 별도 보존한다.
- 표지·상호와 판독 58cf5b0 원격 확인. [그림 옆 가격](research/identity/occlusion/README.md)의 36장과 총괄 재현본을 대조했다. 35쌍을 확인했고 Chromium I는 복원 차이로 보류했다. 원문을 보지 않은 여섯 AI의 K·A·E·L·H·I 답안은 work/continuity/words/{1..6}, 고정본은 main/words-*.json이다. main/cue.json과 main/overlap.log에 제작 원문과 검사를 남겼다. E와 L은 18,600원이 8,600원으로 읽혔다. 지시문에 선택 전 판독과 가림 대조를 추가했다.
- 그림 옆 가림 실험 d144255 원격 확인. 390px 사용 검토의 초기 웹은 work/continuity/walk/edition1, 첫 세 답은 main/walk-{1,2,3}.json에 완료 후 보존했다. 태스크를 끝낸 종종·자정에서 모임을 고르다가 다른 모임에 저장한 일이 있어 두 경로를 같은 PNG까지 재현했다. main/recall-{VTA8ll,GkrY7o,uvNYfj}에 좌표와 키보드 대조를 남겼다.
- [기본 목록과 뒤의 동작](research/identity/native-menu/README.md)에서 39경로를 독립 조사하고 동일한 조건에서 총괄도 다시 실행했다. work/continuity/picker/{screens-zrKC7u,events-vpcDM1}의 사진 138쌍이 일치했다. 검토 도구에서 열린 기본 목록의 좌표 클릭과 끌기를 보류한다. 조작·재생 등 20건 통과. 실제 기기의 마우스나 터치 결과는 미확인이다.
- 검토 도구 보강 29293f8 원격 확인. work/continuity/main/reflow에 서가 자리 유지와 확대를 합친 중간 사본을 남겼다. 9개 조합에서 두 번째 구현의 연속 클릭이 다음 책까지 뺐고 다른 탭 복원 뒤 되돌리기도 남았다. main/trace-{old-fail,old-correct,draft-e}.log에서 첫 실험의 옛 버튼 선택자 차이와 재검사를 구분한다.
- 현재 서점용 표지는 [dusk.svg](research/identity/shelf/art/dusk.svg)다. 밤 원본은 바꾸지 않았다. main/color.json과 independent-color, 보완 측정 color-v3 및 main/mail-c.mjs가 근거다. 자정서점 표제 변경 전 색 검사를 했다. 변경 후 main/scan-03-*.log의 972건에서 화면 밖 가로 넘침과 보이는 글자끼리의 충돌은 없었다. 자동 검사 보류 32개 장면과 숨긴 글자를 별도 검토한다.
- [밤 표지 대조](research/identity/plates.md)를 완료했다. main/dusk-{a,b,c,d}.json에 응답 완료 후 보존했다. boards-AlWcuJ와 재생성 boards-tGK1L2 일치. main/letter-{chromium,firefox,webkit}.jsonl의 72개 결과 중 Chromium의 1200px 6개가 별도 측정과 일치했다. 96px에서는 저자·출판사 표본이 없었고 새 검토자 한 명이 두 장 모두 저자를 도현우로 적었다. 표지 테스트 5개 통과.

## 마지막 검증과 근거

- 밤 표지와 독립 판독 `9f911e1`, 세 서점과 [검증 보고](research/identity/visits.md) `a96dd15`가 원격 main에 반영됐다. 표지 5건과 서점 42건이 통과했다. 파일로 연 9경로에서도 9월 오디오북이 유지됐다. 아래 로컬 경로는 `work/continuity/` 기준이다.
- 최종 `main/scan-final-*.log`의 972장면에서 가로 넘침이나 보이는 글자·그림의 충돌은 없었다. axe 108장면의 위반 보고는 0건, 대비 판단 미완료는 32장면이었다. 숨긴 보조 글자의 교차 후보 5건을 구분했다. `main/trace-site-final-01.log`, `main/local-1.log`, `main/focus-verify.log`에 서점 테스트, 로컬 파일, 키보드 복원 확인을 남겼다.
- `main/point-03-*.log`의 1,134경로를 검산했다. 페이지가 움직이는 대조에서 좌표상 다른 빼기 37건 중 실제 추가 삭제는 36건이고 한 번은 링크로 이동했다. 수정본 567경로에서 추가 삭제·원치 않은 복원·이동은 0건이다. WebKit 문서 교체로 중단된 02는 집계에서 뺐다.
- `main/{mark-midnight,fiction,code,color,history}.json`에 완료본을 보존했다. `history-v3/check.json`의 일반 165시점과 로드 중·후 24경로가 일치했다. WebKit 부하 6건 모두 주소가 일시적으로 달랐고 수정본은 복귀·저장 시 마지막 선택을 지켰다. 주소 표시줄을 복사하면 이전 값이 남을 수 있다. 복원한 문서의 메모리 캐시 사용은 확인하지 못했다.
- 위임한 W5 대조 72경로는 `entry-repro/findings.md`, `checked.tsv`, `main/entry-repro.json`에 보존했다. `./with-env node work/continuity/entry-repro/verify.mjs checked | cmp - work/continuity/entry-repro/checked.tsv`로 검산했다. 5,448회 변경 후 복귀한 화면과 TXT는 72건 모두 맞았으나 11건은 직전 작업이 달랐다. WebKit 로컬 파일에서 방문별 기록 6개가 복귀 시 모두 비었다. 이 대조는 회차 밖의 사본에 한정했다.

## 기존 회차 확인

1. 루트에서 `track=web`으로 지정해 AGENTS.md의 세 Git 조회를 실행한다. 이후 명령은 web/에서 실행한다. [실행 지시문](Web_Design_Workflow.txt)과 이 기록을 읽고 `python3 lab.py status`와 `./with-env python3 -m research.history`를 대조한다. W5는 닫혔고 seed나 다음 회차의 입력은 없다.
2. `./with-env python3 runs/0005/checks/ledger.py --revealed`로 판정과 서명을 대조한다. `./with-env python3 runs/0005/checks/slots.py`에서 같은 순서 31/32쌍, 반대 순서 9/32쌍의 같은 안 선택을 확인한다. 생성한 원본과 검토서는 수정하지 않는다.
3. 초점과 복귀 실험은 종료 후의 대조다. 회차 원본에 이 수리를 덮지 않는다. 직전 작업 관련 가설의 대조를 마쳤다. 새 의뢰에서도 저장이 중요한 경우 실제 파일과 저장 직전 화면을 대조한다.
4. 위 첫 방문 확인을 재개할 때 초기본은 `work/continuity/walk/edition1`, 모임 둘을 노출한 중간본은 `edition2`, 검증한 최종본은 커밋 `a96dd15`의 `research/identity/shelf/`다. `work/continuity/main/walk.mjs`는 초기본에 연결돼 있다. 이전 답·화면·배정을 덮어쓰지 않는다. 로컬 작업 자료는 Git 배포물에 포함하지 않았다.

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
