# 앱 디자인 연구 인수인계

2026-12-30 11:40 UTC · `app/` · [일곱 번째 후보](draft/design-app-flows/SKILL.md) `746191d781f15c203ada5a0fb783f5918a70a2931c5f2ccbf90cb613b2b80bc5`. [장날](runs/0013/result.md)과 [막간](runs/0014/result.md) 모두 `closed / hold`.

[0011](runs/0011/result.md)과 [0012](runs/0012/result.md)는 여섯 번째 후보를 비교했고 모두 `closed / hold`다. 기준은 여전히 스킬 미사용이다. 옛 후보는 `runs/0012/frozen/draft`에 보존했다. 원격에서 관객 창 복구 `232e57c`, 햇조각 `1a351b0`, 새 후보와 두 의뢰 계획 `99b3833`까지 확인했다. 실사용자와 자동 호출은 미확인이다.

## 다음 실행

루트 AGENTS.md, 담당 변경과 두 diff, [지시문 v2.30](App_Design_Workflow.txt)를 확인한다. 작업 디렉터리는 `app/`, 도구는 [환경 안내](research/README.md)를 따른다.

첫 과제는 그림전 개표, 둘째는 가로 책갈피의 달과 전차를 따로 움직이는 편집기다. 아직 의뢰·벤치마크·후보를 동결하지 않았다. `cat .local/bay-lantern/notes.md`를 읽고 순위·개수 변화와 누르던 범위의 위치를 교차하는 검증 예제를 먼저 만든다. `.local/orange-foil/`에 둘째 과제의 독립 그림 원본을 제작 중이다. 납품 전까지 새로 배정하지 않는다. 두 과제의 비교 조건을 함께 정한 뒤에만 0015를 시작한다.

```bash
python3 -B lab.py status
python3 -B -m research.checkpoint --frozen 0014
python3 -B -m research.archive 0014
python3 -B -m unittest tests.test_checkpoint
```

## 새 후보 준비와 별도 연구

- [같은 자리에서 한 일](research/evidence.md#37-연달아-눌렀을-때-바뀌어야-하는-것), 이어지는 38·39절. `.local/{paper-fawn,wheat-lemon,bay-lantern}/notes.md`의 집계·편집 조사와 대조 설계 반론을 확인했다. 7에서도 같은 위치·정상 연속 입력·다른 대상은 이미 본다. 순서 또는 명령 수가 갈리는 두 상태와 같은 조작부의 안쪽 여러 점을 함께 확인하는 것만 추가한다. 0014에 동결한 후보로도 같은 새 의뢰를 제작해 직접 비교하고 미사용 기준을 유지한다.
- [새벽 우유](examples/dawn-milk/README.md)와 연구 절차 v2.30 원격 `7cf8243` 확인. [설계와 검증](research/dawn-milk/README.md). 원격 `dac5c58`의 사용기, 아래 검토는 AI다. `bash research/env.sh node --test tests/dawn-milk.test.mjs` 22개, `.local/rejoin-30/{milkPublic31,mFullNode31}.out`에 전용과 전체 Node 331개, `mFullPy31.log` Python 212개 통과. `.local/dawn-study/v31.html`이 공개본과 같다. `{equalBatch,offBatch,reflowBatch}31.out`은 각기 가방·가로 전환, 누른 채 다른 조작, 확대와 같은 자리 확인. 멈춘 손 떼기는 WebKit에서 대조군도 클릭이 없어 미판정이다. 실기기와 보조기기도 미확인.
- `.local/dawn-study/{plan,explore,variants,readers,balance-plan,land-plan}.md`에 선택 전 조건. v11 두 배치의 정지, 일상과 인계 검토는 각각 반대 순서 두 명. 일상과 인계 8경로 24탭의 수량이 맞았다. `dCont11.log`의 한 명은 가방 직전 요약 글자의 색 차이로 엄격 대조 실패. `dCont11b,dCont11c`에서 입력과 결과만 재확인했다. `.local/dawn-receipt` 가방 분류, `.local/dawn-gate`에서 안쪽에 숨긴 전부 빼기 6·8번과 보이는 취소 2·2번. `dGate1719.out`에 재생 18탭. `.local/{breeze-lily,jade-bay}/notes.md`에서 각각 v19와 v27 검토. `duet23,duet24`, `landed2830`에 같은 줄과 다른 줄을 되돌릴 때, 가로로 돌린 뒤 상품명과 수량을 함께 볼 때의 변경 전후가 있다.
- 다음 후보의 독립 조사 `.local/{basil-sky,moss-rose,harbor-ivy}/notes.md`. Apple 동영상 연속 건너뛰기, VS Code 탭 닫기와 파일 단축키, 검토 반론. 새 배정 때는 과제와 구체적 가설이 이미 보였는지 먼저 확인한다.
- [웹 검토](research/web-play.md#같은-그림만-본-두-안과-바뀐-선택) `.local/dawn-study/proof-web.mjs`와 `.local/rejoin-30/wfOrig2.out`에서 같은 화면·선택 교체·대기뿐인 안의 오류 재현. `wfAct2.out` 11개, `wfPy3.log` 212개 통과. 0013의 11·22·12·21 우세는 미확인·B·B·B 유지. 옛 기록은 `sealed: false`.
- [Qt 세 줄과 날짜 왕복](research/qml-names.md). `bash research/env.sh qt -m research.cases.qml_names` 17개 두 차례 일치. 원격 `34779bc` 확인. `.local/rejoin-30/qNames01.out`. `.local/{qnames30,lyric-wasp,interval-desk}`에 원인 분리와 0014 최초 제출 여섯 편의 경고. 후보 개선으로 세지 않는다.

## 최근 결정과 보존 위치

- [막간 후속 제작](examples/makgan/README.md)과 [검증](research/makgan.md)을 원격 `fba8477`에서 확인했다. Linux Qt 6.12.1. `bash research/env.sh qt -m unittest tests.qt_makgan_test`는 offscreen과 별도 X11에서 14개. `.local/rejoin-30/{mPy22Full,mQt22Full}.log` Python 212, Qt 72개 통과. `.local/paper-calls/{plan,approach,size,mixed}.md`에 단계별 설계. `a22/Main.qml`이 최종 사본이다. 후속 제작으로 0014 판정을 바꾸지 않았다.
- [0014 막간](runs/0014/result.md) `cbcb37b`. A 미사용, B 일곱 번째. 인계와 통화 결과는 여섯 편 모두 맞았다. 제작자에게 노출된 공통 조언과 가설이 겹쳤다. [맥락 확인 절차](research/context.md) `1caaae1`를 새 배정에 쓴다. `.local/interval-desk/{cast.json,reviewers.json,recheck.py,judge.py}`.
- [0013 장날](runs/0013/result.md) `e9aec34`. 여섯 편 144경로, 실제 예측 24개와 24경로 140회 재현. 두 번의 의뢰에 걸쳐 우세가 반복되지 않았다. `.local/market-desk/{cast.json,readers.json,maker.template}`. [사전 계획](research/iterations.md#일곱-번째-후보)을 보존했다.
- [햇조각](research/haetjogak.md) gF와 최종 gI는 각각 따로 검사했다. 이전 중단 당시 서쪽 주문은 미판정이다. `.local/rejoin-30/before.md`에 중단 인수인계. [한 칸의 도시](research/han-kan.md)의 관객 창 소실은 F5로 송출을 넘기지 않고 F6로 마지막 송출을 복구한다. 실물 영사기는 미검증이다.
- [fba8477 시점의 인수인계](https://github.com/HighKcal/design-skills-workflows/blob/fba8477ab52001007f87eac350d8853f44fca68d/app/NEXT.md)에 이전 회차·추가 제작의 실행 경로, 원시 결과 위치와 미확인 항목이 있다.
