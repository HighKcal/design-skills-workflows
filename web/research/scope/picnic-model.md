# 둘이서 소풍 · 그림 원본

[모델](../specimens/picnic.py)은 대여 장비 세 종류 중 두 개씩을 골라 다른 자리에 놓은 정물이다. [공통 도구](../specimens/stage.py)로 3차원 물체와 조명, 카메라를 만들었다. 바구니는 가로 세로로 엮고 가죽과 금속 고리를 달았다. 매트의 표면에 두 방향의 줄을 칠해 겹친 곳을 진하게 했다. 머그의 테두리와 꽃도 각각 모델링했다. 바깥 사진, 스캔 자료, 다른 사람의 모델이나 글꼴이 들어가지 않는다.

| 장면 | 매트 | 화면 왼쪽 | 화면 오른쪽 |
| --- | --- | --- | --- |
| [1](picnic/tune.webp) | 초록 | 노란 보온병 | 빨간 라디오 |
| [2](picnic/evening.webp) | 파랑 | 빨간 라디오 | 파란 랜턴 |
| [3](picnic/tea.webp) | 빨강 | 노란 보온병 | 파란 랜턴 |

기본 구성은 바구니와 체크 매트, 두 머그다. 사진이 가리키는 장비 조합과 대여할 조합이 우연히 같을 수 있다. 사진은 색 보증에 쓰지 않는다. 이 표는 그림의 내용만 가리킨다.

## 다시 그리기

웹에서 볼 때에는 세 WebP를 그대로 사용한다. 원본을 다시 만들 때에만 [촬영실의 독립 Python 환경](../specimens/model.md)을 준비한 뒤 `web/`에서 실행한다.

```bash
set -eu
./with-env mkdir -p work/spaces
dir=$(./with-env mktemp -d work/spaces/picnic-XXXXXXXX)
for shot in tune evening tea; do
  ./with-env .local/stage3d/venv/bin/python research/specimens/picnic.py "$shot" "$dir/$shot.webp"
done
```

기본 설정은 bpy 4.5.18, Cycles CPU 네 스레드, 최대 72샘플, 1600×1104, WebP 품질 94다. 구도 확인에는 명령 끝에 `--width 800 --samples 8`을 붙일 수 있다. 기존 파일을 덮지 않는다. 같은 장면도 다시 계산한 픽셀과 부호화한 파일의 바이트가 달라질 수 있다. 재현 시 **웹에서 그대로 읽는 원본**과 **새로 그린 사본**을 구분한다.
