# 웹 디자인 연구 인수인계

2026-12-27 15:33 UTC. **web/ 전담, 0004 closed · keep, 기준은 제작 스킬 미사용.** 채택본·seed·배포본 없음. 루트에서 web/만 Git 상태와 두 diff를 확인한 다음, web/에서 `python3 lab.py status`와 `./with-env python3 -m research.history`를 대조한다. 같은 회차를 다시 시작하지 않는다.

## 결정과 근거

- [W1](runs/0001/results.md) d691f3c. 새 사이트에서 과제별 시각적 이점이 갈렸다. 저장 실패 안내와 키보드 복귀를 진단했다.
- [W2](runs/0002/results.md) c61d25a. 기존 제품의 사용 흐름은 후보가 네 쌍 모두 다수였다. 두 제품의 첫 비교에서 통일성 열세, 첫 웹진 037의 설명과 건물 정보 겹침으로 유지했다. [검사](runs/0002/checks/README.md)에는 조작 120경로와 키보드 288경로, [수리 실험](research/grid-repair.md)이 있다.
- [W3](runs/0003/results.md) 선확정 7fc9b77, 등록 4f649a4, 결과 bb68de2 원격 확인. [그림 판독](research/diagrams/reading.md)과 [라벨](runs/0003/frozen/bench/label-limits.md) 검증 뒤 새 그림자극 기사·편성 도구 각 두 쌍을 제작했다. 시각 검토 16명과 기술 검토 2명의 [기록](runs/0003/review.md)을 공개 전 봉인했다. 두 번째 편성 도구의 명료성은 기준 4표, 시각 완성도는 후보 4표였다. 추가 복귀 경로를 제외해도 유지다.
- AI 제작과 별도 AI 검토다. [설명문 분류](research/routing/README.md)와 명시적으로 지침을 제공한 결과만 있다. 실제 사람의 선호, 자동 호출, 실기기와 화면 낭독기 발화는 미확인이다. 개인 의견을 저장·전송하지 않는다.

- [W4](runs/0004/results.md)는 15:12 UTC 종료. 604dd01 원격 포함 확인. 산책 사진 기사 첫 쌍의 명료성, 칼코등이 수업지 둘째 쌍의 시각 완성도에서 기준이 앞섰다. 다른 두 쌍에서 후보가 더 명료했다. U+0085만 쓴 메모의 파일 수신을 제외해도 유지다. 4회차 이력과 원본 서명 일치. 준비본은 work/staging-0004로 옮겼다. 활성 제작과 검토는 없다.

## 재현과 다음 단계

1. [이력과 재현 방법](research/README.md)을 본다. W4까지 [갤러리](gallery/index.html)에 있다. W4는 검토를 닫은 뒤 별도 폴더에서 52장과 비교 4개를 다시 만들었다. [재현 절차](runs/0004/checks/README.md)에 원본·검사·재생을 적었다. 재실행은 심사 원문·state·동결본에 쓰지 않는다.
2. 로컬 work/0004/main에는 배정과 제작 보고, first.json, answers, seen-final.log, technical.md, resolution.json, closed.json과 진단이 있다. 32회 첫 노출과 16명의 실사용 검토에서 32방문·694화면·16다운로드와 작성 순서를 확인했다. 별도 기술 검토는 work/0004/tech 아래 두 건이다. 결과·오류를 공개할 때 원시 로그와 임시 화면은 제외한다.
3. a8854c6 원격 확인. [사진 한 칸](research/framing/index.html)과 [확대경](research/framing/detail.html)은 독립 도구다. [위치·배율](research/framing/detail.md) a708fa0 원격 확인. work/zoom/reader 첫 사용 의견으로 영역을 바꾼 뒤 돌아올 때의 안내, 표시선 밖의 거리와 작은 화면을 수정했다. work/0004/main/probe-third.jsonl에 3엔진 144조건, scope-final.log에 51개 검사 통과. 실사진에서 필요한 여백은 사람이 판단한다.
4. 사용자 요청으로 현재 작업 마무리 후 중지한다. 5회차는 새 요청을 받고 시작한다. [배정과 답 묶음](runs/0004/checks/reading_order.py)은 재검산했다. 별도 CSS 비교와 원본 검증이 끝나면 기록과 커밋을 보완한다. work/identity 아래 users, implementation, method, praise, skills, kitchen, foil 조사 일곱 건은 사전 자료다. 독립 작업자는 전부 종료했다.

5. Node 공통 186건, Python 2건, W4 전용 28건 통과. work/0004/main의 core4.log, python4.log, final4.log에 있다. work/0004/repeat-RpbywFzs에서 원본으로 504경로와 공백 입력 두 방법을 다시 확인 중이다. summary.json, notes-report.json, paste-report.json을 원래 결과와 대조한다. 재실행 중인 경로는 새로 시작하지 않는다.

6. 갤러리에 W4 기사와 수업지 두 쌍씩을 연결했다. 320×640의 두 번째 수업지에서 처음 보이는 미리보기 높이가 2px에서 200px로 늘었다. WebKit에서 빠른 전환 도중 방문 기록 쓰기 한도를 넘은 뒤 중복을 줄이고 마지막 선택을 보존했다. 갤러리 22건과 별도 이동·반복 6건을 세 엔진에서 확인했다. work/0004/main/gallery-one.log에 최초 실패, gallery-short-test.log와 gallery-mobile1.log에 수정 뒤 성공이 있다.
