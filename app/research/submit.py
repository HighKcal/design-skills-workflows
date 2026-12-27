"""Preserve each maker's first render and one delivery, without overwriting either."""
import argparse
import hashlib
import os
import sys
from pathlib import Path

from lab import ROOT, check


def submit(path: Path, stage: str) -> str:
    path = path.absolute()
    check(path.parent.parent == ROOT / ".local" and path.resolve() == path, "제작자 전용 경로가 필요합니다.")
    check(path.is_file() and path.stat().st_size, "파일이 비어 있거나 없습니다.")
    check(stage in ("first", "delivery"), "제출 단계 확인")
    folder = path.parent / "submissions"
    check(not folder.is_symlink(), "제출 경로 확인")
    folder.mkdir(exist_ok=True)
    if stage == "delivery":
        initial = folder / "first" / path.name
        check(initial.resolve() == initial and initial.is_file(), "같은 이름의 최초 구현본을 먼저 보존하세요.")
    # mkdir is exclusive. Never replace a previous submission with a later repair.
    dest = folder / stage
    dest.mkdir()
    target = dest / path.name
    data = path.read_bytes()
    check(data, "빈 제출본입니다.")
    with target.open("xb") as handle:
        handle.write(data)
        os.fchmod(handle.fileno(), 0o400)
    return hashlib.sha256(data).hexdigest()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("file", type=Path)
    cli.add_argument("stage", choices=("first", "delivery"))
    args = cli.parse_args()
    try:
        print(args.stage, submit(args.file, args.stage))
    except (OSError, ValueError) as error:
        sys.exit(f"제출 보류 • {error}")


if __name__ == "__main__":
    main()
