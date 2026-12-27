"""Keep each anonymous first reading separate from a later comparison."""
import argparse
import os
import sys
from pathlib import Path

from lab import ROOT, check


def directory(path: Path) -> Path:
    path = path.absolute()
    check(path.parent == ROOT / ".local" and path.resolve() == path, "독립 검토 폴더가 필요합니다.")
    return path


def records(folder: Path):
    """A dedicated folder, with no answer key, model name or private plan."""
    folder = directory(folder)
    paths = sorted(folder.iterdir())
    check(len(paths) <= 3, "검토 폴더에 다른 파일이 있습니다.")
    result = []
    for i, path in enumerate(paths, 1):
        check(path.is_file() and not path.is_symlink(), "일반 파일만 허용합니다.")
        tag = path.stem[3:]
        choices = ("A", "B") if i < 3 else ("A", "B", "tie", "unknown")
        check(tag in choices and path.name == f"{i:02}-{tag}.md", "기록 순서와 이름 확인")
        check(i != 2 or result[0][0] != tag, "다른 안을 독립적으로 검토하세요.")
        text = path.read_text(encoding="utf-8").strip()
        check(text, "관찰 내용이 비어 있습니다.")
        result.append((tag, text))
    return result


def record(folder: Path, tag: str, text: str, *, verdict=False):
    folder = directory(folder)
    check(text.strip(), "관찰 내용을 입력하세요.")
    folder.mkdir(exist_ok=True)
    entries = records(folder)
    if verdict:
        check(len(entries) == 2, "두 안의 관찰 뒤 한 번만 선택하세요.")
        check(tag in ("A", "B", "tie", "unknown"), "선택 확인")
    else:
        check(len(entries) < 2 and tag in ("A", "B"), "관찰 순서와 안을 확인하세요.")
        check(not entries or tag != entries[0][0], "같은 안을 두 번 기록할 수 없습니다.")
    dest = folder / f"{len(entries)+1:02}-{tag}.md"
    with dest.open("x", encoding="utf-8") as stream:
        stream.write(text.strip() + "\n")
        os.fchmod(stream.fileno(), 0o400)
    return dest.name


def compare(first: Path, second: Path) -> str:
    """Check sensitivity to order, never decide which implementation to ship."""
    x, y = records(first), records(second)
    check(len(x) == len(y) == 3, "두 기록 모두 각 안의 관찰과 별도 판단이 필요합니다.")
    check(x[0][0] != y[0][0], "같은 순서의 기록입니다.")
    a, b = x[2][0], y[2][0]
    if a == b and a in ("A", "B"):
        return f"두 제시 순서에서 {a} 선호 일치 • 구체적 근거를 대조하세요."
    if a == b == "tie":
        return "두 제시 순서에서 동률"
    return "정지 화면 우세 미확인"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest="action", required=True)
    for action in ("observe", "prefer", "compare"):
        sub = subs.add_parser(action)
        sub.add_argument("folder", type=Path)
        if action == "compare":
            sub.add_argument("other", type=Path)
        else:
            choices = ("A", "B") if action == "observe" else ("A", "B", "tie", "unknown")
            sub.add_argument("tag", choices=choices)
    args = parser.parse_args()
    try:
        if args.action == "compare":
            print(compare(args.folder, args.other))
        else:
            print(record(args.folder, args.tag, sys.stdin.read(), verdict=args.action == "prefer"))
    except (OSError, ValueError) as error:
        sys.exit(f"기록 확인 • {error}")


if __name__ == "__main__":
    main()
