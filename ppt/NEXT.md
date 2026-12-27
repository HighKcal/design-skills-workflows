# PPT 연구 인수인계

## 2026-12-27 08:59 UTC, 비교 전

- 담당은 `ppt/` 하나다. 루트 AGENTS.md와 PPT_Design_Workflow.txt를 읽었다. 시작 시 변경이 없었고 `python3 lab.py status`는 ready, 채택본 없음. 시작 커밋은 `b2421c1`이며 당시 원격 main과 일치했다. 이 폴더에 기존 자동화 기록이 없었다.
- Ubuntu 26.04.1, 12개 논리 CPU, 메모리 30 GiB, 디스크 여유 232 GiB로 시작했다. 브라우저를 공유하지 않고 원문 검색과 열람, 독립 작업자 3명, 로컬 Artifact Tool과 LibreOffice를 사용할 수 있다. PowerPoint 데스크톱과 실청중 평가는 미확인이다.
- 독립 조사 중인 근거는 `research/audience.md`, `research/platforms.md`, `research/implementation.md`에 모은다. 일반 청중 반응, 제품·설계 과정, 구현과 반례를 분리한다. 총괄은 시각화 및 이해도 실험 원문을 대조하고 재현 환경을 구축한다.
- 다음은 렌더·수정 검사를 실제 파일에서 확인한 뒤 평가의 반례를 먼저 실행하고, 첫 비교의 조건과 판단 규칙을 동결하는 일이다. 승인하지 않은 초안은 기준으로 쓰지 않는다.
- `research/originals.md`에 포시 원본 140쪽 중 반복 장면과 NASA 원본의 숨김 장을 대조했다. `source tools/runtime.sh`로 캐시를 격리하고 `python3 tools/render.py` 양쪽 모드에서 12/17장과 17/17장을 확인했다. `python3 -m unittest discover -s tests -v` 6개 통과. 작업 재개 시 입력·검토용 기록은 로컬에서만 유지하고 채택이 끝난 회차의 공개 가능한 근거만 선별한다.
