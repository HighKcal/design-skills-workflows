# 앱 디자인 연구 인수인계

2026-12-30 11:14 UTC · `app/` · [일곱 번째 후보](draft/design-app-flows/SKILL.md) `746191d781f15c203ada5a0fb783f5918a70a2931c5f2ccbf90cb613b2b80bc5`. [장날](runs/0013/result.md)과 [막간](runs/0014/result.md) 모두 `closed / hold`.

[0011](runs/0011/result.md)과 [0012](runs/0012/result.md)는 여섯 번째 후보를 비교했고 모두 `closed / hold`다. 기준은 여전히 스킬 미사용이다. 옛 후보는 `runs/0012/frozen/draft`에 보존했다. 원격에서 관객 창 복구 `232e57c`, 햇조각 `1a351b0`, 새 후보와 두 의뢰 계획 `99b3833`까지 확인했다. 실사용자와 자동 호출은 미확인이다.

## 다음 실행

루트 AGENTS.md, 담당 변경과 두 diff, [지시문 v2.29](App_Design_Workflow.txt)를 확인한다. 작업 디렉터리는 `app/`, 도구는 [환경 안내](research/README.md)를 따른다.

새벽 우유 `.local/dawn-study/v23.html`의 계획 변경과 담기 취소를 섞어 되돌린 뒤 실제 가방 6종을 확인한다. `bash research/env.sh node .local/dawn-study/bagset.mjs "bag23-$(date +%s)" v23`에서 담기와 편집 순서 재현. 새 파일명으로 좁은 화면, 키보드와 터치 뒤 바뀐 명령을 점검하고 예제·테스트·연구 노트를 선별한다. 0014 뒤의 별도 제작이며 새 스킬 비교는 아직 시작하지 않았다.

```bash
python3 -B lab.py status
python3 -B -m research.checkpoint --frozen 0014
python3 -B -m research.archive 0014
python3 -B -m unittest tests.test_checkpoint
```

## 새벽 우유와 별도 연구

- 원격 `8f248f6` 확인. [두 가지 우유의 근거](research/evidence.md#36-멸균우유-한-팩과-같은-크기의-다른-우유)는 실제 사용 후기와 제작자 설명. 아래 검토는 AI다. `.local/dawn-study/readers.md`에 배정과 한계, `.local/rejoin-30/`에 각 출력이 있다.
- `dCont11b,dCont11c` 인계 네 경로 12탭과 담은 수 일치, 한 명의 가방 직전 두 장은 요약 글자 가장자리 색 차이로 엄격한 일치 실패. 여섯 AI 모두 한 줄 선택. `.local/dawn-receipt`의 `silver-hush,maple-pond`는 미담기와 수량 차이를 나눈 v16 가방 선호. `.local/dawn-gate`의 `peach-nest,teal-birch`는 마지막 한 팩만 뺄 때 바로 보이는 담기 취소 v17 선호. `dGate1719.out` 4경로 18탭. `area18.out`은 마지막 품목을 누르고 다시 같은 자리를 누르면 새 창에서 전부 빠진 8건을 담고 있다.
- `.local/breeze-lily/notes.md`. v19부터 `off,through,order`로 가린 초점, 누른 채 Esc와 손 뗌, 터치 직후 역순 Tab을 추적. v22에서 Chromium의 잘못된 담기를 막았고 두 엔진의 역순 Tab 8경로는 3팩을 저장했다. WebKit은 멈춘 손 뗌 대조군도 클릭이 없어 미판정. v23은 별도 되돌리기 단추, `reflow23.out`에서 폭·글자 크기별 165조건씩 겹침 신호 없음. `bag23` 그림과 6종별 합계는 별도 대조한다.

- [웹 검토](research/web-play.md#같은-그림만-본-두-안과-바뀐-선택) `.local/dawn-study/proof-web.mjs`와 `.local/rejoin-30/wfOrig2.out`에서 같은 화면·선택 교체·대기뿐인 안의 오류 재현. `wfAct2.out` 11개, `wfPy3.log` 212개 통과. 0013의 11·22·12·21 우세는 미확인·B·B·B 유지. 옛 기록은 `sealed: false`.
- `.local/dawn-study/{readers.md,read320.mjs,issue.mjs,recreate.mjs}`. v11 A 한 줄 B 두 열. `.local/{rain-maple,fern-cabin}`은 반대 순서 정지 첫인상 각각 A 선호. 후속 320 두 열만 딸기 요거트 그림이 보여 단서. `dread11.out` 첫 손 4건 Chromium 확인, WebKit 밀기 미재현. `.local/dawn-routine, dawn-continued`의 처음은 `bal11`과 상태·화면 일치. `.local/{pollen-lime,violet-clay}`의 일상 담기 첫 사용 두 순서 모두 A 선호, 양쪽 세 번. `dRoutine11.out` 4경로 12탭 재생. `.local/{hedge-teal,sunny-iris}`는 인계 뒤 두 품목을 맞추는 별도 배정. 모두 AI 검토.
- [Qt 세 줄과 날짜 왕복](research/qml-names.md). `bash research/env.sh qt -m research.cases.qml_names` 17개 두 차례 일치. 원격 `34779bc` 확인. `.local/rejoin-30/qNames01.out`. `.local/{qnames30,lyric-wasp,interval-desk}`에 원인 분리와 0014 최초 제출 여섯 편의 경고. 후보 개선으로 세지 않는다.
- 새벽 우유 `.local/dawn-study/{plan,explore,variants}.md`와 `v11.html, v11s.html`. 수량 끝의 키보드 초점과 같은 용량의 이웃 사이에서 편집을 닫을 때의 가림 수정. `keys11, bal11, scale11, impact11, retouch11`에서 8개 키보드, 합계만 같은 주문 24개, 확대 등 28조건, 192경로와 가림 복귀 45건을 확인했다. WebKit의 밀기, 실기기와 보조기기 미확인. `readers.md`로 비교를 먼저 정했다.
- 다음 제작 가설에 관한 독립 조사 `.local/{basil-sky,moss-rose,harbor-ivy}/notes.md`. Apple 동영상 연속 건너뛰기, VS Code 탭 닫기와 파일 단축키, 검토 반론. 실사용자 글과 개발자 설명을 구분하고 원문과 대조한다. 다음 비교 전에 공동 조언을 새 작업자가 이미 봤는지 확인한다.

## 최근 결정과 보존 위치

- [막간 후속 제작](examples/makgan/README.md)과 [검증](research/makgan.md)을 원격 `fba8477`에서 확인했다. Linux Qt 6.12.1. `bash research/env.sh qt -m unittest tests.qt_makgan_test`는 offscreen과 별도 X11에서 14개. `.local/rejoin-30/{mPy22Full,mQt22Full}.log` Python 212, Qt 72개 통과. `.local/paper-calls/{plan,approach,size,mixed}.md`에 단계별 설계. `a22/Main.qml`이 최종 사본이다. 후속 제작으로 0014 판정을 바꾸지 않았다.
- [0014 막간](runs/0014/result.md) `cbcb37b`. A 미사용, B 일곱 번째. 인계와 통화 결과는 여섯 편 모두 맞았다. 제작자에게 노출된 공통 조언과 가설이 겹쳤다. [맥락 확인 절차](research/context.md) `1caaae1`를 새 배정에 쓴다. `.local/interval-desk/{cast.json,reviewers.json,recheck.py,judge.py}`.
- [0013 장날](runs/0013/result.md) `e9aec34`. 여섯 편 144경로, 실제 예측 24개와 24경로 140회 재현. 두 번의 의뢰에 걸쳐 우세가 반복되지 않았다. `.local/market-desk/{cast.json,readers.json,maker.template}`. [사전 계획](research/iterations.md#일곱-번째-후보)을 보존했다.
- [햇조각](research/haetjogak.md) gF와 최종 gI는 각각 따로 검사했다. 이전 중단 당시 서쪽 주문은 미판정이다. `.local/rejoin-30/before.md`에 중단 인수인계. [한 칸의 도시](research/han-kan.md)의 관객 창 소실은 F5로 송출을 넘기지 않고 F6로 마지막 송출을 복구한다. 실물 영사기는 미검증이다.
- [fba8477 시점의 인수인계](https://github.com/HighKcal/design-skills-workflows/blob/fba8477ab52001007f87eac350d8853f44fca68d/app/NEXT.md)에 이전 회차·추가 제작의 실행 경로, 원시 결과 위치와 미확인 항목이 있다.
