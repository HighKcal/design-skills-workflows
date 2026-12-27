# 청중이 자기 경험을 떠올린 13쪽

일본어 기술 발표에서 청중이 구체적으로 짚은 것은 **해 본 일과 닮은 상황, 기존 구조와 선택지의 비교, 평소 쓰던 이름을 되묻는 질문**이었다.

Masato Ohba(ohbarye)는 [Kaigi on Rails 2023 둘째 날 13시 30분, B실](https://kaigionrails.org/2023/schedule/)에서 「관리 기능 아키텍처 패턴의 고찰과 실천」을 발표했다. 서비스를 출시한 뒤 관리 기능을 추가할 때 어떤 구조를 선택할지 다룬 강연이다. [공식 세션 소개와 자료 링크](https://kaigionrails.org/2023/talks/ohbarye/)와 [발표자가 10월 28일 공개한 자료](https://speakerdeck.com/ohbarye/learn-architecture-through-admin)를 대조했다. 쪽수는 장표 오른쪽 아래에 인쇄된 번호를 따른다. 일본어 문구와 후기는 한국어로 풀어 썼다.

## 세 장면과 반응

**1. ‘먼저’ 만든 적이 있나요?** [뷰어 12번째 화면](https://files.speakerdeck.com/presentations/f808821176c54395bee9104425cb4d96/slide_11.jpg)은 중요한 관리 기능을 ‘먼저’ 만든 경험을 묻는다. [13쪽](https://files.speakerdeck.com/presentations/f808821176c54395bee9104425cb4d96/slide_12.jpg) 왼쪽에 고객 요청마다 SQL로 데이터를 뽑고 문의가 오면 로그를 뒤지는 일을 적었다. 오른쪽에는 선로를 가로지른 장애물과 다가오는 기차가 보인다. 하단 테두리 안에서 수작업이 감당되지 않아 자동화에 나서는 과정을 한 문장으로 묶는다. [뷰어 14번째 화면](https://files.speakerdeck.com/presentations/f808821176c54395bee9104425cb4d96/slide_13.jpg)도 같은 13쪽이다. 두 공개 JPG의 바이트가 일치한다. 다음 [14쪽 흐름도](https://files.speakerdeck.com/presentations/f808821176c54395bee9104425cb4d96/slide_14.jpg)는 사업에 꼭 필요한지, 개발 편익이 비용을 넘는지에 따라 직접 만들거나 수작업을 이어가는 길을 나눈다.

[참석자 philosophynote의 마지막 세션 단락](https://zenn.dev/adverdest/articles/kaigi_on_rails_2023)은 **13번째 장**이 자신이 겪은 상황과 꼭 같아 재미있었다고 짚는다. 수작업을 그대로 구현하면 된다고 생각하다가 상황별로 해법을 골라야 한다는 점을 배웠다고 썼다. [온라인 참석자 aki366의 첫 세션 후기](https://aki366.hatenablog.com/entry/2023/10/30/005140#管理機能アーキテクチャパターンの考察と実践)는 이미 관리 기능이 많던 서비스에 합류해 뒤늦게 만드는 관행 자체가 새로웠다고 했다. 말의 선택과 몸짓도 호평했다. 두 사람 모두 기차 그림을 호평의 이유로 들지는 않았다.

**2. 무엇을 기준으로 고르나?** [20쪽](https://files.speakerdeck.com/presentations/f808821176c54395bee9104425cb4d96/slide_20.jpg)은 기존 구조 두 가지와 변경 방법 세 가지를 더하기 기호로 연결하고 결과 자리에 물음표를 둔다. [22쪽](https://files.speakerdeck.com/presentations/f808821176c54395bee9104425cb4d96/slide_22.jpg)과 [23쪽](https://files.speakerdeck.com/presentations/f808821176c54395bee9104425cb4d96/slide_23.jpg)은 왼쪽 목록의 강조를 1에서 2로 옮긴다. 오른쪽 그림은 사용자·클라이언트·서버의 순서를 유지하면서 화면을 담당하는 부분을 서버 쪽에서 클라이언트 쪽으로 옮겨 보여준다. [참석자 shinkuFencer의 해당 세션 感想](https://shinkufencer.hateblo.jp/entry/2023/10/29/165753#管理機能アーキテクチャパターンの考察と実践)은 기존 사용자용 기능과 대조해 선택지를 소개한 점을 칭찬하고 설계 검토 때 다시 꺼내고 싶다고 했다. 특정 쪽이나 강조색은 지목하지 않았다. [70쪽 요약](https://files.speakerdeck.com/presentations/f808821176c54395bee9104425cb4d96/slide_70.jpg)에도 뒤늦게 관리 기능을 붙이는 방법이 여럿이며 제품과 팀에 맞춰 판단해야 한다는 결론이 남는다.

**3. ‘관리 화면’이라는 이름이 하는 일을 말해 주나?** [47쪽의 설계 기준](https://files.speakerdeck.com/presentations/f808821176c54395bee9104425cb4d96/slide_47.jpg) 다음에 [48쪽](https://files.speakerdeck.com/presentations/f808821176c54395bee9104425cb4d96/slide_48.jpg)은 그림 없이 세 항목으로 누가 무엇을 위해 쓰는지 되묻는다. [발표자의 11월 1일 회고 중 첫 피드백](https://blog.smartbank.co.jp/entry/2023/11/01/kaigi-on-rails-2023-admin-architecture#管理機能と呼ぶなって話めっちゃ共感できました)에 따르면 삭제를 고민한 이 장에 뒤풀이에서 예상 밖의 공감이 모였다. [gihyo.jp 행사 보고서의 ohbarye 절 마지막 문단](https://gihyo.jp/article/2023/11/kaigi-on-rails-2023-report)도 책임이 드러나는 이름을 쓰자는 주장에 필자 본인이 공감했다고 적었다. 얼마나 많은 사람이 동의했는지는 알 수 없다.

## 무엇까지 확인했나

- **자료와 무대** 공개 정지 화면을 직접 대조했다. [연사의 회고 중 余興, 각주 2와 포인터 문답](https://blog.smartbank.co.jp/entry/2023/11/01/kaigi-on-rails-2023-admin-architecture)은 현장 사전 인사가 온라인 중계에서 빠졌고 포인터로 화면을 넘겼다고 기록한다. 편집 원본·발표자 노트·무대 영상은 직접 확인하지 못했다. 같은 이미지 두 장만으로 실제 클릭 수, 움직임, 멈춘 시간은 알 수 없다.
- **성과** 특정 청중의 공감과 본인이 보고한 배움, 재사용 의향까지 확인했다. 이 자료로는 청중 전체의 이해도, 실제 업무 적용, 그림이나 전환만의 효과를 판단할 수 없다.
- **한국어 보조 사례** 송동훈의 [TEOConf 2024 공개본 14~22장](https://speakerdeck.com/donghoon759/culgeunhaeseo-baro-sseo-meogeul-su-issneun-keomyunikeisyeon-tib)은 새로고침 동작을 잘못 짐작한 사례에서 사전에 건넬 질문으로 넘어간다. [발표자 후기 중 ‘발표’와 ‘리허설’](https://donghoon-song.github.io/회고/teoconf-2024-발표-후기/)에 사례부터 보여 달라는 조언과 이해가 쉬웠다는 지인의 반응이 있다. 해당 장을 짚은 청중의 후기는 확인하지 못했다.

## 제작과 평가에 옮길 가설

비슷한 실무를 경험한 청중에게는 **직접 해 본 행동을 먼저 묻고, 다음 장에서 선택이 달라지는 조건을 보여 준다.** 비교 그림에서는 같은 역할의 위치와 이름을 유지하고 달라지는 관계만 강조한다. 경험이 없는 청중에게는 질문 전에 누가 왜 그 일을 하는지 한 사례를 보여 준다. 한 번에 대조해야 하는 인쇄물에는 두 상태를 나란히 놓는다.

리허설에서 새 사례 두 개를 준다. “이 기능 없이 사업을 시작할 수 없다면?”과 “수작업으로 운영할 수 있고 개발비가 편익보다 크다면?”이다. 각각의 선택과 근거를 말할 수 있는지, 두 구조에서 화면을 담당하는 위치가 어떻게 달라지는지 짚을 수 있는지 따로 기록한다. 그림만 기억한다면 사례와 판단 조건을 잇는 문장을 먼저 고친다.
