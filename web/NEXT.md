# 웹 디자인 연구 인수인계

2026-12-27 11:00 UTC. web/ 전담. **0002 closed, keep.** 두 번 모두 채택하지 않아 seed와 배포본이 없다. 재개 시 루트에서 web/의 Git 상태와 인덱스를 따로 확인하고 web/에서 `python3 lab.py status`와 `./with-env python3 -m research.history`를 실행한다. 이미 실행 중인 작업을 중복 시작하지 않는다.

## 확정한 결정과 근거

- [W1](runs/0001/results.md) d691f3c. 새 사이트의 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀 문제를 진단했다.
- [W2](runs/0002/results.md) c61d25a 원격 확인, 사전 등록 d7384fe. 기존 제품에서 사용 흐름은 후보가 네 쌍 모두 다수였다. 두 제품의 첫 비교에서 통일성 열세, 첫 웹진 037 소개와 건물 정보 겹침으로 유지했다. 원본과 검토 14건을 봉인했다. [재검사](runs/0002/checks/README.md)에 조작 120경로, 키보드 288경로, [겹침 수리](research/grid-repair.md) 등 후속 진단이 있다.
- AI 제작과 독립 AI 검토다. [설명문 분류](research/routing/README.md)와 명시적 제공의 결과만 있다. 실제 사람의 선호, 자동 호출, 실기기와 화면 낭독기 발화는 미확인이다. 개인 의견은 저장·전송하지 않는다.

## 이어서 할 일

1. 두 회차 이력과 [재현](research/README.md) 3개 테스트를 확인했다. W2는 work/replays/0002-b5nygd8w/에서 4쌍을 열 수 있다. 다른 환경은 `./with-env python3 -m research.replay 0002`로 새 렌더링한다. [갤러리](gallery/index.html)에 W2의 원제품과 양쪽 구현 및 반복 선택을 추가했다. 세 엔진에서 링크, 초점과 실제 사용 경로, 확대 모의까지 갤러리 9검사 통과.
2. [독자의 이해](research/education.md)와 [직접 확인한 인터랙션](research/interaction.md), [잘못된 그림 대조](research/diagrams/README.md)를 바탕으로 화면에서 근거를 찾는 판단을 시험한다. 새 과제는 별도 편집자가 work/0003/reader와 operator에 준비했다. 자료를 열기 전 draft/web-craft/SKILL.md에 W3의 본문을 작성했다. 라벨 확인 보조 도구와 방법을 작성하고 반례로 교정하기 전까지 과제 내용을 열지 않는다. work/creative/rebuttal/note.md의 반례도 검토한다. 새 요청에 대한 호출 여부와 적용 효과는 별도로 기록한다.
3. 다음 장기 주제인 아트 디렉션은 work/art/readers와 practice에서 독립 조사 중이다. 증거의 원문과 실제 화면을 대조한 후 가설을 구체화한다. 다른 실험의 참고자료와 정답을 제작자·검토자에게 섞어 주지 않는다.
