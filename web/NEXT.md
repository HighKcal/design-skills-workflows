# 웹 디자인 연구 인수인계

2026-12-27 12:05 UTC. web/ 전담. **0003 reviewing.** 두 번 모두 채택하지 않아 seed와 배포본이 없다. 재개 시 루트에서 web/의 Git 상태와 인덱스를 따로 확인하고 web/에서 `python3 lab.py status`와 `./with-env python3 -m research.history`를 실행한다. 이미 실행 중인 작업을 중복 시작하지 않는다.

## 확정한 결정과 근거

- [W1](runs/0001/results.md) d691f3c. 새 사이트의 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀 문제를 진단했다.
- [W2](runs/0002/results.md) c61d25a 원격 확인, 사전 등록 d7384fe. 기존 제품에서 사용 흐름은 후보가 네 쌍 모두 다수였다. 두 제품의 첫 비교에서 통일성 열세, 첫 웹진 037 소개와 건물 정보 겹침으로 유지했다. 원본과 검토 14건을 봉인했다. [재검사](runs/0002/checks/README.md)에 조작 120경로, 키보드 288경로, [겹침 수리](research/grid-repair.md) 등 후속 진단이 있다.
- AI 제작과 독립 AI 검토다. [설명문 분류](research/routing/README.md)와 명시적 제공의 결과만 있다. 실제 사람의 선호, 자동 호출, 실기기와 화면 낭독기 발화는 미확인이다. 개인 의견은 저장·전송하지 않는다.

## 이어서 할 일

1. 두 회차 이력과 [재현](research/README.md) 3개 테스트를 확인했다. W2는 work/replays/0002-b5nygd8w/에서 4쌍을 열 수 있다. 다른 환경은 `./with-env python3 -m research.replay 0002`로 새 렌더링한다. [갤러리](gallery/index.html)에 W2의 원제품과 양쪽 구현 및 반복 선택을 추가했다. 세 엔진에서 링크, 초점과 실제 사용 경로, 확대 모의까지 갤러리 9검사 통과. 76d328c 원격 확인. 이후 병렬 검사에서 찾은 크기 갱신 오류를 고치고 창 너비 연속 변경 153건을 추가 확인했다.
2. [독자의 이해](research/education.md)와 [직접 확인한 인터랙션](research/interaction.md), [잘못된 그림 대조](research/diagrams/README.md)를 바탕으로 화면에서 근거를 찾는 판단을 시험한다. 새 과제는 별도 편집자가 work/0003/reader와 operator에 준비했다. 자료를 열기 전 draft/web-craft/SKILL.md에 W3의 본문을 작성했다. 라벨 도구와 방법까지 확정했다. work/creative/rebuttal/note.md의 반례도 검토한다. 새 요청에 대한 호출 여부와 적용 효과는 별도로 기록한다.
3. 다음 장기 주제인 [사진의 역할](research/photo-direction.md)은 work/art/readers와 practice의 독립 조사 두 건을 원문과 Chromium에서 교차 검증했다. 페이지에서 차이와 동작을 구별하는지, 폭이 같은 긴 창과 짧은 창, 사진 변경과 상위 잘림을 시험한다. 다른 실험의 참고자료와 정답을 제작자·검토자에게 섞어 주지 않는다.

## W3 독립 검토 중

- [설명문 판별](research/routing/README.md)에서 일반 사진 목록까지 적용한 오판을 확인했다. 첫 문장에 수치나 관계를 그림으로 읽는 작업이라는 조건을 명시하고 새 요청 16개를 별도 두 명에게 맡겼다. 각각 기대 분류와 일치했다. 실제 호출 미확인.
- [독립 그림 판독](research/diagrams/reading.md)에서 새 AI 두 명이 18개씩 읽었다. 온전한 표현 8개의 해석과 심어 둔 결함 10개의 단서가 모두 맞았다. 실제 검토에서는 요약을 가리지 않고 그림 자체를 어떻게 읽었는지 별도로 적게 한다.
- [그림 판독과 설명문 변경](research/diagrams/reading.md) 4abb32e 원격 확인. work/0003/labels-probe와 labels-retake의 독립 반례를 bench/label-bounds.mjs와 label-paint.mjs로 정리했다. 세 브라우저 63조건에서 수정 뒤 오판이 없었다. bench/labels.test.mjs도 3건 통과했다.
- [사전 등록](research/REGISTRY.md)한 W3 지침과 도구를 유지했다. 선확정 커밋 7fc9b77 이후 편집자 과제를 열고 제작용 입력과 검토용 질문을 분리했다. bench의 사전 대조 13건 통과. 11:18 UTC에 lab.py begin으로 입력을 동결했다. 복사 검사 45abab7과 갤러리 수정 803ccbf 원격 확인. Node 72건과 Python 이력 검사 2건이 통과했다.
- 등록 4f649a4, 파일 열기 260b9a9, 양쪽 장면 누락 검사 3839d08, SVG 픽셀 범위 a0c562c, 사진 사례 6dce854 원격 확인. 8명에게 독립 배정했다. 목록은 runs/0003/making.md와 work/0003/main/makers.json이다. 제작자 8명의 원본을 건드리지 않고 4개씩 모두 대조해 서명이 일치했다. work/0003/main/observations.md와 incidents.md에 탐색과 진단을 기록했다.
- 총괄의 브라우저 확인 264경로와 상태 1,320건을 완료했다. work/0003/main/report.jsonl에 8개 결과가 있다. 편성 도구 4종 각 3개 엔진의 48조건, 유효 복사문 180개와 합계가 같은 다른 두 조건을 대조했다. 별도 확대에서 theatre2 기준 거리 단추가 겹쳤고 fair2 후보에서 마우스를 올린 행 대비가 낮았다. 진단을 이어 간다. 사용자 응답과 자동 호출은 확인하지 않았다.
- 화면 28쌍의 이름·크기·메타데이터와 조작 장면을 대조한 뒤 11:54에 pair를 한 번 실행했다. work/0003/main/review-plan.json과 assignment-*.md로 16명에게 첫 너비와 순서를 교차 배정하고 기술 검토 2명을 추가했다. deliver.py로 사본을 대조했다. 새 대화에서 각자 배정만 읽는다. tx·fx·t1x1부터 3명씩 독립 검토를 진행한다. 같은 검토가 진행 중인지 먼저 확인한다.
- 다음은 작업자별 work/0003/<배정>/judgment.md와 세 질문의 근거·선택을 익명 표기로 모으고 기술 관찰을 재현하는 일이다. runs/0003/review.md에 기록을 마치기 전에 reveal을 실행하거나 배정을 열지 않는다. 아직 채택 판정 전이다.

### 추가 확인

- 장면 검사 59dfc3a와 픽셀 검사 d92a5ba 원격 확인. 네 기사에서 3엔진·4폭·4거리 총 192장면의 인형 윤곽을 측정했다. 질감 재합성으로 어긋난 원시 경계도 함께 남겼다. work/0003/main/ink-report.jsonl에 원시·여러 강도별 차이가 있다.
- 시각 검토 7명의 세 질문과 투표를 work/0003/main/assess.json에 원문 해시와 함께 기록했다. tx와 fx도 완료했다. 다음 배정은 review-plan.json에서 진행 중인 f2x2, t1x3, f1x3 뒤의 t2x3부터다. 검토별 최종 보고를 받은 뒤 기록하고 이전 배정을 중복 실행하지 않는다.
- 기술 검토에서 발견한 복귀 후 모순을 여덟 안 모두 직접 재현했다. Chromium의 이탈 후 복귀에서 기사 한 안과 편성 도구 네 안이 선택과 결과 또는 복사가 달라졌다. work/0003/main/tech.md와 technical.json은 공개 전 기술 판독이다. 조작의 일반 경로와 구분해 두 판독을 함께 검산한다. 원본에 손대지 않고 별도 진단 사본에서 pageshow 때 화면을 다시 그리는 실험을 병행한다.
