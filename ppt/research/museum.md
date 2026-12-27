# 파도 사이의 작은 후지산과 화면을 채운 후지산

가쓰시카 호쿠사이의 《후지산 36경》 중 뉴욕 메트로폴리탄미술관 소장 목판화 세 점을 대조했다. 종이의 실제 가로 길이는 모두 37.5~37.9cm인데, 〈큰 파도〉에서는 배 너머에 작게 보이는 산이 다른 두 장에서는 좌우 가장자리까지 뻗는다. 뒤의 두 장에서는 산의 크기보다 구름과 번개가 만드는 선의 차이가 뚜렷하다.

## 작품과 원본 파일

미술관의 작품 페이지에서 이미지 아래 `Public Domain`과 `Download Image`, `Artwork Details → Object Information`의 제목·제작 시기·크기·소장 번호를 확인했다. 세 점 모두 일본 에도 시대, 약 1830~1832년, 종이에 먹과 채색으로 찍은 목판화다. 아래 한국어는 설명용 약칭이다. 미술관의 영문 제목에는 표에 적은 개별 제목 뒤에 공통으로 *from the series Thirty-six Views of Mount Fuji (Fugaku sanjūrokkei)*가 붙는다.

| 작품 페이지와 소장 번호 | 개별 제목과 별칭 | 실물 세로 × 가로 | 공개 API와 원본 JPEG 가로 × 세로 |
| --- | --- | --- | --- |
| [큰 파도 · JP1847](https://www.metmuseum.org/art/collection/search/45434) | 神奈川沖浪裏 · *Under the Wave off Kanagawa (Kanagawa oki nami ura)*, 별칭 *The Great Wave* | 25.7 × 37.9cm | [45434](https://collectionapi.metmuseum.org/public/collection/v1/objects/45434) · [DP130155.jpg](https://images.metmuseum.org/CRDImages/as/original/DP130155.jpg) · 3859 × 2594px |
| [붉은 후지 · JP2960](https://www.metmuseum.org/art/collection/search/55736) | 凱風快晴 · *South Wind, Clear Sky (Gaifū kaisei)*, 별칭 *Red Fuji* | 25.4 × 37.8cm | [55736](https://collectionapi.metmuseum.org/public/collection/v1/objects/55736) · [DP141053.jpg](https://images.metmuseum.org/CRDImages/as/original/DP141053.jpg) · 3905 × 2674px |
| [산 아래 소나기 · JP2961](https://www.metmuseum.org/art/collection/search/56229) | 山下白雨 · *Storm below Mount Fuji (Sanka no haku u)* | 25.4 × 37.5cm | [56229](https://collectionapi.metmuseum.org/public/collection/v1/objects/56229) · [DP141054.jpg](https://images.metmuseum.org/CRDImages/as/original/DP141054.jpg) · 3859 × 2636px |

2026-12-27에 세 API의 `objectID`, `accessionNumber`, `isPublicDomain: true`와 `primaryImage`를 확인했다. 표의 JPEG는 해당 `primaryImage`가 가리킨 소장처 공개 원본이다. 세 주소 모두 `images2.metmuseum.org`로 이동해 HTTP 200, `image/jpeg`를 반환했다. 세 파일을 실제로 내려받아 디코딩했다. 같은 제목의 [다른 〈큰 파도〉 인쇄본 JP2972](https://www.metmuseum.org/art/collection/search/56353)도 있어 제목만으로 파일을 식별하기 어렵다.

## 직접 관찰한 차이

원본의 여백을 포함한 전체 화면을 가로 240px와 1200px로 열어 비교했다. 좌표는 파일 왼쪽 위에서 오른쪽과 아래로 잰 대략적인 비율이다. 관람객의 시선이나 실제 강연장 가독성은 측정하지 않았다.

| 작품 | 240px에서도 구분한 형태 | 1200px에서 확인한 세부 |
| --- | --- | --- |
| 큰 파도 | 왼쪽에서 오른쪽으로 말리는 큰 물결 아래, 회색 하늘과 배 사이에 흰 삼각형이 보인다. 후지산 꼭대기는 가로 64%, 세로 65% 부근이다. | 산 바로 앞을 가로지르는 배가 산 밑동을 가린다. 그보다 왼쪽에 있는 더 큰 흰 삼각형은 아래로 거품이 이어지는 앞쪽 파도다. |
| 붉은 후지 | 오른쪽 위의 봉우리(75%, 19%)에서 긴 비탈이 왼쪽 아래까지 이어진다. 넓은 주홍색 산비탈 왼편으로 흰 구름이 여러 줄 수평으로 뻗는다. | 왼쪽 아래의 어두운 띠는 작은 삼각형들이 빽빽하게 모인 모습이다. 꼭대기에서 밝은 줄이 아래로 갈라져 내려온다. |
| 산 아래 소나기 | 봉우리(68%, 15%) 아래로 산비탈이 어둡게 펼쳐진다. 오른쪽 아래를 가로지르는 가느다란 붉은 선이 꺾이고 갈라진다. | 흰 구름의 가장자리가 둥글게 말리며 산 양쪽 중턱 뒤로 이어진다. 번개는 어두운 산 아래쪽에만 있고 정상에 닿지 않는다. |

## 소장처 해설과 해석의 한계

- [JP1847의 작품 소개 첫 문단](https://www.metmuseum.org/art/collection/search/45434)은 원근법과 파도의 오목한 공간이 후지산을 작게 보이게 한다고 설명한다. 흰 삼각형 두 개의 모양이 닮았다는 관찰만으로 작가가 의도한 상징까지 확정할 수는 없다.
- [JP2960의 작품 소개 첫 문단](https://www.metmuseum.org/art/collection/search/55736)은 작은 삼각형을 나무로 읽고 초가을 새벽에 산이 붉게 보인다는 이야기를 소개한다. 그림이 만들어진 정확한 계절·시각을 입증하지 않는다.
- [JP2961의 작품 소개 첫 문단](https://www.metmuseum.org/art/collection/search/56229)은 오래 서 있는 산과 한순간의 번개를 대비해 해석한다. 두 산 그림의 봉우리 위치와 구름 모양도 다르다. 고정된 자리에서 날씨가 변하는 순서대로 그렸다는 근거는 없다.
- [메트로폴리탄미술관의 〈큰 파도〉 연구](https://www.metmuseum.org/essays/hokusai-great-wave)에서 JP1847 도판 뒤 분광 분석 설명과 마지막 문단은 두 청색 안료의 혼합·겹인쇄와 장인들의 역할을 다룬다. JPEG의 색만으로 안료나 판본의 선후 관계를 판별할 수 없다.

## 이미지 재배포 근거

[미술관 이미지 정책](https://www.metmuseum.org/policies/image-resources)의 *Open Access policy* 및 *Access images of artworks in the public domain*은 공개 대상 고해상도 이미지의 다운로드·공유·재가공을 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)으로 허용한다. [미술관 FAQ](https://www.metmuseum.org/policies/frequently-asked-questions-image-and-data-resources)의 강연 사용, 출처 표시, 부분 도판, 이미지 가공 문답에 따르면 상업·비상업 용도로 별도 허가나 비용 없이 쓸 수 있다. 출처와 부분 확대 여부 표시는 권장 사항이다. 이 확인은 위 세 JPEG에 한정하며, 웹페이지 해설·연구 도판·미술관 상표까지 포함하지 않는다.

미술관이 권장하는 출처 표기는 *The Metropolitan Museum of Art, New York*에 각 작품의 `Credit Line`을 이어 쓴다. JP1847은 *H. O. Havemeyer Collection, Bequest of Mrs. H. O. Havemeyer, 1929*, JP2960과 JP2961은 *Henry L. Phillips Collection, Bequest of Henry L. Phillips, 1939*다. 이 연도는 기증 기록에 해당한다.

## 제작 파일을 정할 때

총괄은 미술관의 세 작품 페이지와 CC0 정책, API의 소장 번호와 크레디트를 대조했다. 240px에서도 서로 다른 구도를 구별했다. API의 `primaryImageSmall` JPEG는 각각 600×403, 599×410, 599×409px에 그친다. 실제 1280px 화면에서 구름과 배처럼 작은 단서까지 확대할 가능성이 있어 `primaryImage`를 선택했다. 아래 값은 2026-12-27 수신한 원본을 식별하는 SHA-256이다.

| 파일 | SHA-256 |
| --- | --- |
| DP130155.jpg | `530cef0c7f4b516e5a0aea566cbf2616711bfde0d2e341bb94b14756094d682a` |
| DP141053.jpg | `21b8bde354f9f8a09e7b000bc9447a4a1a3bca30a585bf7b345f0680a7d25ee5` |
| DP141054.jpg | `96edb9de4c613094d47188cc5e9b45e4fa3eddcbad12adc4384e3c0d93cefb3a` |

첫 수선소 비교의 검토를 시작하기 전에 강연용 새 과제와 판정 규칙을 별도로 준비했다. `lab.signature`로 계산한 입력 해시는 각각 `ca2c925168d6104b74709438b6d90bc825eaec55e83fe7ca6037d7c7f2c197fc`(요청과 작품)와 `4f775ddb7c2ee566c238d09fab735eaf4e092434d6a72865988046aa9be08d7c`(검토 계획)이다. 내용은 제작자에게 정답이 노출되지 않도록 판정 후에 공개한다.
