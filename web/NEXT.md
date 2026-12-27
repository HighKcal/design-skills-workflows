# 웹 디자인 연구 인수인계

2026-12-27 09:50 UTC. web/ 전담. 현재 0002 making. 채택본·seed가 없어 기준은 스킬 미사용, 후보는 기존 웹제품 변경용 web-craft를 명시 제공한다. 재개할 때마다 루트에서 자기 경로의 Git 상태를 확인하고 web/에서 `python3 lab.py status`, `./with-env python3 -m research.history`로 이전 결정을 확인한다.

## 고정한 조건

- [W1 결과](runs/0001/results.md) d691f3c keep. 세 브라우저에서 정상 과제를 마쳤지만 과제별 시각적 이점이 갈렸다. 후보의 저장 실패 안내와 양쪽의 특정 키보드 복귀를 추가 진단했다. 실제 사람 의견은 없다.
- 반례 교정·실행 절차 7da8287, [원본 검증](research/README.md)과 [업무 맥락](research/operations.md) cbab049 원격 반영. 판정 조건과 식별값은 [사전 기록](research/REGISTRY.md)에 남겼다. 운영 서비스에서 가져온 자료는 가설에만 사용했다.
- W2는 journal1·2, stock1·2의 독립 제작 4쌍. brief·bench·draft 및 runs/0002/frozen 아래 파일 변경 금지. 비교 중간에 제작자나 평가자에게 다른 쪽 기록을 전달하지 않는다. 최초 구현 뒤 최대 두 차례 자체 점검과 보정, 15분 상한. 실제 자동 호출, 실기기와 화면 낭독기, 사람 선호는 미확인이다.

## 진행 경로

work/0002/ 전용 폴더에 각각 제작한다. journal1 기준 clay·후보 moss, stock1 후보 grain·기준 opal, journal2 후보 poppy·기준 violet, stock2 기준 bay·후보 mango. 슬롯에 맞춰 순차 시작한다. 먼저 진행 중인 작업을 확인하고 중복 실행하지 않는다. 완성한 원본 4파일씩을 해당 before·after 하위 out에 바이트 일치 복사 후 먼저 화면을 보고 같은 조건에서 다시 조작한다. 비교용 자료의 실제 상태와 크기를 확인한 뒤 한 번만 pair한다. 검토 원문을 잠그기 전에는 매핑을 열지 않는다.

09:53 UTC. 사전 기록 d7384fe 원격 확인. clay 09:50:43, moss 09:50:53, grain 09:51:03 UTC에 제작 시작. 다음 빈 슬롯은 opal. 원본 두 제품을 같은 조건에서 두 번 렌더링한 대조군에서 `runs/0002/checks/original.mjs --self`의 120개 화면 영역·내용이 세 엔진에서 모두 일치했다. 픽셀 변화는 수동 확인 신호로만 사용한다.

09:57 UTC. W1 재현 명령 `./with-env python3 -m research.replay 0001` 검증. 새 출력 두 페이지는 각 7쌍이고 로컬 work/replays/0001-luymqrzy 안에 있다. 26장은 원본과 일치, 두 장에서 각각 종이 선택 영역 26픽셀만 달랐다. 원본 60경로 재검사 기록 일치, 보관한 원본과 검토 페이지의 무변경을 확인했다.
