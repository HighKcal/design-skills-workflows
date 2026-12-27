# PPT 연구 인수인계

작업 범위는 `ppt/`다. 재개 시 루트 AGENTS.md와 PPT_Design_Workflow.txt를 읽고 담당 변경·마지막 회차의 실제 파일·`python3 lab.py status`를 대조한다. 다른 담당자의 파일은 건드리지 않는다. 연구 절차와 제작용 스킬을 구분한다.

- 시작점은 `b2421c1`. 시작 시 기존 변경과 별도 자동화 기록 없음. `source tools/runtime.sh`로 전용 캐시와 임시 폴더를 사용한다. Ubuntu 26.04.1, 번들 Node 24.22.3, Artifact Tool 2.8.194, Python 3.12.14, LibreOfficeDev 26.8.0.0.alpha0, Poppler 26.05.0과 Noto CJK KR. 시스템 Python으로도 연구 보조 검사를 실행한다. 전역 설치·외부 문서 생성 없음.
- [조사에서 바뀐 판단](research/decisions.md)과 [실제 파일 실험](research/calibration.md)을 먼저 본다. [원본 강연 자료](research/originals.md)는 렌더와 원문을 대조했다. 원격 반영은 `d760f8f`, `29ebed3`, `11aa52a`, `f9f1b4f`. [진행 절차](research/protocol.md)에 재현 명령이 있다.
- 새로운 시안에 대한 실제 관객의 선호, 실물 인쇄·실제 발표, Microsoft PowerPoint와 설치된 스킬의 자동 선택은 확인하지 않았다. [설명문만 본 모의 분류](research/discovery/result.md)는 12개 중 기대 일치 11, 모호 1이었다.

## 0001 종료, hold

[수선소 제안 판정](runs/0001/decision.md) · 두 독립 AI 검토자가 추천과 조건을 첫 본문에 모은 이점을 인정했다. 정확도는 같고 회의용 선호는 갈렸다. 원본의 표, 차트, XLSX를 확인했다. 재저장 시 내장 시트 손실과 Calc에서의 폭 문제를 별도로 재현했다. 해시 10건과 저장 소스의 재생성 화면 8장, 기존 비교 페이지가 일치했다.

2026-12-27 09:22 UTC. 채택본 없음. 시스템과 번들 Python으로 단위 검사 각 25개 통과. 다음은 [미술관 제안](research/museum.md)에서 미리 정한 해시를 `.work/confirm/{brief,bench}`와 대조하고 변경하지 않은 후보로 강연용 비교를 시작한다. 검증 중 확인한 스프레드시트 문제는 별도 사본으로 시험한다.
