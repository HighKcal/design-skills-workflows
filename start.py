#!/usr/bin/env python3
"""Ubuntu에서 분야별 Codex 작업을 시작한다. Python 3.10 이상."""
import argparse
import fcntl
import math
import os
from pathlib import Path
import shlex
import shutil
import signal
import subprocess
import sys
from contextlib import suppress

ROOT = Path(__file__).resolve().parent
NAMES = {"app": "App", "web": "Web", "ppt": "PPT"}


def run_once(command, folder, prompt, minutes):
    # stdout은 Codex의 최종 답변용으로 남기고, 중간 기록은 stderr로 보낸다.
    process = subprocess.Popen(
        command, cwd=folder, stdin=subprocess.PIPE, start_new_session=True
    )
    try:
        process.communicate(input=prompt.encode("utf-8"), timeout=minutes * 60)
        return process.returncode
    except subprocess.TimeoutExpired:
        print(f"{minutes:g}분 제한에 도달해 중단합니다. 다음 실행에서 기록을 확인하세요.",
              file=sys.stderr)
        code = 124
    except KeyboardInterrupt:
        code = 130
    # 이 실행에서 만든 프로세스 그룹만 종료한다.
    with suppress(ProcessLookupError):
        os.killpg(process.pid, signal.SIGTERM)
    with suppress(subprocess.TimeoutExpired):
        process.wait(timeout=5)
    with suppress(ProcessLookupError):
        os.killpg(process.pid, signal.SIGKILL)
    process.wait()
    return code


def main():
    parser = argparse.ArgumentParser(
        description="분야별 폴더에서 Codex를 엽니다. 대화형에서는 표시된 /goal 문장을 입력하세요."
    )
    parser.add_argument("track", choices=NAMES, help="실행할 분야")
    parser.add_argument("--once", action="store_true", help="비대화형으로 최대 한 회차만 실행")
    parser.add_argument("--timeout-minutes", type=float, metavar="MIN",
                        help="--once 실행 제한 시간(분), 기본 90")
    parser.add_argument("--dry-run", action="store_true", help="Codex 호출 없이 명령과 지시문 확인")
    args = parser.parse_args()
    minutes = args.timeout_minutes
    if minutes is not None and (not args.once or not math.isfinite(minutes * 60) or minutes <= 0):
        parser.error("--timeout-minutes는 --once에서만 양수로 지정하세요.")
    minutes = minutes or 90

    folder = ROOT / args.track
    workflow = folder / f"{NAMES[args.track]}_Design_Workflow.txt"
    if folder.is_symlink() or workflow.is_symlink() or not workflow.is_file():
        parser.error(f"워크플로우 원본을 찾을 수 없습니다. 압축을 모두 풀고 확인하세요. {workflow}")
    command = ["codex", "--search", "--sandbox", "workspace-write", "--ask-for-approval"]
    if args.once:
        command += ["never", "exec", "--skip-git-repo-check", "-"]
        prompt = (
            f"{workflow.name} 전체를 읽고 작업 폴더의 실제 진행 기록에서 재개해줘. "
            "이번 실행은 최대 한 회차야. 진행 중인 회차가 있으면 그 회차만 마무리하고, "
            "없으면 새 회차 하나만 진행해. 반복 지시는 다음 실행으로 넘겨. "
            f"실행 제한은 {minutes:g}분이므로 중간 결과를 수시로 저장해. "
            "완료하거나 더 진행할 수 없으면 근거와 재개 지점을 기록하고 종료해. "
            "스스로 실행기를 다시 호출하거나 예약을 추가하지 마."
        )
    else:
        command += ["on-request", "--no-alt-screen"]
        prompt = f"/goal {workflow.name} 전체를 실행하고, 기존 기록에서 재개해 독립적으로 개선을 반복해줘."

    if args.dry_run:
        print(f"작업 폴더  {folder}\n실행 명령  {shlex.join(command)}")
        print("표준 입력" if args.once else "Codex에 붙여넣을 문장")
        print(prompt)
        return 0
    binary = shutil.which("codex")
    if not binary:
        parser.error("PATH에서 codex를 찾을 수 없습니다. Codex CLI 설치를 확인하세요.")
    command[0] = os.path.abspath(binary)
    if not args.once and not (sys.stdin.isatty() and sys.stdout.isatty()):
        parser.error("대화형 모드는 터미널에서 실행하세요. 비대화형 실행에는 --once를 쓰세요.")

    # 폴더 자체를 잠그므로 잠금 파일이 남지 않는다. 다른 분야는 동시에 실행할 수 있다.
    fd = os.open(folder, os.O_RDONLY | os.O_DIRECTORY)
    try:
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print(f"{args.track} 분야가 이미 이 실행기로 작동 중입니다.", file=sys.stderr)
            return 75
        if args.once:
            return run_once(command, folder, prompt, minutes)
        print("열리는 Codex 대화창에 다음 한 줄을 붙여넣으세요.", prompt,
              sep="\n", flush=True)
        return subprocess.call(command, cwd=folder)
    finally:
        os.close(fd)


if __name__ == "__main__":
    try:
        status = main()
    except KeyboardInterrupt:
        status = 130
    except OSError as exc:
        print(f"실행 오류 · {exc}", file=sys.stderr)
        status = 1
    sys.exit(status if status >= 0 else 128 - status)
