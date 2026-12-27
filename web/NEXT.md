# 웹 디자인 연구 인수인계

2026-12-27 12:28 UTC. **web/ 전담, 0003 closed, 기존 방식 유지.** 채택본·seed·배포본 없음. 루트에서 web/만 Git 상태와 두 diff를 확인한 다음, web/에서 `python3 lab.py status`와 `./with-env python3 -m research.history`를 대조한다. 같은 회차를 다시 시작하지 않는다.

## 결정과 근거

- [W1](runs/0001/results.md) d691f3c. 새 사이트에서 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀를 진단했다.
- [W2](runs/0002/results.md) c61d25a. 기존 제품의 사용 흐름은 후보가 네 쌍 모두 다수였다. 두 제품의 첫 비교에서 통일성 열세, 첫 웹진 037의 설명과 건물 정보 겹침으로 유지했다. [검사](runs/0002/checks/README.md)에는 조작 120경로와 키보드 288경로, [수리 실험](research/grid-repair.md)이 있다.
- [W3](runs/0003/results.md) 선확정 7fc9b77, 등록 4f649a4, 결과 bb68de2 원격 확인. [그림 판독](research/diagrams/reading.md)과 [라벨](runs/0003/frozen/bench/label-limits.md) 검증 뒤 새 그림자극 기사·편성 도구 각 두 쌍을 제작했다. 시각 검토 16명과 기술 검토 2명의 [기록](runs/0003/review.md)을 공개 전 봉인했다. 두 번째 편성 도구의 명료성은 기준 4표, 시각 완성도는 후보 4표였다. 추가 복귀 경로를 제외해도 유지다.
- AI 제작과 별도 AI 검토다. [설명문 분류](research/routing/README.md)와 명시적으로 지침을 제공한 결과만 있다. 실제 사람의 선호, 자동 호출, 실기기와 화면 낭독기 발화는 미확인이다. 개인 의견을 저장·전송하지 않는다.

## 재현과 다음 단계

1. [W3 검사](runs/0003/checks/README.md)에서 3엔진 264경로를 두 번 실행해 8개 집계가 일치했다. work/0003/main/에 진단·배정·내부 집계가 있다. [판정 재계산](runs/0003/checks/verdict.mjs)과 세 회차 공개 이력 확인, 새 [익명 비교](research/replay.py) 4개 테스트 통과. `./with-env python3 -m research.replay 0003`으로 다시 렌더링한다. work/staging-0003은 동결 입력과 대조한 과거 준비본이다. 이전 후보를 다음 기준으로 쓰지 않는다.
2. [작업 절차](Web_Design_Workflow.txt)에 복귀·포인터·숨은 설명 진단을 반영했다. 장면 검사 59dfc3a, 픽셀 진단 d92a5ba, 행 대비 8d1d5d4, 검사 개선 d69c5cc 원격 확인. 원본은 유지했다. 뒤로 가기 등 240건에서 현재 선택과 결과가 다른 30건이 사본에서는 0건으로 줄었다. 브라우저의 실제 복원 순서는 별도 확인한다.
3. [갤러리](gallery/index.html)에 W3 두 사례와 각 두 차례의 비교를 추가했다. WebKit이 다른 문서를 보여 주는 문제와 검증 기록 위치를 거쳐 돌아올 때의 선택 초기화를 발견해 고쳤다. 3엔진 4폭 미리보기와 직접 사용, 창 크기·초점·복귀를 검사했다. 전체 실행 중 Firefox에서 미리보기 대기 한 건이 실패했다. 코드 저장과 시간이 겹쳤다. 독립적으로 3엔진 5회씩 다섯 진입을 반복했고, 코드 고정 후 최종 전체 Node 90건과 Python 2건 통과. 진단은 work/0003/main/의 Core3-final.log와 deep-check.txt에 있다.
4. [사진의 역할](research/photo-direction.md) 6dce854. work/art/ 안의 skills·nature·critic·main에 공개 제작 스킬, 사진 사용 근거, 가림과 잘못 연결된 사진의 반례, 박물관 소장품을 조사하고 있다. 원본과 권리 표기가 충돌하는 자료는 쓰지 않는다. 새 과제 준비용 work/art/objects와 story는 선확정 전 열지 않는다. 별도 조사 work/art/design과 sequence에서 첫 시도 평가와 사진 순서 근거를 확인한다. 다음에는 동일한 질문을 두 번 푼 순서 효과를 분리하고 첫 노출에서 구체적인 단서를 읽는지 본다. 제작 지침을 먼저 고정한 다음 독립 편집자의 새 과제와 자료를 연다.
