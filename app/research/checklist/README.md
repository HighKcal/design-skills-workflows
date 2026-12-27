# 둘 다 체크됐는데 무엇을 취소해야 할까

[Tasks.org 15.15](https://github.com/tasks/tasks/releases/tag/15.15)의 저장된 체크리스트와 저장 전 편집 모델을 대조했다. 사례는 **한 번에 여러 항목을 체크했을 때 원래 완료했던 것이 무엇인지**에 관한 것이다.

| 두 물건을 챙기는 목록 | 부모 체크 전 | 부모를 체크하고 받은 문구 | 직접 부모 체크 해제 | 방금 동작 실행 취소 |
|---|---|---|---|---|
| 물을 챙긴 뒤 한꺼번에 마침 | 물 ✓, 컵 · | 둘 다 ✓ · 2 할일 완료 | 물 ·, 컵 · | 물 ✓, 컵 · |
| 컵을 챙긴 뒤 한꺼번에 마침 | 물 ·, 컵 ✓ | 둘 다 ✓ · 2 할일 완료 | 물 ·, 컵 · | 물 ·, 컵 ✓ |

물과 컵은 설명을 위해 붙인 이름이다. 실제 합성 시험은 P, A, B를 쓴다. 부모를 포함해 `010`과 `001`은 모두 `111`이 된다. [한국어 리소스](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/app/src/main/res/values-ko/strings.xml#L344-L350)로 만든 완료 문구와 [실행 취소](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/app/src/main/res/values-ko/strings.xml#L13)도 같다. **바뀐 ID 묶음은 각각 P·B와 P·A다.** 체크와 문구만 보관해서는 어느 쪽인지 알 수 없다. 같은 시각에 완료·수정되도록 만든 대조에서는 완료 직후의 전체 합성 행까지 같았다.

## 같은 해제가 필요한 다른 이유

[이용자 한 명](https://github.com/tasks/tasks/issues/1185#issuecomment-762757990)은 상위 체크를 풀 때 하위 진행까지 사라지는 데 이견을 냈다. [다른 이용자](https://github.com/tasks/tasks/issues/3391#issuecomment-2722757698)는 출발 때 가져간 캠핑 물품만 귀가할 때 하나씩 풀며 살피는 상황을 설명했다. [실수 직후와 뒤늦게 발견했을 때](https://www.reddit.com/r/tasks/comments/1vrvn2t/comment/p6qxbq2/)의 차이를 지적한 사례도 있다. [답변](https://www.reddit.com/r/tasks/comments/1vrvn2t/comment/p586j7y/)은 체크리스트를 다시 쓸 때 전부 해제하는 용도를 들었다. 서로 다른 의도를 보여 주는 공개 발언이다. 이용 비율도, 해당 사람들이 이 판의 같은 동작을 썼는지도 알 수 없다.

## 실제로 실행한 부분

- [체크 상자의 performClick](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/app/src/main/java/com/todoroo/astrid/ui/CheckableImageView.java#L25-L34)과 [목록의 클릭 처리](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/app/src/main/java/org/tasks/tasklist/TaskViewHolder.kt#L352-L360)가 완료 여부를 [목록 화면](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/app/src/main/java/com/todoroo/astrid/activity/TaskListFragment.kt#L1296-L1305)에 넘긴다. [TaskCompleter](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/kmp/src/commonMain/kotlin/org/tasks/service/TaskCompleter.kt#L37-L81)는 상태가 바뀔 쓰기 가능 항목을 골라 [완료 시각과 수정 시각](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/data/src/commonMain/kotlin/org/tasks/data/dao/CompletionDao.kt#L19-L30)을 바꾸고 [변경된 ID](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/app/src/main/java/org/tasks/LocalBroadcastManager.kt#L74-L80)를 전달한다. 직접 해제 때는 이전부터 끝났던 하위 작업도 풀린다.
- [실행 취소 처리](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/app/src/main/java/com/todoroo/astrid/activity/TaskListFragment.kt#L1355-L1390)는 전달받은 일반 항목들에 한해 해제한다. [안내와 동작 연결](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/app/src/main/java/com/todoroo/astrid/activity/TaskListFragment.kt#L1408-L1413)에서 콜백을 받아 호출했다. 30가지에서 모두 완료 시각이 항목마다 돌아왔다. 이번에 바뀐 행의 수정 시각은 새 값이다. 미뤄 둔 알람 삭제 요청도 관찰했다. 다른 부가 효과의 복원은 확인하지 않았다.
- [공통 편집 모델](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/kmp/src/commonMain/kotlin/org/tasks/data/SubtaskTree.kt#L159-L206)은 저장 전 체크와 해제를 연달아 하면 원래 노드가 남았다. 이름과 체크를 함께 바꾸고 편집을 폐기한 경우도 확인했다. [Android의 기존 하위 작업 편집 경로](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/app/src/main/java/org/tasks/ui/SubtaskControlSet.kt#L56-L97)는 즉시 TaskCompleter를 부르기도 한다. 편집 모델의 결과를 모든 Android 화면에 일반화하지 않는다.

[실험 코드](Probe.kt)는 자식 한 개부터 네 개까지 각각 가능한 모든 초기 조합을 별도 JVM에서 정순과 역순으로 실행했다. 30개 조합에 대해 체크와 완료 문구는 14가지였다. 직접 해제는 모두 비어 있던 경우 네 가지에서만 초기 상태와 같았다. 즉시 실행 취소와 공통 편집 모델의 저장 전 체크 해제는 각각 30가지 모두 처음과 같았다. 원래대로 돌아오는 것이 목적일 때의 차이다. 제품 점수나 사용자의 성공률로 해석하지 않는다.

기존에 완료한 항목, 읽기 전용, 삭제된 항목, 목록 밖의 항목을 섞어 변경 ID를 확인했다. 손자의 체크를 풀면 상위 두 단계가 풀려도 다른 가지는 유지됐다. 마지막 자식만 마쳐도 부모가 저절로 완료되지는 않았다. [검사기의 대조군](../../tests/test_checklist.py)은 항목 개수가 같은 오답과 중복 사례를 거부한다.

## 재현

Ubuntu x86_64에서 `app/`을 작업 디렉터리로 사용한다. Corretto 21과 Kotlin 2.1.21은 [Compose 준비](../compose/README.md)와 공유한다. 두 번째 줄은 [고정한 지문](artifacts.txt)을 사용해 [라이선스](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/LICENSE#L1-L5)를 포함한 공개 입력 24개와 JAR 3개를 받아 `.local/tasks-15.15/`에만 저장한다. 한 번 준비하면 마지막 두 명령은 오프라인에서 작동한다.

```bash
bash research/env.sh python3 -B -m research.compose.setup
bash research/env.sh python3 -B -m research.checklist.setup
bash research/env.sh python3 -B -m research.checklist.run
python3 -B -m unittest tests.test_checklist -v
```

[실행기](run.py)가 고정한 원본 중 Kotlin 파일 17개, 체크 상자 Java 파일 한 개와 [필요한 구간](adapters.kt.in)을 컴파일한다. [자식과 부모 조회](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/data/src/commonMain/kotlin/org/tasks/data/dao/TaskDao.kt#L163-L192)는 [메모리 SQLite](query.py)에 합성 트리를 넣어 실행한다. [완료 처리](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/kmp/src/jvmTest/kotlin/org/tasks/service/TaskCompleterTest.kt#L46-L138)와 [트리 편집](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/kmp/src/jvmTest/kotlin/org/tasks/data/SubtaskTreesTest.kt#L437-L484) 등 다섯 공개 테스트 클래스 114건이 통과했다. 이 테스트 전체가 실행 취소를 다루는 것은 아니다. 위 30개 경로는 별도 시험이다.

[원래 Room 구성](https://github.com/tasks/tasks/blob/dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9/kmp/src/jvmTest/kotlin/org/tasks/DatabaseTest.kt#L8-L17), Android 상위 뷰, 체크 이벤트의 운반·화면 표시, 스낵바, 시계, Mockito와 부가 저장 처리는 [대역](hosts.txt)을 사용했다. 직접 탭, 접근성 음성, 화면에 뜨는 시간, 반복 항목, 동시 편집, 외부 동기화, 프로세스 재시작은 검증하지 않았다. 외부 원본과 생성한 조각, 실행 산출물은 저장소에 포함하지 않는다.
