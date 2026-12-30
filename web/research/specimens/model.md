# 촬영실 세 곳의 원본 만들기

[모델](model.py)은 작업실의 빛을 비교할 수 있도록 만든 가상의 공간 세 곳이다. 렌더링된 설치 예시를 웹 브라우저와 직접 파일에서 그대로 읽는다. 웹사이트 사용에는 Blender나 Python이 필요 없다. 생성 과정에 인터넷 사진이나 기존 3D 파일을 넣지 않았다.

- [아침](rooms/dawn.webp)은 창살 너머의 낮은 빛과 파란 의자, 촬영용 조명과 작은 소품을 따로 배치했다. 긴 그림자와 의자에 걸친 창의 모양이 함께 보인다.
- [한낮](rooms/noon.webp)은 아치 모양의 깊은 벽과 타일, 두 높이의 받침대, 선인장과 파란 항아리를 그렸다. 밖에 놓은 파란 면은 바다를 연출한 배경이다.
- [해 질 무렵](rooms/dusk.webp)은 바닥과 벽이 둥글게 이어지는 붉은 세트다. 왼쪽에서 원형 조명을 비추고 금속 고리와 구에 긴 흰 광원이 비친다.

이름과 렌더링은 분위기 예시다. 모델의 바닥 전체가 대여용 직사각형이라는 뜻은 아니다. 도면에는 장비와 소품을 치우고 확보할 수 있다고 가정한 부분만 쓴다. 실측이나 일조 시간의 증거로 사용할 수 없다. [실제 스튜디오 문의·후기](studios.md)와 분리한다.

## 선택 사항 · 재생성

Linux x86-64에서 설치한 [bpy 4.5.18](https://pypi.org/project/bpy/4.5.18/)과 Python 3.11.18, NumPy 1.26.4로 확인했다. 기존 브라우저 도구와 분리해 `web/` 안에서 다음과 같이 설치했다. 이미 이 환경이 있으면 설치를 건너뛴다. `uv`와 처음 한 번의 다운로드가 필요하다.

```bash
set -euo pipefail
[[ -d .local && ! -L .local && ! -e .local/stage3d ]]
./with-env mkdir .local/stage3d
export UV_PYTHON_INSTALL_DIR="$PWD/.local/stage3d/python" UV_CACHE_DIR="$PWD/.local/stage3d/cache" UV_PYTHON_BIN_DIR="$PWD/.local/stage3d/bin" UV_TOOL_DIR="$PWD/.local/stage3d/tools" UV_LINK_MODE=copy UV_NO_CONFIG=1 UV_NO_PROGRESS=1
./with-env uv python install 3.11.18 --no-bin
./with-env uv venv .local/stage3d/venv --no-project --managed-python --python 3.11.18
./with-env uv pip install --python .local/stage3d/venv/bin/python --only-binary :all: 'bpy==4.5.18' 'numpy==1.26.4'
./with-env .local/stage3d/venv/bin/python -c 'import bpy;print(bpy.app.version_string,bpy.app.build_options.cycles)'
```

브라우저 파일에 덮어쓰지 않고 새 폴더에서 렌더링한다. 첫 확인에는 각 명령 끝에 `--width 800 --samples 8`을 붙여도 된다.

```bash
set -eu
./with-env mkdir -p work/spaces
dir=$(./with-env mktemp -d work/spaces/rooms-XXXXXXXX)
for room in dawn noon dusk; do
  ./with-env .local/stage3d/venv/bin/python research/specimens/model.py "$room" "$dir/$room.webp"
done
```

기본값은 CPU 네 스레드와 Cycles, 최대 72샘플, 1600×1152, WebP 품질 94다. 바이트 일치 여부를 검토할 때는 저장한 원본을 사용한다. 렌더러·CPU·라이브러리가 달라지면 새 파일이 다를 수 있다. 출력 경로는 `work/` 아래 실재하는 폴더의 새 WebP 하나만 허용한다. 기존 파일, 없는 경로, 잘못된 확장자, 허용 범위 밖의 폭 두 건과 샘플 수를 거부하는 것을 확인했다.
