"""Check literal characters in one line against one local typeface, before typesetting."""
from argparse import ArgumentParser
import json
from pathlib import Path
import subprocess


def inspect_title(font, title):
    if not title.strip() or len(title.splitlines(keepends=False)) != 1 or not title.isprintable():
        raise ValueError("한 줄짜리 제목을 입력하세요.")
    path = Path(font).resolve(strict=True)
    pattern = subprocess.run(
        ["fc-query", "--index", "0", "--format", r"%{family[0]}\n%{style[0]}\n%{charset}", path],
        text=True, check=True, capture_output=True
    ).stdout
    family, style, codes = pattern.splitlines()
    ranges = []
    for token in codes.split():
        first, _, last = token.partition("-")
        ranges.append((int(first, 16), int(last or first, 16)))
    if not ranges:
        raise ValueError("글꼴의 문자 목록을 읽지 못했습니다.")
    missing = [c for c in dict.fromkeys(title)
               if not any(first <= ord(c) <= last for first, last in ranges)]
    return {
        "title": title, "family": family, "style": style,
        "missing": [{"letter": c, "code": f"U+{ord(c):04X}"} for c in missing],
    }


if __name__ == "__main__":
    parser = ArgumentParser(description="선택한 글꼴 파일의 첫 서체에서 찾지 못한 입력 문자를 보고합니다.")
    parser.add_argument("font", type=Path)
    parser.add_argument("title")
    args = parser.parse_args()
    try:
        result = inspect_title(args.font, args.title)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        parser.error(str(error))
    print(json.dumps(result, ensure_ascii=False, indent=2))
