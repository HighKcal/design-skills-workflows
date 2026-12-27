# Design-Lab 공통 작업 규칙

이 저장소에서는 앱, 웹, PPT 담당자가 같은 작업 트리와 Git 인덱스를 공유한다. 세 분야의 벤치마크와 연구 방향은 각 담당자가 독립적으로 정한다. 세 채팅과 각 채팅이 위임한 모든 작업에 아래 경계를 적용한다.

## 1. 시작할 때 담당 폴더를 확정한다

| 사용자에게 받은 역할 | 유일한 쓰기 범위 | 먼저 읽을 실행 지시문 |
| --- | --- | --- |
| 앱 · App | `app/` | `app/App_Design_Workflow.txt` |
| 웹 · Web | `web/` | `web/Web_Design_Workflow.txt` |
| 발표자료 · PPT | `ppt/` | `ppt/PPT_Design_Workflow.txt` |

- 사용자가 지정한 역할, 폴더 또는 실행 지시문 경로로 한 곳만 선택한다. 지정이 없거나 서로 모순될 때는 쓰기 전에 담당만 확인한다. 다른 폴더가 비어 있다는 이유로 맡지 않는다.
- 위 세 경로는 저장소 루트 기준이다. 루트 아래에 `design-lab/`을 또 만들지 않는다. 분야별 문서의 상대 경로는 모두 담당 폴더 기준이다.
- 처음과 재개 시 담당 범위, 기존 변경, 해당 지시문, `NEXT.md`가 있으면 그 기록과 `python3 lab.py status` 결과를 확인한다. 중복 작업 중이면 같은 폴더에 두 번째 실행을 시작하지 않는다.

## 2. 쓰기와 실행을 분리한다

- 루트의 공통 파일은 읽기 전용이다. 다른 담당 폴더를 조사 자료, 작업 공간, 의존성 경로나 임시 저장소로 사용하지 않는다. 공통 수정이 필요하면 자기 `NEXT.md`에 제안과 이유를 남긴다.
- Git 작업을 제외한 명령은 매번 담당 폴더를 작업 디렉터리로 지정한다. 환경, 패키지, 잠금 파일, 테스트, 생성물, 실험 기록, 서버 로그도 그 안에 둔다. 상위 경로, 심볼릭 링크, 자동으로 상위 워크스페이스를 찾아가는 도구로 범위를 넘지 않는다.
- 포매터와 자동 수정기는 개별 대상에만 실행한다. 다른 채팅의 서버, 브라우저, 포트, 프로세스와 잠금을 건드리지 않는다. 포트가 사용 중이면 다른 빈 포트를 선택한다. 시작한 프로세스만 정리한다.
- 하위 에이전트에도 같은 경계와 더 좁은 파일 목록을 전달한다. 같은 파일을 동시에 고치지 않는다. Git 쓰기는 해당 채팅의 총괄 담당자만 수행한다.
- 시작 전부터 있던 사용자 변경과 작성 주체가 불분명한 변경은 보존한다. 같은 파일에 섞이면 그 파일의 편집과 커밋만 보류하고 독립된 작업을 계속한다. 다른 폴더가 변경되어 있어도 정리하거나 되돌리지 않는다.

## 3. 담당 변경을 검증하고 직접 푸시한다

사용자는 세 담당자가 [HighKcal/design-skills-workflows](https://github.com/HighKcal/design-skills-workflows)의 `main`에 검증된 자기 변경을 커밋하고 푸시하도록 허용했다. 각 지시문의 외부 게시 제한에서 이 저장소로의 Git 푸시는 제외한다. 공개 저장소라는 이유로 푸시를 생략하거나 매번 다시 묻지 않는다.

1. 루트 저장소 하나만 쓴다. 담당 폴더에 별도 저장소를 만들지 않는다. 작업 전 루트에서 `track`을 자기 폴더명으로 설정한 뒤 `git status --short --untracked-files=all -- "$track/"`, `git diff -- "$track/"`, `git diff --cached -- "$track/"`로 기존 변경을 확인한다.
2. 기능, 재현 가능한 실험, 검증한 스킬 개선 등 의미 있는 단위마다 테스트하고 변경 내용을 검토한다. 소스, 테스트, 공개 가능한 근거와 문서를 선별한다. 비밀정보, 개인 자료, 재배포할 수 없는 원본, 가상환경, 의존성 캐시, `.lab.lock`, 임시 렌더링, 원시 로그는 제외한다.
3. 이번에 직접 변경한 **개별 파일**만 지정한다. `git commit --only`는 지정한 파일의 작업 트리 내용 전체를 담는다. 사용자 수정 또는 기존 스테이징이 섞인 파일은 제외한다. 삭제나 이름 변경은 대상이 모두 자기 범위인지 확인하고 이전 경로도 포함한다.
4. 아래 순서로 Git 쓰기만 직렬화한다. 조사, 제작, 테스트 중에는 잠금을 잡지 않는다. 푸시는 커밋 이력을 전송하므로 원격과 로컬의 출발점이 같은지, 전송할 커밋이 정확히 하나이고 경로가 맞는지 확인한다.

### 공유 저장소에서의 커밋과 푸시

저장소 루트의 Bash에서 아래 두 블록을 같은 셸로 실행한다. 첫 블록은 웹 담당의 예시다. 반드시 실제 담당, 메시지와 검토한 파일 목록으로 바꾼다.

```bash
track=web
msg='검색 화면에서 긴 제목 줄바꿈 수정'
paths=('web/src/Search.tsx' 'web/tests/search.spec.ts')
```

```bash
(
  set -euo pipefail
  case "${track:-}" in app|web|ppt) ;; *) exit 2 ;; esac
  [[ -n "${msg:-}" && "${#paths[@]}" -gt 0 ]]
  [[ "$(git rev-parse --show-toplevel)" == "$(pwd -P)" ]]
  [[ -d "$track" && ! -L "$track" ]]
  exec 9<"$(git rev-parse --git-common-dir)"
  flock -w 30 9 || exit 75

  [[ "$(git symbolic-ref --short HEAD)" == main ]]
  for op in MERGE_HEAD REBASE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-merge rebase-apply sequencer; do
    [[ ! -e "$(git rev-parse --git-path "$op")" ]]
  done
  [[ -z "$(git ls-files --unmerged)" ]]
  url=$(git remote get-url --all origin)
  [[ "$url" == "$(git remote get-url --push --all origin)" ]]
  case "${url%.git}" in
    https://github.com/HighKcal/design-skills-workflows|git@github.com:HighKcal/design-skills-workflows|ssh://git@github.com/HighKcal/design-skills-workflows) ;;
    *) echo "origin 주소 확인 필요" >&2; exit 2 ;;
  esac
  for file in "${paths[@]}"; do
    [[ "$file" == "$track/"* && ! -d "$file" && ! -L "$file" ]]
    [[ "$(realpath -m -- "$file")" == "$(pwd -P)/$file" ]]
  done

  remote_main() { git ls-remote --exit-code --refs origin refs/heads/main | cut -f1; }
  base=$(git rev-parse --verify HEAD)
  [[ "$base" == "$(remote_main)" ]] || { echo "로컬과 원격 이력 확인 필요" >&2; exit 3; }
  git --literal-pathspecs diff --cached --quiet -- "${paths[@]}"
  git --literal-pathspecs add -- "${paths[@]}"
  git --literal-pathspecs diff --quiet -- "${paths[@]}"
  git --literal-pathspecs commit --only -m "${track}: ${msg}" -- "${paths[@]}"
  new=$(git rev-parse --verify HEAD)
  [[ "$(git show -s --format=%P "$new")" == "$base" ]]
  python3 - "$new" "${paths[@]}" <<'PY'
import os, subprocess, sys
changed = subprocess.check_output([
    'git', 'diff-tree', '--no-commit-id', '--no-renames', '--name-only',
    '-r', '-z', sys.argv[1]
]).rstrip(b'\0').split(b'\0')
if not all(changed) or not set(changed).issubset(set(map(os.fsencode, sys.argv[2:]))):
    sys.exit('예상 밖의 파일이 있어 푸시를 중단함')
PY
  git push --no-follow-tags --no-recurse-submodules origin "$new:refs/heads/main"
  [[ "$(remote_main)" == "$new" ]]
  git show -1 --format='%h %s' --name-only "$new"
)
```

## 4. 충돌과 재개

- 잠금은 이 절차를 따르는 채팅 간에만 유효하다. 30초 대기 후 종료 코드 75가 나오면 잠시 뒤 최신 상태를 확인하고 재시도한다. 다른 프로세스의 잠금 파일을 삭제하지 않는다.
- 푸시 응답이 끊기면 원격 `main`을 다시 조회한다. 이미 반영된 커밋은 중복 생성하지 않는다. 아직 원격이 직전 기준점이고 내 커밋 하나만 남았다면 같은 잠금 안에서 부모와 경로를 재검증하고 그 커밋만 일반 푸시한다.
- 원격이 앞섰거나 다른 미푸시 커밋·충돌이 있으면 해당 Git 쓰기만 멈춘다. 로컬 변경과 커밋을 보존하고 담당 폴더의 `NEXT.md`에 상황과 재개 조건을 기록한다. 다른 독립 작업은 계속한다.
- 전체 추가, 폴더 단위 추가, 경로 없는 커밋, `commit -a`, `--amend`, `reset`, `restore`, `clean`, `stash`, 브랜치 전환, `pull`, 병합, 리베이스, 강제 푸시, 공유 설정과 훅 변경을 자동으로 수행하지 않는다.
- 보고에는 담당 폴더, 검증 결과, 커밋 ID, 원격 반영 여부와 다음 행동을 간단히 적는다.
