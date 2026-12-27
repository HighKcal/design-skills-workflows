"""Check a candidate against both handoff records, without opening any review state."""
import argparse
from pathlib import Path
import re

import lab


def match(candidate: Path, records: list[Path], *, frozen=None):
    digest = lab.signature(candidate)
    lab.check(records, "확인할 기록이 없습니다.")
    for file in records:
        lab.check(file.is_file() and file == file.resolve(), f"기록 경로 확인 • {file}")
        stamps = re.findall(r"`([0-9a-fA-F]{50,})`", file.read_text())
        lab.check(all(len(value) == 64 for value in stamps), f"지문 길이 확인 • {file}")
        lab.check(digest in stamps, f"현재 후보 지문 누락 • {file} • {digest}")
    if frozen is not None:
        lab.check(frozen == frozen.resolve() and lab.signature(frozen) == digest,
                  f"동결본과 현재 후보가 다릅니다 • {frozen}")
    return digest


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--frozen", metavar="RUN", help="대조할 runs 아래의 숫자 폴더")
    args = cli.parse_args()
    source = None
    if args.frozen is not None:
        lab.check(re.fullmatch(r"[0-9]+", args.frozen), "회차 번호 확인")
        source = lab.RUNS / args.frozen / "frozen/draft"
    digest = match(lab.ROOT / "draft", [lab.ROOT / name for name in ("NEXT.md", "research/iterations.md")],
                   frozen=source)
    print("후보와 기록 일치" + (f" • 동결본 {args.frozen} 일치" if source else ""))
    print(digest)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        raise SystemExit(str(error)) from None
