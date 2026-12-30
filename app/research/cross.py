"""Check four deliveries, then copy one anonymous work per side for review."""
import argparse
import json
from itertools import product
import os
from pathlib import Path
import re
import shutil
import sys
from tempfile import TemporaryDirectory
from zlib import crc32

import lab
from research import firstlook
from research.firstlook import screen

SLOTS = ("01", "02")


class LayoutError(ValueError):
    """A validation message that does not disclose source names or paths."""


def require(ok, reason):
    if not ok:
        raise LayoutError(reason)


def _run(number: str):
    require(re.fullmatch("[0-9]+", number), "회차 번호 확인")
    run = lab.RUNS / number
    state = run / "state.json"
    require(state.resolve() == state and state.is_file(), "회차 경로 확인")
    record = lab.read(run)
    require(record["id"] == number and record.get("decision") != "invalid", "회차 기록 확인")
    return run, record


def _local(path: Path):
    path = lab.ROOT / path
    require(path.parent == lab.ROOT / ".local" and not path.is_symlink() and
            path.resolve() == path, "전용 폴더 경로 확인")
    return path


def _size(path: Path):
    size, data = screen(path)
    # Pillow's info/text dictionaries omit e.g. tIME, private chunks and trailing data.
    pos = 8
    allow_depth = True
    while pos + 12 <= len(data):
        kind = data[pos+4:pos+8]
        end = pos + 8 + int.from_bytes(data[pos:pos+4], "big")
        checksum = crc32(memoryview(data)[pos+4:end]).to_bytes(4, "big")
        require(checksum == data[end:end+4], "PNG 손상 확인")
        if kind == b"IEND" and end == pos + 8 and end + 4 == len(data):
            return size
        if kind == b"sBIT":
            # Android emits the full significant bit depth of 8-bit RGB(A). Keep
            # accepting only that fixed payload, once, before palette and pixels.
            depth, colour = data[24:26]
            channels = {2: 3, 6: 4}.get(colour)
            require(allow_depth and depth == 8 and channels is not None
                    and data[pos+8:end] == bytes([depth]) * channels, "PNG 유효 비트 수 확인")
        else:
            require(kind in (b"IHDR", b"PLTE", b"IDAT", b"pHYs", b"sRGB", b"gAMA", b"cHRM"),
                    "PNG 부가 정보 확인")
        if kind in (b"sBIT", b"PLTE", b"IDAT"):
            allow_depth = False
        pos = end + 4
    raise LayoutError("PNG 끝부분 확인")


def _works(sides, views=None):
    """Validate both 2 × 2 layouts. Only common relative filenames may reach reviewers."""
    names = {"views": sorted(views)} if views is not None else {}
    sizes = {}
    works = {}
    for side in sides:
        for part in ("out", "views"):
            parent = side / part
            require(parent.resolve() == parent and sorted(p.name for p in parent.iterdir()) == list(SLOTS),
                    "각 조건에 작품 두 개가 필요합니다.")
            for slot in SLOTS:
                folder = parent / slot
                stamp = lab.signature(folder)
                files = sorted(p.relative_to(folder).as_posix() for p in folder.rglob("*") if p.is_file())
                require(files == names.setdefault(part, files), "작품별 파일명이나 장면 목록이 다릅니다.")
                if part == "views":
                    for name in files:
                        require(re.fullmatch(r"(?:[-_A-Za-z0-9]+/)*[-_A-Za-z0-9]+\.png", name),
                                "상대 PNG 경로 확인")
                        size = _size(folder / name)
                        require(size == sizes.setdefault(name, size), "대응하는 장면의 크기가 다릅니다.")
                works[side.name, slot, part] = folder, stamp, files
    return works


def verify(number: str, makers: list[Path], views: list[str]):
    run, _ = _run(number)
    makers = [_local(p) for p in makers]
    require(len(makers) == len(set(makers)) == 4, "서로 다른 네 제작 폴더가 필요합니다.")
    require(views and len(set(views)) == len(views), "장면 누락 또는 중복")
    sides = ("before", "after")
    works = _works([run / name for name in sides], views)
    for maker, (side, slot) in zip(makers, product(sides, SLOTS)):
        saved = maker / "submissions/delivery"
        require(saved.resolve() == saved and lab.signature(saved) == works[side, slot, "out"][1],
                "제출본과 원본 결과가 다릅니다.")


def split(number: str, left: str, right: str, dest: Path):
    run, state = _run(number)
    require(left in SLOTS and right in SLOTS, "작품 번호 확인")
    dest = _local(dest)
    pair = run / "pair"
    require(state["stage"] in ("reviewing", "revealed", "closed") and
            lab.signature(pair) == state["outputs"]["pair"], "익명 사본 지문 확인")
    works = _works([pair / tag for tag in "AB"])
    dest.parent.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=dest.parent) as tmp:
        packet = Path(tmp) / "packet"
        packet.mkdir(mode=0o700)
        for tag, slot in zip("AB", (left, right)):
            for part in ("out", "views"):
                source, stamp, files = works[tag, slot, part]
                target = packet / tag / part
                for name in files:
                    path = target / name
                    path.parent.mkdir(parents=True, exist_ok=True)
                    with (source / name).open("rb") as src, path.open("xb") as out:
                        shutil.copyfileobj(src, out)
                require(lab.signature(target) == stamp, "복사본 불일치")
        require(lab.signature(pair) == state["outputs"]["pair"], "복사 도중 원본 변경")
        for path in [*packet.rglob("*"), packet]:
            os.utime(path, (0, 0), follow_symlinks=False)
        # Reserve a new name exclusively. On Linux rename the complete packet over
        # our own empty directory, never a pre-existing reviewer folder.
        dest.mkdir(mode=0o700)
        try:
            packet.rename(dest)
        except OSError:
            dest.rmdir()
            raise


def exposures(number: str, view: str, readers: list[Path]):
    """Index one-screen answers by first exposure, before any design labels are revealed."""
    run, state = _run(number)
    pair = run / "pair"
    require(state["stage"] in ("reviewing", "revealed", "closed") and
            lab.signature(pair) == state["outputs"]["pair"], "익명 사본 지문 확인")
    readers = [_local(p) for p in readers]
    require(len(set(readers)) == len(readers) == 8, "서로 다른 검토 폴더 여덟 곳이 필요합니다.")
    require(re.fullmatch(r"(?:[-_A-Za-z0-9]+/)*[-_A-Za-z0-9]+\.png", view), "한 장의 상대 경로 확인")
    drawings = {tag + slot: firstlook.stamp(screen(pair / tag / "views" / slot / view)[1])
                for tag, slot in product("AB", SLOTS)}
    groups = set()
    result = {"first": {}, "second": {}, "preference": {}}
    # Command-line pairs follow the viewing plan. The results carry explicit cell names.
    for i, (a, b) in enumerate((("01", "01"), ("02", "02"), ("01", "02"), ("02", "01"))):
        two = readers[2*i:2*i+2]
        records, identical = firstlook.paired(*two)
        group = records[0][0]["group"]
        require(group not in groups, "한 검토 쌍은 한 번만 사용합니다.")
        groups.add(group)
        works = {"A": "A"+a, "B": "B"+b}
        for folder, (info, _) in zip(two, records):
            require("records" in info and not any(k in info for k in ("goal", "later", "revisit")),
                    "한 장씩 제출 시점을 확인한 검토만 묶습니다.")
            order = [works[tag] for tag in info["order"]]
            require(info["frames"] == [drawings[key] for key in order], "작품과 실제로 본 그림의 대응 확인")
            for step, work, index in (("first", order[0], "01"), ("second", order[1], "02")):
                result[step].setdefault(work, []).append(folder.name + "/" + index + ".md")
        left, right = (answer for _, answer in records)
        result["preference"]["A"+a+"-B"+b] = left if left == right and not identical else "unknown"
    return result


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    check = commands.add_parser("check")
    check.add_argument("number")
    check.add_argument("makers", nargs=4, type=Path, help="before 01, 02, after 01, 02 순서")
    check.add_argument("--views", nargs="+", required=True)
    copy = commands.add_parser("split")
    copy.add_argument("number")
    copy.add_argument("left", choices=SLOTS)
    copy.add_argument("right", choices=SLOTS)
    copy.add_argument("dest", type=Path)
    notes = commands.add_parser("exposures")
    notes.add_argument("number")
    notes.add_argument("view", help="views/작품번호 아래의 상대 경로")
    notes.add_argument("readers", type=Path, nargs=8, help="11, 22, 12, 21 각 두 명")
    args = parser.parse_args(argv)
    try:
        if args.action == "check":
            verify(args.number, args.makers, args.views)
            print("네 제출본 및 장면 목록·크기 일치 • 장면 의미는 별도로 확인하세요.")
        elif args.action == "exposures":
            print(json.dumps(exposures(args.number, args.view, args.readers), ensure_ascii=False))
        else:
            split(args.number, args.left, args.right, args.dest)
            print("익명 검토용 두 작품 복사 및 지문 확인")
    except (OSError, ValueError, TypeError, KeyError, RuntimeError, SyntaxError) as error:
        # File errors and lab.signature may include identifying paths.
        reason = str(error) if isinstance(error, LayoutError) else "경로·형식·기록 확인"
        sys.exit(f"교차 검토 준비 중단 • {reason}")


if __name__ == "__main__":
    main()
