# 앱 디자인 연구 인수인계

2026-12-30 06:39 UTC · `app/` · 한 칸의 도시 관객 창 복구 검증 완료. 햇조각에서 적용 전후의 범위 표시와 복귀를 확인하는 중.

[0012](runs/0012/result.md)와 [0011](runs/0011/result.md) 모두 `closed / hold`. [현재 제작 후보](draft/design-app-flows/SKILL.md)는 여섯 번째, 지문 `d3352b93a3465846bd7d434bf637fce0223982c89d03723eddd49f69a743fc0b`이다. [채택은 보류](research/iterations.md#두-의뢰를-마친-뒤)해 비교 기준은 여전히 제작 스킬 미사용이다. 자동 호출과 실제 사용자는 미검증이다. `lab.py status`가 가리키는 0012의 후속 진단은 완료했다.

## 현재 작업과 첫 실행

루트 AGENTS.md와 [지시문 v2.24](App_Design_Workflow.txt), 담당 변경과 두 diff를 확인한다. 아래 명령은 `app/` 기준이다. 환경은 [연구 안내](research/README.md)를 따른다.

```bash
python3 -B lab.py status
python3 -B -m research.checkpoint --frozen 0012
python3 -B -m unittest tests.test_checkpoint
cat .local/sea-halo/client.md .local/rejoin-30/{plan,delta-plan}.md
python3 -B -m research.web_record compare .local/agate-cup .local/new-amber .local/new-lake
python3 -B -m research.firstlook compare .local/lavender-bud .local/iris-day
python3 -B -m research.firstlook compare .local/black-fig .local/mint-birch
```

- 중단 당시 인수인계 원문을 `.local/rejoin-30/before.md`에 보존했다. `.local/agate-cup` 서쪽 주문 과제의 `milk-jute`·`fresh-hay`는 미판정이다. 새 검토자 `new-amber`·`new-lake`만 새로 배정해 완료했다. 시안 확대, 남쪽 제외, 서쪽 주문 확인 세 쌍 모두 그림과 체크를 나눈 안을 선호했다. `.local/sea-halo/{optics,use,use2,split}.md` 및 `gCE.html`·`gDE.html`에 근거가 있다. 문구 비교에서는 주문 확인과 시안 확대의 선택이 달랐다.
- `.local/sea-halo/gF.html`은 앞선 gE와 별도로 `.local/rejoin-30/partsF.mjs`와 `ordersF.mjs`로 확인했다. Chromium·WebKit 두 크기의 각 55경로, 총 220경로. `baseF*.out` 및 `sz0,inkF0,paintF*` 보존. `matchF.mjs`의 서로 다른 원주문에서 같은 시안과 같은 범위 문구가 나온다. WebKit 412의 연속 캡처 차이는 `matchF1.mjs`로 따로 확인했다.
- `.local/rejoin-30/gR.html`의 자리별 표시와 `.local/kettle-apricot/index.html`의 확정 버튼 요약을 두 주문에 배정했다. 각자 처음 본 안에서도 모두 변경 부위를 맞혔다. 네 AI 모두 자리별 표시를 골랐다. 실사용자는 미검증이다. 버튼의 변경 수와 완료 후 안내의 선택 수가 다른 현상을 `.local/cedar-maize`와 `.local/perch-oak`에서 발견했다.
- 다음은 gR의 완료 문구와 확대 복귀 초점을 별도 파일에서 고친다. `.local/corn-mill/notes.md`의 여백과 연타, 원주문 두 가지에서 적용·취소와 다음 한 점, 키보드·그림·큰 글자·대비를 직접 확인한다. 실행 가능한 예시와 재현 시험, 연구 근거를 선별해 공개한다. 이후 일상 앱 두 의뢰에서 실제로 달라지는 범위 예측과 결과 확인을 작은 후보로 검토한다. 일반 경로와 중단 후 복귀, 처음 쓴 안과 뒤에 본 안을 따로 기록한다. 새 비교는 아직 시작하지 않았다.

## 관객 창 복구

- [한 칸의 도시](examples/han-kan/README.md)에서 관객 창만 닫고 `F5`를 누르면 송출 기록이 서도윤에서 문가람으로 넘어갔다. `.local/rejoin-30/base.qml`과 `reopen.py`, `.local/loft-coral/notes.md`에 원인과 재현을 보존했다. [후속 결과](research/han-kan.md)에는 복구가 미치는 범위와 첫 화면을 읽지 못한 경우를 기록했다.
- `bash research/env.sh qt -m unittest tests.qt_hankan_test tests.qt_hankan_output_test`. 기존 8개 통과. 새 중단 시험 6종도 Qt offscreen과 격리 X11에서 각각 통과했다. 문구 조합은 합성 입력이다. 실제 영사기와 물리 입력은 미확인이다.

## 앞서 마친 진단

- [작은 그림의 금속선](research/canvas-lines.md)을 검산했다. `.local/sea-halo/lines.md`·`l0…3`에서 첫 시험의 빈 열만 봐서는 차이가 드러나지 않았다. 열별 농도·간격·위치를 나누고 시작점을 바꿨다. 64조건에 그린 448개 측정은 설명을 붙이기 전후 일치했다. `edge1,edge2` 표본과 공개 그림 재현도 확인했다. 관련 시험 3개 통과.
- `web0`의 웹 전체 258/260 통과. [파일 첫 재로드](research/README.md#파일을-다시-열-때-저장값이-사라질-경우)에서 합성 사전 `none`과 상위 단위가 실패했다. Chromium에서 화면은 원래 뜻, 저장값은 비었다. 캔버스 없는 `onlyEdition`에서도 저장 직후 정상인 파일의 29·51번째는 누락됐다. 51번째만 다른 탭에 새 풀이가 있었다. 오프라인 가상 HTTPS는 96/96 정상. 앞선 간헐 실패와 함께 보존한다. 실제 사전 예시의 누락 후 마지막 판 표시와 발행 방지 시험은 두 엔진 모두 통과.
- `46687fc` 원격 반영. `.local/sea-halo/{plan.md,client.md,decide.md}`를 보고 `.local/{fan-mint,lyre-petal}/index.html` 두 흐름을 `sail0`·`sail1`에서 80회 612탭 대조했다. 최종값 일치. 남쪽 시안에서 주문만 보여 주는 경우를 새 색을 고른 시험으로 드러냈다. `python3 -B .local/sea-gauge/check.py`를 검산했다. 이미 같은 색이 있는 55건 중 52건은 지정한 수만큼 달라지지 않는다. 선택 외 속성도 확인한다.
- `.local/sea-halo/g1.html`에서 작은 화면 제목 가림과 크게 볼 때 실제 크기를 고쳤다. `optics.md`의 정지 화면 5쌍에 독립 AI 열 명을 배정했다. `opt1`의 두 큰 그림은 강한 반사, 작은 견본은 약한 반사 선택 일치. `cap1`의 북쪽만 변경은 일치, 세 곳 모두 변경은 엇갈림. 기존 색을 모른다는 지적과 맑은 방울 오독을 확인했다. `g3.html`에서 반사·작은 물방울과 큰 글자 배치를 손봤다. `m0`·`m1` 각 100장면, 가로 넘침 0. 대비 자동 판독 미확인이 있다.
- `.local/{chalk-hat,cardamom-box,cobalt-comb,cassia-loom,flint-sea,birch-oar}/notes.md` 독립 조사 자료의 근거 정리도 남았다.

- 이전 회차, 도구, 예시별 실행 경로와 검증 내역은 [46687fc 시점의 인수인계](https://github.com/HighKcal/design-skills-workflows/blob/46687fc5e17e8f9eeab639efe7434bbc7dba4541/app/NEXT.md)와 [연구 색인](research/README.md)에 있다.
