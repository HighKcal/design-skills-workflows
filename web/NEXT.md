# 웹 디자인 연구 인수인계

2026-12-27 11:43 UTC. web/ 전담. **0003 making.** 두 번 모두 채택하지 않아 seed와 배포본이 없다. 재개 시 루트에서 web/의 Git 상태와 인덱스를 따로 확인하고 web/에서 `python3 lab.py status`와 `./with-env python3 -m research.history`를 실행한다. 이미 실행 중인 작업을 중복 시작하지 않는다.

## 확정한 결정과 근거

- [W1](runs/0001/results.md) d691f3c. 새 사이트의 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀 문제를 진단했다.
- [W2](runs/0002/results.md) c61d25a 원격 확인, 사전 등록 d7384fe. 기존 제품에서 사용 흐름은 후보가 네 쌍 모두 다수였다. 두 제품의 첫 비교에서 통일성 열세, 첫 웹진 037 소개와 건물 정보 겹침으로 유지했다. 원본과 검토 14건을 봉인했다. [재검사](runs/0002/checks/README.md)에 조작 120경로, 키보드 288경로, [겹침 수리](research/grid-repair.md) 등 후속 진단이 있다.
- AI 제작과 독립 AI 검토다. [설명문 분류](research/routing/README.md)와 명시적 제공의 결과만 있다. 실제 사람의 선호, 자동 호출, 실기기와 화면 낭독기 발화는 미확인이다. 개인 의견은 저장·전송하지 않는다.

## 이어서 할 일

1. 두 회차 이력과 [재현](research/README.md) 3개 테스트를 확인했다. W2는 work/replays/0002-b5nygd8w/에서 4쌍을 열 수 있다. 다른 환경은 `./with-env python3 -m research.replay 0002`로 새 렌더링한다. [갤러리](gallery/index.html)에 W2의 원제품과 양쪽 구현 및 반복 선택을 추가했다. 세 엔진에서 링크, 초점과 실제 사용 경로, 확대 모의까지 갤러리 9검사 통과. 76d328c 원격 확인. 이후 병렬 검사에서 찾은 크기 갱신 오류를 고치고 창 너비 연속 변경 153건을 추가 확인했다.
2. [독자의 이해](research/education.md)와 [직접 확인한 인터랙션](research/interaction.md), [잘못된 그림 대조](research/diagrams/README.md)를 바탕으로 화면에서 근거를 찾는 판단을 시험한다. 새 과제는 별도 편집자가 work/0003/reader와 operator에 준비했다. 자료를 열기 전 draft/web-craft/SKILL.md에 W3의 본문을 작성했다. 라벨 도구와 방법까지 확정했다. work/creative/rebuttal/note.md의 반례도 검토한다. 새 요청에 대한 호출 여부와 적용 효과는 별도로 기록한다.
3. 다음 장기 주제인 [사진의 역할](research/photo-direction.md)은 work/art/readers와 practice의 독립 조사 두 건을 원문과 Chromium에서 교차 검증했다. 페이지에서 차이와 동작을 구별하는지, 폭이 같은 긴 창과 짧은 창, 사진 변경과 상위 잘림을 시험한다. 다른 실험의 참고자료와 정답을 제작자·검토자에게 섞어 주지 않는다.

## W3 제작 중

- [설명문 판별](research/routing/README.md)에서 일반 사진 목록까지 적용한 오판을 확인했다. 첫 문장에 수치나 관계를 그림으로 읽는 작업이라는 조건을 명시하고 새 요청 16개를 별도 두 명에게 맡겼다. 각각 기대 분류와 일치했다. 실제 호출 미확인.
- [독립 그림 판독](research/diagrams/reading.md)에서 새 AI 두 명이 18개씩 읽었다. 온전한 표현 8개의 해석과 심어 둔 결함 10개의 단서가 모두 맞았다. 실제 검토에서는 요약을 가리지 않고 그림 자체를 어떻게 읽었는지 별도로 적게 한다.
- [그림 판독과 설명문 변경](research/diagrams/reading.md) 4abb32e 원격 확인. work/0003/labels-probe와 labels-retake의 독립 반례를 bench/label-bounds.mjs와 label-paint.mjs로 정리했다. 세 브라우저 63조건에서 수정 뒤 오판이 없었다. bench/labels.test.mjs도 3건 통과했다.
- [사전 등록](research/REGISTRY.md)한 W3 지침과 도구를 유지했다. 선확정 커밋 7fc9b77 이후 편집자 과제를 열고 제작용 입력과 검토용 질문을 분리했다. bench의 사전 대조 13건 통과. 11:18 UTC에 lab.py begin으로 입력을 동결했다. 복사 검사 45abab7과 갤러리 수정 803ccbf 원격 확인. Node 72건과 Python 이력 검사 2건이 통과했다.
- 등록 4f649a4, 파일 열기 260b9a9, 양쪽 장면 누락 검사 3839d08, SVG 픽셀 범위 a0c562c, 사진 사례 6dce854 원격 확인. 8명에게 독립 배정했다. 목록은 runs/0003/making.md와 work/0003/main/makers.json이다. 6명 원본 4개씩 바이트 대조 및 첫 화면 네 장씩 확인. 남은 작업자는 dune과 mint다. 제출 후 work/0003/main/collect.py로 원본을 보존한다.
- theatre1은 좌우 키 보정 후 60경로, fair1은 72경로로 세 엔진을 확인했다. 첫 기사 Firefox의 SVG 경계 오류는 32장면에서 실제 순위·동률 일치. 첫 편성 도구 양쪽은 각각 48조건과 유효 복사문 180개를 대조했다. 첫 두 쌍은 조작 3장면씩도 확인했다. work/0003/main의 observations.md와 incidents.md에 판정 전 관찰, maker-notes.md에 자체 점검 요약을 모으고 있다.
- 다음은 남은 두 쌍의 세 엔진 확인, 확대·그림 재현, 장면 일치 점검이다. 그 후에만 pair를 실행한다. 검토 배정은 work/0003/main/review-plan.json, 사본 생성은 deliver.py다. 판정 전까지 제작본과 매핑을 독립 검토자에게 전달하지 않는다. 개인 피드백은 없으며 현재 W3 판정은 미정이다.
