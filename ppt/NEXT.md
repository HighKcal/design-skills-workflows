# PPT 연구 인수인계

작업 범위는 `ppt/`다. 재개 시 루트 AGENTS.md와 PPT_Design_Workflow.txt를 읽고 담당 변경·마지막 회차의 실제 파일·`python3 lab.py status`를 대조한다. 다른 담당자의 파일은 건드리지 않는다. 연구 절차와 제작용 스킬을 구분한다.

## 첫 공과 1열 1번 제작 · 0047 종료 · 배포본 0002

[네 짝의 결론](runs/0047/decision.md#네-짝의-결론) · [비교 규칙](research/aloud.md) · [채택본](exports/0002/SKILL.md) · [작품 목록](gallery/README.md)

[첫 공](runs/0045/decision.md)의 독립 예제 제작 중이다. [여섯 장 의뢰](research/series14/rally/brief/request.md)의 시안과 별도 무대 두 안을 `.work/rally/`에서 진행한다. 기획은 `plan.md`와 독립 작가의 `guest.md`, 글자 연출은 `guesttype/`과 총괄의 `torque`, `cycle`, `split` 등에서 시작했다. 이 기기에서 다음처럼 새로운 경로에 다시 만든다.

```bash
source tools/runtime.sh
export FONTCONFIG_FILE="$PWD/.work/listen/fonts.conf"
"$RUNTIME_NODE" .work/rally/firstseat.mjs .work/rally/check-seat seat
python3 tools/rehearse.py .work/rally/check-seat/out/deck.pptx --rates 3.5 4 4.5
```

45초짜리 `twist`와 `hops`는 같은 조건으로 실제 내보냈다. `screen/` 네 건에서 독창성은 모두 튀는 공, 진행 조건 공개 후에는 다 한 줄을 골랐다. 세 글자가 한 박자로 묶이는 한계를 보고 글자 사이를 다시 조정한 `sweep`과 `low`의 `order/` 관람을 마저 확인한다. 73초 `firstseat`는 첫 내보내기와 리허설 계산까지다. `art/`에는 선수의 시선과 객석이 만나는 추가 사진을 만든다. 편집 사본, 실제 렌더와 저작 화면 대조, 세 작품의 선택·재현과 공개본 제작이 남아 있다.

관객이 사건을 어느 자리에서 바라보게 할지 별도 조사 중이다. `.work/eye/{phone,ms,stage,public,production,pit}.md`에 독립 조사 초안이 있다. 직접 원문을 대조하고 반례를 보아야 한다. 기존 사례는 판단 근거로 쓰고 새 검증 과제와 섞지 않는다. 새로운 가설과 벤치마크는 아직 정하지 않았다.

```bash
source tools/runtime.sh
python3 lab.py status
python3 tools/audit_run.py 0047
```

열린 비교는 없다. `brief/`와 `draft/`는 0047의 의뢰와 보류안이다. 이를 새 판으로 배포하거나 동일한 회차를 시작하지 않는다. 동결본은 그대로 둔다. 차기 후보는 [0002](runs/0002/frozen/draft/SKILL.md)에서 출발하며 이번 실험을 준비할 때는 근거와 과제를 먼저 분리한다.

실제 관객의 선호, PowerPoint에서의 상영과 화면 읽기 프로그램의 동작은 따로 확인하기 전까지 미확인이다.


## 환경과 진행 기록

- 시작점은 `b2421c1`. 시작 시 기존 변경과 별도 자동화 기록 없음. `source tools/runtime.sh`로 전용 캐시와 임시 폴더를 사용한다. Ubuntu 26.04.1, 번들 Node 24.22.3, Artifact Tool 2.8.194, Python 3.12.14, LibreOfficeDev 26.8.0.0.alpha0, Poppler 26.05.0과 Noto CJK KR. 시스템 Python으로도 연구 보조 검사를 실행한다. 전역 설치·외부 문서 생성 없음.

- **시각 디자인에 집중한다.** 2026-12-27 11:13 UTC 사용자는 ‘와 디자인 진짜 잘했다’는 반응을 얻을 자료의 직접 제작과 비교·개선에 비중을 훨씬 높여 달라고 했다. 편집·렌더 검증은 필요한 범위에서 실행한다. 예제의 호평 예측은 독립 AI의 판단이다. 실제 청중 선호와 Microsoft PowerPoint에서의 상영은 미확인이다.
- [이전 진행 기록과 커밋 0001~0008](research/history-01-08.md) · [실험 절차](research/protocol.md) · [배포 스킬과 예제](README.md). [첫 채택본](exports/0002/SKILL.md)은 `e983be6`, [설치 ZIP](releases/audience-pptx-0002.zip)은 `ef92f05`. 기준은 `runs/0002/frozen/draft`다. 스킬 자동 선택 효과는 미검증이다.
- [0009~0013과 별도 작품](research/history-09-13.md) · [또각또각](examples/steps/README.md) `85d0148`. 같은 소재로 새로 각색한 작품을 스킬 결과에 소급하지 않는다.
- [0014~0022와 별도 작품](research/history-14-22.md) · [0023~0030과 별도 작품](research/history-23-30.md) · [편집할 파일 찾기](gallery/README.md). 새 공개 파일은 해당 목적의 안내와 전체 목록에 함께 연결한다.
- [0031~0047의 연구와 별도 작품](research/history-31-47.md) · [최근 네 짝의 결론](runs/0047/decision.md#네-짝의-결론) `59f259b`. 14차까지 마쳤다. 배포 스킬은 0002이며 다음 가설도 이 판에서 출발한다.

### [잔향탕 · 열쇠에 새긴 가격은 어느 몫일까](examples/bath/studio.md) · `3570b7d`

2026-12-30. 가상 청음극의 [발표 11장, 한 장 결재안과 세로판 3개](examples/bath/README.md)를 만들었다. 28명의 개별 AI 관람 기록에서 작은 원 전체를 택한 연출과 한 조각에 답을 놓은 회의 선택이 갈렸다. 조각에 이름, 열쇠표에 금액을 두고 결재안에 예매 가정을 명시했다. 다섯 파일 15장 재제작·렌더 일치와 각 한 곳 편집·재개봉, 47만 원 53·54장 분기, 목록 50주제 123개 확인. 전체 재내보내기 시험본에서만 차트의 내장 시트와 그림 설명이 사라졌다. 배포 스킬 0002 보존.

### [첫인사 · 말이 끝난 뒤와 다음 말이 시작될 때](research/greetings/README.md) · `c4b6d8a`

2026-12-30. 독립 화면 여덟 장과 두 번의 사진시 비교에 각각 AI 관람 여덟 건. 한 장만 읽고 글자 크기가 크게 달라도 한 박자씩 두겠다던 답과 시를 읽은 뒤 빈 곳이 넓어지면 더 기다린다는 답이 달랐다. 빈 곳을 맞추자 큰 글자를 오래 불러 시작 박자가 변했다. 9장 33개 글상자 [편집 원본](research/greetings/첫인사.pptx)을 재제작해 저작·재개봉·렌더 일치, 표지 수정과 재개봉을 확인했다. [관찰 절차](research/protocol.md)에 말의 길이와 쉼을 구분하도록 추가했다. 판정과 배포본은 그대로다.

### [한 올 먼저 · 기차보다 먼저 온 인사](examples/mitten/studio.md) · `84887a7`

2026-12-30. [한 켤레, 편지 두 편과 한 장 세 편](examples/mitten/README.md) 완성. 첫인사 독립·전편 16건을 포함해 AI 독해 40건. 장갑 실이 도착한 다음 장에서 어느 소매가 당겨졌는지 되짚었고 ‘살짝이라니까.’로 두 정거장을 단번에 건넜다. 큰 화면용 두 정거장과 보내고 싶은 실은이 갈렸다. 6개 원본 24장의 글상자 42개와 그림 설명 27개, 전체 재제작·렌더 일치와 각 한 곳 문구 편집·재개봉을 확인했다. 전체 재내보내기 시험본에서만 그림 설명이 사라졌다. [목록](gallery/README.md)은 51주제·129개, 한 장 43개다.

### [진행자가 침묵하는 차례](tools/rehearse.py)

2026-12-30. ‘1열 1번’의 첫 11장에 발화가 없는 네 장이 있어 명시적으로 `[진행자 침묵]`과 양의 대기 시간을 함께 적으면 대사 누락과 구분한다. 한국어 137음절과 대기 17초, 총 73초. 관객이 실제로 답한 시간은 미확인이다. 관련 테스트 여섯 건, 전체 101건 통과. 기존 ‘첫 공’ 원고는 68음절, 대기 10초, 총 45초다.
