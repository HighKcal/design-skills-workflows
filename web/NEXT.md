# 웹 디자인 연구 인수인계

2026-12-27 10:34 UTC. 전담 범위는 web/이다. **0002 reviewing**. 아직 채택본·seed가 없어 기준은 스킬 미사용이다. 재개 시 루트에서 web/의 Git 상태와 인덱스를 따로 확인하고 web/에서 `python3 lab.py status`와 `./with-env python3 -m research.history`를 실행한다. 이미 실행 중인 작업을 중복 시작하지 않는다.

## 결정과 환경

- [W1](runs/0001/results.md) d691f3c keep. 새 사이트를 만들 때 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀 문제를 별도 진단했다. 재현과 [갤러리](gallery/index.html)까지 원격 반영. 실제 사람 의견은 없다.
- [사전 등록](research/REGISTRY.md) d7384fe. W2는 기존 제품의 개선으로 한정한 web-craft를 명시 제공했다. 서로 다른 제작자 8명과 시간 상한·자체 보정 최대 2회. 자동 호출, 실제 모바일·화면 낭독기와 사람 선호는 미확인이다.
- [메서드](research/README.md)의 글자 가시성 6b1cf4b, 실행 조건 대조 b92ae3c 원격 확인. 브라우저는 `./with-env node`로 새 컨텍스트만 사용한다. 원본 웹사이트의 직접 조작과 간접 근거를 구분한다.

## 지금 이어갈 일

1. 8개 구현은 제작본과 4파일씩 바이트 일치한다. 28쌍의 장면 크기·표시 상태를 맞춰 pair까지 완료했다. 동결 입력, 원본 결과물, 56장과 pair·compare.html을 건드리지 않는다. 작업자별 보고 요약은 runs/0002/making.md에 있다. 다른 검토자에게 보여 주지 않는다.
2. work/0002/main/review-plan.json에 독립 평가자·대상·제시 순서가 있다. j1v1·s1v1·j2v1·s2v1 원문을 확보했고 다음 검토는 j1v2·s1v2·j2v2에서 이어진다. 진행 전 기존 에이전트 상태와 work/0002/배정명/judgment.md를 대조한다. 새 대화에 각자 지정한 work/0002/main/assignment-배정명.md만 전달한다. 각 쌍에 시각 검토자 3명, 제품별 기술 검토 1명이다. 총 14명의 검토 원문과 조건을 runs/0002/review.md에 합치기 전에는 배정을 열지 않는다. 닫기 전까지 실험 파일을 공개하지 않는다.
3. 네 쌍의 120개 조작·288개 키보드 경로를 마쳤다. 재고 선반 묶음과 수량이 들어간 버튼 표현도 동등하게 읽게 수리 후 공통 재실행했다. work/0002/main/observations.md에는 탐지 전 관찰이 있다. runs/0002/checks/README.md의 재검사 예시는 work/0002/recheck/restore.sh로 실행 중이다. 결과는 .local/w2-checks-7ryJOwNw 및 .local/w2-repro-*.log에 있다. 기록을 비교하고 진단과 판정을 구분한다.
4. 웹진의 Firefox 320 키보드 복귀 후 다음 제목 가시성, 320 큰 글자에서 037 소개와 건물 정보의 실제 겹침, 390 큰 글자에서 연달아 누른 다음 버튼의 이동을 재현했다. .local/w2-overlap.jsonl 576상태와 .local/journal-target.jsonl 48경로, .local/grid-repair.jsonl 별도 진단 324상태. 원본은 그대로 유지한다. 판정에는 미리 정한 기준만 쓴다.
5. 검토가 끝나면 review.md를 최종 작성해 reveal, 동결한 판정 코드로 결정하고 채택한 경우에만 export한다. 종료 후 이력 검사와 원본 재현, 갤러리의 실사용 경로, 목록과 링크를 확인하고 web/ 안의 개별 공개 파일만 검토해 커밋하고 푸시한다.

## 별도 연구

다음 가설은 [독자의 이해](research/education.md)와 [인터랙션 사례](research/interaction.md)를 바탕으로 질문에 답할 수 있는 시각 표현을 만드는 것이다. [잘못된 그림 대조](research/diagrams/README.md)는 세 브라우저 432상태에서 문구·동작·픽셀 검사 각각의 오판을 재현했다. 두 실험의 자료와 정답은 제작자·검토자에게 섞어 전달하지 않는다.

10:36 UTC. 차트의 표현과 내용 대조 8f27d81 원격 확인. 시각 원문 7건 확보, s2v2·j1v3·s1v3 진행 중. 다음 j2v3·s2v3·jt·st. DOM 문자 교차와 가림·표시 범위 반례 16개 통과. 별도 그리드 수정 대조는 .local/grid-repair-lines.jsonl의 324건 중 9건에서 겹침 해소, 나머지 315건은 같은 관찰값이었다. 원문 투표 번역기 checks/resolve.mjs는 가상 배정으로만 검증했고 배정 공개 뒤 첫 실행한다.
