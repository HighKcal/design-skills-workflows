# 설계 근거와 적용 범위

## 왜 두 번의 비교가 필요한가

첫 번째 질문은 담당자가 고른 평가 방법이 실제로 관심 있는 차이를 드러내는가다. 여기서는 평가 방법 자체를 실험하고 고칠 수 있다. 두 번째 질문은 그 방법으로 봤을 때 후보 스킬을 쓰면 결과가 좋아지는가다. 이때는 기준판과 후보판에 같은 과제와 같은 판단 규칙을 적용한다. 평가 방식과 스킬이 함께 달라졌다면 새 조건에서 양쪽을 다시 봐야 한다. 이 구분을 세 채팅의 공통 운영 방식으로 채택했다.

## 참고한 공개 구현과 변경한 부분

| 공개 자료 | 확인한 작동 방식 | 이 프로젝트의 적용 |
| --- | --- | --- |
| [Google Stitch Loop](https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/stitch-loop/SKILL.md) | 사이트 목표, 디자인 맥락, 다음 작업용 파일을 나누고 제작 뒤 후속 작업을 기록한다. | 분야마다 NEXT.md와 실험 이력을 유지한다. Stitch 계정이나 MCP에 종속되지 않는다. |
| [Impeccable 초기 설정](https://github.com/pbakaus/impeccable/blob/main/skill/reference/init.md)과 [비평](https://github.com/pbakaus/impeccable/blob/main/skill/reference/critique.md) | 지속되는 제품 맥락과 시각적 결정을 나눈다. 웹에서는 디자인 판단과 자동 탐지의 근거를 독립적으로 모은다. | 제작자와 검토자를 분리한다. 자동 진단이 첫 판단을 유도하지 않게 한다. 실제 분리가 불가능하면 그 한계를 남긴다. |
| [Apple WWDC26 프로토타입 제작](https://developer.apple.com/videos/play/wwdc2026/227/) | 서로 다른 시안을 별도로 확인하고 유용한 발상을 조합해 실제에 가까운 데이터로 다듬는다. | 앱의 상호작용을 탐색하는 방법으로 채택한다. 특정 플랫폼, 화면 수, 스타일을 합격 조건으로 고정하지 않는다. |
| [Microsoft Inclusive Design](https://inclusive.microsoft.design/)과 [Fluent 2](https://fluent2.microsoft.design/design-principles) | 사용자 관점을 반영하고 환경에 따라 달라지는 설계 판단을 설명한다. | 공개 원칙을 조사할 때 적용 맥락과 한계까지 기록한다. 특정 회사의 내부 운영을 추정해 표준 절차로 고정하지 않는다. |
| [Playwright 테스트 에이전트](https://playwright.dev/docs/test-agents)와 [화면 비교](https://playwright.dev/docs/test-snapshots) | 탐색과 테스트 계획, 테스트 작성, 수정 과정을 연결한다. 화면 출력은 실행 환경의 영향을 받는다. | 웹은 브라우저에서 확인한다. 테스트 변경은 다음 비교에서 양쪽에 적용하고, 건너뛴 검사를 통과로 해석하지 않는다. |
| [PPTAgent 제작 절차](https://github.com/icip-cas/PPTAgent/blob/main/skills/pptagent/SKILL.md)와 [Anthropic PPTX](https://github.com/anthropics/skills/blob/main/skills/pptx/SKILL.md) | 편집 원본, 파일 구조와 내용, 내보낸 결과를 서로 다른 단계에서 확인한다. 공유 자원이 바뀌면 관련 화면을 다시 검토한다. | PPT 담당자는 최종 파일까지 렌더링하고 실제 Office 확인 범위를 밝힌다. 연사의 효과와 슬라이드만의 효과를 구별한다. |
| [Anthropic Skill Creator](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md) | 새 스킬은 미사용과, 기존 스킬은 이전 버전과 같은 요청으로 비교한다. 주관적인 영역은 정성 검토를 병행한다. | 최초 대조와 이후 채택본을 구분한다. 양쪽 결과의 버전 이름을 숨긴 채 검토하고 도구는 판정의 근거만 보존한다. |
| [OpenAI 스킬 평가](https://developers.openai.com/blog/eval-skills)와 [오류 재현 사례](https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop) | 어떤 요청에서 실행되는지, 실제 실행 중 무슨 일이 있었는지, 결과가 어땠는지를 추적한다. 발견한 오류는 다시 시험한다. | 호출 실패와 제작 실패를 분리한다. 반복되는 사용자 수정 요청을 후속 실험의 출발점으로 남긴다. |
| [WebDev Arena](https://arena.ai/blog/webdev-arena) | 같은 요청에 대한 두 웹앱을 사용자가 직접 보고 선택한다. | 같은 조건에서 나온 결과를 사람이 비교할 수도 있게 했다. HTML은 화면 검토 보조 도구이며 실사용 평가를 대체하지 않는다. |
| [autoresearch](https://github.com/karpathy/autoresearch/blob/master/program.md) | 실험의 변경 내역과 채택 여부를 기록하고 결과에 따라 다음 실험을 정한다. | 기록과 복구 원리만 가져왔다. 단일 수치 최적화, 무한 실행, 이전 변경의 자동 삭제는 채택하지 않았다. |

## 이 구조에서 담당자가 갖는 권한

사용자의 제안은 세 담당자가 실제로 조사하고 반영할 방향이다. 구체적인 작품, 사례 수, 문제 유형, 평가 측정법, 가중치, 채택 여부는 분야 담당자가 별도로 결정한다. 이 문서의 출처는 운영 방식을 설계할 때 참고한 자료다. 벤치마크의 대상 목록은 비워 두었다.

조사와 개선에 쓰는 과정은 연구 폴더에 두고 채택한 제작 스킬만 내보낸다. 이 구조를 쓰면 일반 디자인 요청에 응답할 때마다 긴 연구 절차를 다시 실행할 필요가 없다. 스킬 자체의 성과는 독립 실험에서 확인해야 한다.

## Codex 실행 참고

- [장시간 작업과 목표 설정](https://learn.chatgpt.com/docs/long-running-work)
- [비대화형 실행](https://learn.chatgpt.com/docs/non-interactive-mode)
- [재사용 스킬 제작](https://learn.chatgpt.com/docs/build-skills)
