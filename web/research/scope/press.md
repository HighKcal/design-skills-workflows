# Enter를 누른 다음 무엇이 실행됐나

[일곱 번째 비교](../../runs/0007/results.md)에서 적용 또는 취소로 돌아온 화면이 맞고 키를 떼기 전에 TXT까지 내려온 경우가 있었다. 2026-12-30 UTC 독립 조사자가 찾은 공개 사례 중 사용자 보고, 도움말, 구현과 권고를 아래처럼 나눠 대조했다. 과거 버전의 보고는 해당 제품의 지금 동작을 보증하지 않는다. 아래 서비스의 실제 계정이나 글을 열어 입력하지 않았다.

## 겉보기에는 같은 한 번

- **다른 대상에 실행.** [Quire 6281의 최초 보고와 2월 20·26일 답글](https://quire.io/w/Quire_Feedback/6281)에서 한 이용자는 하위 작업이 딸린 항목에서 취소로 이동해 Enter를 눌러도 삭제됐다고 했다. 첫 수정 뒤에도 Tab으로 취소까지 가서 같은 문제를 확인했다. 26일 답글에서 해결을 확인했다. 열자마자 정해지는 초점만 바꿔서는 이후에 옮긴 대상과 실행이 맞는지 알 수 없다.
- **한 번 눌러 다시 열림.** [Material UI 13770의 재현 1~4와 뒤의 답글](https://github.com/mui/material-ui/issues/13770)에서는 입력 필드의 키 이벤트로 닫은 후 열기 단추까지 작동했다. 답글은 초점이 돌아간 뒤의 기본 동작과 취소를 설명한다. 키 한 번에도 일어날 수 있어 이 사례를 반복 신호에 의한 오류로 세지 않는다.
- **두 번째 사용부터 다른 명령.** [Trello에서 맨 위에 카드 추가하기](https://community.atlassian.com/forums/discussion/3252619/when-i-add-a-new-card-from-top-of-the-list-the-focus-dont-go-to-the-input-field-anymore)를 쓰던 사람은 편집란에 쓰려던 글자가 필터나 단축키가 됐다고 했다. 사생활 보호 창과 다른 브라우저에서 처음 한 번은 됐다는 답과 담당자의 재현, 수정 후 사용자의 확인이 이어진다. 다른 편집을 마치고 같은 동작을 한 번 더 봐야 할 이유다.
- **누른 채로 다음 명령.** [React Aria의 Keyboard interactions와 Virtual press events](https://react-aria.adobe.com/blog/building-a-button-part-1)는 메뉴가 열리며 첫 항목으로 초점이 가서 계속 누른 Enter가 그 항목까지 고르는 예를 든다. [공개 usePress 구현](https://github.com/adobe/react-spectrum/blob/main/packages/react-aria/src/interactions/usePress.ts#L372-L403)은 반복 입력으로 새 누르기를 시작하지 않는 분기를 두고, 포인터나 키의 선행 신호가 없을 수도 있는 클릭도 별도로 다룬다. 신호가 없는 클릭을 무조건 버리면 다른 입력 방식을 막을 수 있다. 이 코드를 이 연구에서 실행하거나 화면 낭독기를 시험한 것은 아니다.

## 의도적으로 한 번 더 할 때

[Gmail의 Apply & create labels 2~5단계](https://support.google.com/mail/answer/90559?hl=en)는 방향키로 고른 뒤 Enter로 적용하고, 레이블 버튼으로 돌아오면 다시 Enter를 눌러 다른 레이블을 고치는 흐름이다. [WAI의 회전식 슬라이드 키보드 지침](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#keyboardinteraction)도 앞뒤 단추를 반복해 쓰도록 초점을 그대로 두는 방법을 제안한다. 둘 다 새로 누를 수 있어야 한다. [W3C UI Events 초안의 KeyboardEvent.repeat](https://www.w3.org/TR/uievents/#dom-keyboardevent-repeat)은 반복 시작 시점이 환경에 달렸다고 명시한다. 몇 ms 안이면 같은 입력이라고 간주할 근거가 되지 않는다.

## 검증에 남길 최소 대조

1. 같은 초기 선택과 위치부터 시작한다. Enter로 창을 열거나 적용한다. 한 번 누르고 떼기, 같은 시간 누른 채로 반복 신호 한 번, 두 번 각각 눌렀다 떼기를 비교한다. 전체 키를 막으면 숫자 입력이나 방향키 탐색까지 깨질 수 있다.
2. 누른 대상, 다음 초점과 보이는 이름, 반복 신호를 실제 받은 대상, 실행된 명령과 산출물을 따로 기록한다. 먼저 발행된 파일이나 자동으로 열린 창은 마지막 화면만으로 복원할 수 없다.
3. 동작 자체의 의도를 정한다. 한 번에 한 세트를 바꾸려던 중에 파일까지 받는 것과, 계속 이동하려고 방향키를 누르는 것은 다르다. 취소, 되돌아오기, 새 입력도 해 본다. 클릭은 포인터로 안에서 놓기와 바깥에서 놓기를 구분한다.

[촬영실](../specimens/rooms.md)에서는 사진과 메모를 열고 Enter의 반복 신호 하나가 닫기나 두 번째 파일까지 실행하는지 확인했다. [누르기와 스크롤의 상충](../continuity/press/README.md)에서도 초점선이 보이는 결과와 누르던 곳이 움직이지 않는 결과를 나눴다. 두 검사를 제작 지침에 길게 싣는 대신 바뀐 화면에서 키를 떼기 전과 다시 누르기 전에 어느 명령이 작동하는지만 짚게 한다.
