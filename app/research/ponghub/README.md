# 승리한 뒤 마지막 점을 취소할 수 있는가

[JAZSI의 PongHub](https://github.com/JAZSI/PongHub/tree/81c81bdaf908f0a576f3968901167dc788f4c57c)는 탁구 점수를 기록하는 웹 앱이다. 다른 앱의 제작 결과를 채점하기 전에, 자동 검사가 이 앱의 조작을 무엇으로 판단하는지 살펴봤다. 이번 실험은 한 판의 마지막 공을 **터치로** 정정하는 상황에 한정한다.

## 재현

저장소의 `app/`에서 [공통 환경](../README.md)을 설치한 뒤 실행한다.

```bash
bash research/env.sh python3 -B -m research.ponghub.setup
bash research/env.sh node research/ponghub/replay.mjs
```

- [준비](setup.py)에서 [MIT 원본](https://github.com/JAZSI/PongHub/blob/81c81bdaf908f0a576f3968901167dc788f4c57c/LICENSE)과 라이선스를 가져와 [파일별 지문](sources.json)을 확인한다. 원본과 번들은 `.local/ponghub/`에만 남긴다. React 19.2.6과 Font Awesome을 [잠금 파일](package-lock.json)로 고정하고 esbuild-wasm으로 컴파일한다. 별도 서버를 열지 않는다.
- [검사](replay.mjs)는 공통 가상 HTTPS 문서에 원본의 엔트리와 CSS를 넣는다. 원본 HTML에 선언된 외부 글꼴은 가져오지 않는다. 제품의 배포본이나 그 이용 기록을 조작하지 않는다. 엔진·크기·입력마다 새 컨텍스트에서 합성 경기만 쓴다.
- 첫 선수에게 한 점을 주고 화면의 Undo를 눌러 0 대 0을 확인한다. 한 세트, 11점 설정으로 첫 선수에게 11점을 준다. 마지막 공 전후에 Undo의 중심과 그 자리에 닿는 요소를 조사한다. 득점판의 숫자가 00으로 초기화되므로 **완료 세트의 11 대 0, 첫 선수 승리**를 따로 검산한다. 승리 창의 애니메이션이 끝난 뒤 실제 좌표를 터치한다. 다른 실행에서는 Tab으로 같은 버튼에 도달해 Enter를 누른다. 외부에서 클릭 함수를 직접 호출하지 않는다.

## 관찰

[점수 상태](https://github.com/JAZSI/PongHub/blob/81c81bdaf908f0a576f3968901167dc788f4c57c/src/match/MatchContext.tsx#L151-L155)는 이전 장면을 돌려줄 수 있다. [기존 Undo](https://github.com/JAZSI/PongHub/blob/81c81bdaf908f0a576f3968901167dc788f4c57c/src/components/ControlPanel.tsx#L16-L25)도 활성 상태다. [승리 창](https://github.com/JAZSI/PongHub/blob/81c81bdaf908f0a576f3968901167dc788f4c57c/src/components/WinnerModal.tsx#L39-L46) 안의 동작은 새 경기와 재경기다. [두 층이 함께 남는다](https://github.com/JAZSI/PongHub/blob/81c81bdaf908f0a576f3968901167dc788f4c57c/src/App.tsx#L7-L15).

| 논리 크기 | Undo 중심을 터치한 결과 | Tab으로 찾아 Enter를 누른 결과 |
|---|---|---|
| 360×760 | 재경기 시작, 0 대 0 | 10 대 0으로 복귀 |
| 864×640 | 새 경기 설정으로 이동 | 10 대 0으로 복귀 |
| 1280×900 | 승리 창 유지 | 10 대 0으로 복귀 |

Linux Chromium 161.0.8219.4와 WebKit 27.2에서 동일했다. 두 입력에 각각 세 크기를 사용했다. 승리 창 뒤의 Undo에 키보드가 닿았어도, 심판이 보는 화면과 손가락으로 그 정정을 실행할 수 있다는 결론은 내릴 수 없다. 활성 상태, 터치 도달, 경기의 실제 변화를 구별한다. 좌표가 겹친 위치는 글꼴과 창 조건에 의존한다.

864×640에서는 원래 Undo 중심이 마지막 점 이후 위로 약 31~32px 이동했다. 두 엔진에서 한 번씩 더 실행해 **직전 Undo의 중심**을 터치했다. 재경기 0 대 0이 됐다. 최종 중심에서 설정으로 간 경우와 구별했다. 360·1280에서는 기록한 좌표가 이동하지 않았다. 모든 가능한 터치 경로, 실제 모바일 OS와 접근성 서비스는 시험하지 않았다. 이 관찰은 PongHub에 다른 앱의 제품 요구를 부과하지 않는다.
