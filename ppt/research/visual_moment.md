# 표지를 넘긴 다음에야 보이는 것

## 같은 필름 번호를 두 가지로 놓아 보았다

[지구돋이 전시](../examples/earthrise/README.md)의 포스터 안을 다시 제작했다. 사진 2383의 번호는 초안에서 달 표면과 나란히 오른쪽에 길게 서 있다. 다음 장에서 같은 사진을 바로 놓으면 번호도 아래로 온다. 대조안은 두 장 모두 아래에 번호를 붙였다. 발표자는 3장에서 달의 위치를, 4장에서 구름과 번호를 짚는다. 대사와 사진, 보여 주는 크기, 글자 크기, 색, 표지는 같다.

| 번호를 가로로 고정한 3장 | 번호를 사진 옆에 세운 3장 | 공통 4장 |
| --- | --- | --- |
| ![사진 아래 가로로 적은 2383](../examples/earthrise/gallery/fixed-3.jpg) | ![달과 나란히 세운 2383](../examples/earthrise/gallery/poster-3.jpg) | ![달과 번호가 둘 다 아래에 놓인 장면](../examples/earthrise/gallery/poster-4.jpg) |

William Anders, Apollo 8. Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center. [원본과 작품 정보](../examples/earthrise/README.md#세-번의-촬영과-네-개의-파일)

가로와 세로 두 파일에서 1·2·4·5장은 저장본 렌더가 픽셀까지 같았다. 이 비교는 **같은 곳의 번호를 읽는 편의**와 **방향을 바꿔 보이는 즐거움**을 구별할 수 있는지 검토하는 연습이다. 제작 스킬의 효과 측정에는 쓰지 않는다.

| 대화 이력을 받지 않은 독립 AI | 소장하고 싶은 장면을 먼저 적었다 | 두 안을 본 뒤의 선택 |
| --- | --- | --- |
| K, M 순으로 다섯 장씩 | K는 4장. 묵직한 번호가 사진과 함께 내려앉는다. M은 5장. 지구와 달 사이의 어둠이 남는다. | 3장의 차이를 위치와 방향으로 짚었다. 읽기는 M, 야간 개막은 K를 골랐다. |
| M, K 순으로 다섯 장씩 | M은 2장. 주홍색 번호와 지구가 대각선으로 균형을 이룬다. K는 3장. 글자를 따라 고개를 기울이고 싶다. | 3장의 차이를 짚었다. M의 번호가 읽기 편하다. K에서 표지의 각도가 4장에 와서 실감난다며 개막에 골랐다. |
| K, M에서 표지·4장·끝만 | 두 안의 표지에서 지구로 만든 도 기호, 5장에서 커진 어둠을 지목했다. | 보이는 범위에 차이가 없어 선택을 보류했다. |

K는 번호가 함께 도는 안, M은 아래에 고정한 안이다. 세 번째 독자는 빠진 장면을 볼 수 없었다. 첫 두 독자의 일치가 있어도 실제 관객이 고개를 기울일지 알 수 없다. 정지 렌더의 순차 관찰이며 90초 상영과 음성을 검증하지 않았다. 한 안의 장점을 나열하는 질문은 공통으로 멋진 표지에서 끝나기 쉽다. 다음 검토에는 **두 발표의 전체 순서, 각자 처음 고른 본문 한 장면과 선택을 망설인 이유**를 남긴다. 동일한 효과를 글로 설명할 수 있어도 보여 주는 방법은 다를 수 있다.

```bash
source tools/runtime.sh
"$RUNTIME_NODE" examples/earthrise/poster.mjs .work/rotate
"$RUNTIME_NODE" examples/earthrise/poster.mjs .work/still --fixed
for n in 1 2 4 5; do cmp .work/{rotate,still}/actual/views/000$n.png; done
```

## 실제 관람자가 짚은 무엇을 배울 수 있을까

### 서울에서 다음 글자를 기다린 시청자

[서울 KOTESOL의 녹화 안내](https://www.koreatesol.org/content/scott-thornbury-abc-sla-pecha-kucha)와 [발표자의 글과 댓글](https://scottthornbury.wordpress.com/2013/01/20/p-is-for-pecha-kucha/)을 대조했다. Scott Thornbury는 2012년 제2언어 습득 이론의 역사를 알파벳순으로 소개했다. 20초마다 화면이 바뀌는 동안 글을 줄이려 했다고 밝혔다. 2013년 1월 20일 16시 33분 Kathy는 간결한 화면에 호감을 보이고 건너뛸 글자를 스스로 맞혀 봤다고 했다. 다음 날 11시 10분 Di는 낯선 개념을 소화할 시간과 역사의 연결을 지적했다. 원본 파일·현장 상영은 직접 보지 못했다.

다음 차례를 예상할 수 있어도 실제 주제의 순서를 잃을 수 있다. 예컨대 수업에서 그림이 이동하는 규칙은 한 줄로 유지하고, [종이 게시판](../examples/birds/README.md)에는 교사가 말한 진행 방법도 남겼다. 학생의 차례가 오면 무엇을 해 볼 수 있는지까지 확인한다.

### 한 컷을 읽는 재미가 다른 사람에게는 방해다

Jason Grigsby의 컵라면 발표를 본 [duncanhicks](https://commandgetit.wordpress.com/2014/10/12/chapter-14-visual-aids/#comment-308)는 만화와 발표 속도의 차이 때문에 창업자가 가져갈 교훈이 흐려졌다고 적었다. [Chandler Hardy](https://commandgetit.wordpress.com/2014/10/12/chapter-14-visual-aids/#comment-472)는 만화를 직접 읽는 참여감을 가장 높이 샀다. 두 수강생은 같은 주소를 적었지만 정확한 재생 판본과 당시 참석 여부는 불분명하다. [발표자의 회고](https://gri.gs/328/successful-ignite-presentations/)에는 슬라이드마다 맞춘 원고에서 한 번 어긋났을 때 돌아오기 어려웠다고 적혀 있다. [뉴욕 영상의 약 2분 50초](https://www.youtube.com/watch?v=h65O54MZMp8&t=170s)에서 말풍선이 많은 장면은 별도 조사자가 공개 탐색 화면에서 확인했다. 영상을 편집한 효과를 PPT의 동작으로 보지 않았다.

한 장의 글자 수만으로 속도를 판단하기 어렵다. 제품 설명에서는 관객이 입맛을 상상해 볼 부분과 반드시 읽어야 할 선택 조건을 구분한다. 선택 조건은 화면을 넘겨도 다시 찾을 수 있게 한다.

### 후보의 테두리가 경주의 흔적이 된다

[Spotify의 2025 Wrapped 시연](https://storage.googleapis.com/pr-newsroom-wp/1/2025/12/Top-Artist-Sprint-Mock.gif)에서 왼쪽 세 번째 휴대전화의 첫 재생을 대조했다. 13.60초에는 다섯 초상이 동심원 위에 겹친다. 16.00초에는 작은 얼굴 다섯 개가 흩어진다. 29.12초에는 각자 지나온 자리에 같은 색의 원이 이어지고, 31.20초엔 한 사람만 남아 커진다. 33.40초에 이름과 청취 기록이 함께 보인다.

[한 이용자](https://www.reddit.com/r/truespotify/comments/1pd2hg8/comment/ns2bclm/)는 그래픽을 칭찬하며 가장 좋은 장면으로 경주를 꼽았다. [다른 이용자](https://www.reddit.com/r/spotifywrapped/comments/1pd95u7/comment/nsmn21w/)도 경주를 언급했다. 그러나 [11월 집계가 없었다고 추측한 이용자](https://www.reddit.com/r/popheads/comments/1pd4760/comment/ns2cwog/)도 있었다. [공식 설명](https://newsroom.spotify.com/2025-12-03/how-your-wrapped-is-made/)은 1월부터 11월 중순까지 집계하며 경주에서 최대 세 건을 강조한다고 한다. 각자 다른 개인 기록이므로 시연 화면이 오해의 직접 원인인지는 알 수 없다. 시청자가 원의 반복을 칭찬한 것도 아니다.

사람들이 실제로 지목한 것은 경주다. 그 안에서 **같은 대상을 크기와 배치가 달라져도 알아보게 하는 수법**을 찾은 쪽은 조사자다. 슬라이드에서는 이동 도중의 영상을 볼 수 없어도 두 상태를 이어 읽을 수 있어야 한다. 중간에 강조한 한 순간을 전체 기간으로 오해하지 않게 한다.

### 그래프의 길이가 지면을 정한 날

[2020년 5월 9일 뉴욕타임스 1면](https://static01.nyt.com/images/2020/05/09/nytfrontpage/scan.pdf)을 직접 열었다. 제호 바로 아래 월별 막대 중 4월 하나가 오른쪽 한 단을 타고 지면 높이 약 4분의 3을 내려간다. 기사로 빽빽한 다른 단에 비해 이곳은 유독 비어 있다. 맨 아래 붉은 수치로 시선이 옮겨간 뒤에야 여백의 길이가 읽힌다. [당시 미국 노동통계국 첫 문장](https://www.bls.gov/news.release/archives/empsit_05082020.htm)에서 비농업 일자리 감소 2,050만과 실업률 14.7%를 구별했다.

[Innotek](https://www.reddit.com/r/DesignPorn/comments/gg6g0p/comment/fq0ezai/)은 지면의 형태 덕분에 지나치기 쉬운 낙폭을 체감했다고 했다. [다른 독자](https://www.reddit.com/r/DesignPorn/comments/gg6g0p/comment/fpzzq6i/)는 인구 규모의 변화와 기간에 의문을 제기했다. 월간 충격의 크기를 읽는 일과 시대별 고용난을 비교하는 일은 서로 다르다. 다음에는 수치 차이가 실제로 작을 때 확대 구간과 단위를 남겼는지 본다. 가로 화면의 긴 쪽을 반드시 써야 한다고 정하지 않는다.

### 강한 전환에서 사라지는 정보

[NASA의 2022년 기후 나선](https://science.nasa.gov/svs/gistemp-climate-spiral/)은 1880~2021년의 월별 전 지구 기온 편차를 1951~1980년 평균과 비교한다. 독립 조사자가 섭씨 영상의 앞부분과 56.5~64초를 대조했다. 정면에서는 같은 달의 선들이 포개지고 옆면에서는 해마다 쌓인 층이 드러난다. [회전을 지목한 시청자](https://www.reddit.com/r/climate/comments/wsqmwl/comment/il0lrkf/)는 완성도에 감탄하면서도 내용에는 두려움을 느꼈다. [다른 독자](https://www.reddit.com/r/climate/comments/wsqmwl/comment/il3kg3i/)는 중간 연도의 굴곡을 보기 어렵고 1분을 기다려야 한다고 했다. 게시물과 공식 영상의 편집이 완전히 같은지는 미확인이다.

다음 과제 중 하나는 혼자 읽는 자료로 정한다. 개인 기록에 대한 애착이나 연사의 목소리에 기대기 어렵고, 화면을 다시 넘기지 않아도 본인이 필요로 하는 값을 찾아야 한다. 주목한 장면에서 어떤 차이를 읽었는지와 얼마나 매력적이었는지를 함께 묻는다.
