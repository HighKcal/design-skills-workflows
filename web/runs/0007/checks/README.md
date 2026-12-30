# 편집 중인 화면을 넘겨받는 실험

명령은 web/에서 실행한다. [동결 조건](../frozen/bench/plan.md)과 [판정 범위](../frozen/bench/criteria.md)를 먼저 확인한다. 모든 화면과 사용 기록은 따로 생성한다. 촬영 다시 하기와 새 응답 배부를 구별한다.

## 배정부터 판정까지

- [배정표](../frozen/bench/schedule.py)는 한 안을 처음 쓰는 u 16개, 바꾸는 도중 맡는 s 32개, 두 안을 함께 보는 v 32개다. 같은 창에서 질문 순서가 다른 s 두 건은 준비 동작이 같다. 작업자는 한 자리의 검토 도구에서 제시한 자료만 본다.
- [배부 준비](packets.mjs)는 검토 중인 작업 트리에서만 쓴다. `./with-env node runs/0007/checks/packets.mjs work/seven/frames-실제이름`에서 마지막 자리는 전체 비교를 촬영해 얻은 한 디렉터리다. 익명 복사본의 세 파일과 원본에서 기억한 확인값이 모두 일치하는 한 경로를 찾는다. 창·장면·이미지 확인값까지 대조한다. 검토자에게 이 도구나 촬영 기록은 보내지 않는다.
- s 두 답과 v의 근거 표시는 문항을 낸 순서로 쓴다. [검산기](ledger.py)가 실제로 배정한 순서를 풀어 copy와 change, first와 commit 각각에 대응시킨다. v에서 **관찰·선택·이유** 중 선택 한 단어만 방향을 정한다. 다른 답에서 쓴 ‘왼쪽’은 결정으로 해석하지 않는다. u는 첫인상을 보존하고 그 뒤 네 과제에 select·resume·copy·finish를 기록한다. t는 사이트별로 content·change·return·file·keys·pointer·access의 일곱 가지다.
- 각 코드 순서대로 Y(확인), N(미달), ?(관찰 미확인) 중 한 글자씩 쓴다. v에서는 각 장면의 근거가 맞는지 표시한다. 모든 판정에는 별도 근거 한 줄이 필요하다. [모의 기록](test_ledger.py)에서 답 누락, 화면 순서 변경, 배정 대체와 겹친 행을 검출한다.
- [키보드 관찰](focus.mjs)은 문서에서 지나간 초점 대상과 접근 가능한 이름, 화면에 보이는 글자 조각의 위치와 가렸을 가능성, 당시의 화면을 함께 기록한다. [반례](focus.test.mjs)의 버튼은 브라우저의 키보드 초점 표시 조건과 이름이 맞지만 테두리가 없고 다른 요소가 글자를 가린다. 실제 초점 모양과 명칭을 눈으로 확인한다.

```bash
S=runs/0007/checks
./with-env node --test "$S/packets.test.mjs" "$S/focus.test.mjs"
./with-env python3 "$S/test_ledger.py"
```
