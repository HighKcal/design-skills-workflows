# 앱 디자인 연구 인수인계

2026-12-27 09:36 UTC · `app/` · 0002 closed / hold

- [0001 모바일 웹](runs/0001/result.md)과 [0002 GTK](runs/0002/result.md) 양쪽 모두 첫 후보와 미사용 사이 이견이 있어 채택을 보류했다. 현재 기준은 스킬 미사용이다. 후속 [겹길](examples/gyeopgil/README.md)은 두 엔진의 8개 상태와 추가 복귀 시험을 통과했다. 이 결과를 우세로 합산하지 않는다.
- 0002 두 원본은 각각 14개 상태를 통과했다. 마우스와 키보드 초점 차이, 완료 뒤 저장 실패가 숨거나 화면과 기록이 갈라지는 경우를 별도 재현했다. `python3 -B -m research.archive 0002`로 봉인 기록을 점검했다. 실행 방법과 한계는 회차 결과를 본다.
- 다음은 [환경 구성](research/README.md)과 [연구 근거](research/evidence.md)를 갱신하고, 공통 실패에서 다음 후보를 만든다. PySide6 설치와 Qt Quick 창·입력 교정을 진행 중이다. 독립 설계한 과제는 `.local/oriole3/request.md`에 있다. 추가 요청은 `.local/mistral4/`를 별도 보존한다.
- 재개할 때 공통 규칙과 앱 지시문, 앱 Git 변경, `python3 -B lab.py status`와 실제 최근 파일을 대조한다. 새 비교에만 입력을 바꾼다. 실기·사람 평가·자동 호출은 미확인이다.
