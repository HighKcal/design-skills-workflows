# PPT 연구 인수인계

## 2026-12-27 09:01 UTC, 첫 비교 준비 중

- 전담은 `ppt/`이다. 시작점은 `b2421c1`, 당시 변경과 기존 자동화 기록 없음. 재개 시 루트 AGENTS.md와 PPT_Design_Workflow.txt, 담당 경로 Git 변경과 `python3 lab.py status`를 먼저 대조한다. 현재 ready, 채택본 없음.
- Ubuntu 26.04.1에서 `source tools/runtime.sh`로 캐시를 격리한다. 번들 Node 24.22.3, Artifact Tool 2.8.194, Python 3.12.14, LibreOfficeDev 26.8.0.0.alpha0, Poppler 26.05.0, Noto CJK KR을 확인했다. 별도 설치와 외부 문서 생성 없이 로컬 PPTX를 사용한다.
- 원본 대조와 렌더러는 `d760f8f`로 원격 반영했다. `python3 -m unittest discover -s tests -v` 6개와 실물 12/17장·17/17장 확인. 공개 원본 파일과 중간 렌더는 추적하지 않는다.
- [결정과 근거](research/decisions.md)에서 독립 조사 세 갈래와 실험 원문을 대조했다. 다음은 반복 가능한 제작 환경 검증, 내용·구조·편집 반례 실행, 사전 결정 규칙 동결이다. 제작자와 검토자에게는 각자 필요한 자료만 준다.
- 독립 구현 중인 `draft/scripts/inspect_deck.py`, `tools/audit_run.py`와 미술관 자료 조사는 아직 채택 근거가 아니다. 실제 사람의 선호·발표, PowerPoint와 자동 스킬 선택은 미확인이다.
- 독립 연구는 `29ebed3`으로 원격 반영. [검사 검증](research/calibration.md)에서 가림·노트·틀린 요일 등 5개 PPTX, 20장과 실제 수정 사본을 대조했다. 가려진 문구도 PDF에 남았고, 표 한 칸 전체 재저장 중 다른 장의 XLSX가 사라졌다. 단일 필드 수정 사본에서 원본 관계 보존을 검증했다. 연구 도구와 표준 라이브러리 단위 검사 19개를 검증했다. 다음은 첫 비공개 과제와 후보 동결이다.
