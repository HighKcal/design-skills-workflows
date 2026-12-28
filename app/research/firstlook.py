"""Release one unlabeled screen at a time. Only the facilitator maps preferences."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import secrets
import sys

from PIL import Image

from lab import ROOT, check
from research.glance import directory

LOCAL = ROOT / ".local"
QUEUE = LOCAL / "firstlook-queue"
CHOICES = ("first", "second", "tie", "unknown")


def keep(path: Path, data: bytes):
    with path.open("xb") as stream:
        stream.write(data)
        os.fchmod(stream.fileno(), 0o400)


def stamp(data: bytes):
    return hashlib.sha256(data).hexdigest()


def screen(path: Path):
    check(path.is_file() and path.resolve() == path, "누락된 장면이나 링크가 있습니다.")
    data = path.read_bytes()
    with Image.open(io.BytesIO(data)) as image:
        check(image.format == "PNG" and not image.is_animated, "정지 PNG가 필요합니다.")
        image.load()
        check(not image.text and set(image.info) <= {"dpi", "srgb", "gamma", "chromaticity"},
              "파일 안의 추가 정보를 확인하세요.")
        return image.size, data


def private(folder: Path) -> Path:
    folder = directory(folder)
    check(QUEUE.resolve() == QUEUE and folder != QUEUE and
          re.fullmatch(r"[-_a-z0-9]+", folder.name), "독립 폴더 이름 확인")
    dest = QUEUE / folder.name
    check(dest.resolve() == dest, "배정 경로 확인")
    return dest


def prepare(pair: Path, left: Path, right: Path, views: list[str], *, goal=None, revisit=None):
    """Supply matched paths below pair/A and pair/B. Include no subsequent outcomes."""
    pair = pair.absolute()
    check(pair.resolve() == pair and (LOCAL in pair.parents or
          (pair.parent.parent == ROOT / "runs" and pair.name == "pair")), "익명 비교 경로 확인")
    folders = [directory(left), directory(right)]
    check(len(set(folders)) == 2, "서로 다른 폴더가 필요합니다.")
    for folder in folders:
        check(not private(folder).exists() and not folder.exists(), "새 검토 폴더를 지정하세요.")
    check(0 < len(views) <= 49 and len(set(views)) == len(views), "장면 수·중복 확인")
    if revisit is not None:
        check(revisit in ("same", "reverse") and len(views) == 1 and goal is None,
              "재제시는 과제 없이 한 안에 한 장씩 필요합니다.")
    if goal is not None:
        check(len(views) == 2 and goal.strip(), "다음 장의 질문에는 안별로 두 장이 필요합니다.")
    data = {"A": [], "B": []}
    for name in views:
        check(re.fullmatch(r"(?:[-_A-Za-z0-9]+/)*[-_A-Za-z0-9]+\.png", name), "상대 PNG 경로 확인")
        sizes = set()
        for tag in data:
            size, content = screen(pair / tag / name)
            sizes.add(size)
            data[tag].append(content)
        check(len(sizes) == 1, "대응하는 장면의 크기가 다릅니다.")

    group = secrets.token_hex(12)
    order = secrets.choice(["AB", "BA"])
    for folder, assignment in zip(folders, (order, order[::-1])):
        cache = private(folder)
        cache.mkdir(parents=True)
        frames = data[assignment[0]] + data[assignment[1]]
        info = {"group": group, "order": assignment, "frames": list(map(stamp, frames))}
        if revisit is not None:
            info["revisit"] = revisit
        if goal is not None:
            info["goal"] = goal.strip()
        keep(cache / "key.json", json.dumps(info).encode())
        for i, frame in enumerate(frames, 1):
            keep(cache / f"{i:02}.png", frame)
        folder.mkdir()
        expose(folder, 1, info)


def expose(folder, number, info):
    name = f"{number:02}.png"
    path = private(folder) / name
    check(path.resolve() == path, "보관한 장면 경로 확인")
    data = path.read_bytes()
    check(stamp(data) == info["frames"][number-1], "보관한 장면이 바뀌었습니다.")
    keep(folder / name, data)
    if "goal" in info and number in (2, 4):
        return name + "\n" + info["goal"]
    return name


def progress(folder: Path):
    key = private(folder) / "key.json"
    check(key.resolve() == key, "배정 파일 확인")
    info = json.loads(key.read_text())
    frames = info["frames"]
    check(info["order"] in ("AB", "BA") and frames and len(frames) % 2 == 0, "배정 정보 확인")
    files = {p.name: p for p in folder.iterdir()}
    check(all(p.is_file() and not p.is_symlink() for p in files.values()), "일반 파일만 허용합니다.")
    count = 0
    for i, digest in enumerate(frames, 1):
        image = files.pop(f"{i:02}.png", None)
        check(image and stamp(image.read_bytes()) == digest, "장면 누락 또는 변경")
        note = files.pop(f"{i:02}.md", None)
        if not note:
            break
        check(note.read_text().strip(), "빈 관찰")
        count += 1
    if "revisit" in info and count == len(frames):
        check(len(frames) == 2 and info["revisit"] in ("same", "reverse"), "재제시 배정 확인")
        repeated = frames if info["revisit"] == "same" else frames[::-1]
        for i, digest in enumerate(repeated, 3):
            replay = files.pop(f"{i:02}.png", None)
            check(replay and stamp(replay.read_bytes()) == digest, "다시 보는 장면 누락 또는 변경")
    selected = None
    if count == len(frames) and "preference.md" in files:
        selected, _, reason = files.pop("preference.md").read_text().partition("\n")
        check(selected in CHOICES and reason.strip(), "비교 근거 확인")
        if "revisit" in info:
            match, _, body = reason.partition("\n")
            check(match in ("03", "04", "unknown") and body.strip(), "두 장의 대응과 비교 근거 확인")
            info["matched"] = match == ("03" if info["revisit"] == "same" else "04")
    check(not files, "예정에 없는 파일이나 순서입니다.")
    return info, count, selected


def note(folder: Path, number: int, text: str):
    info, count, _ = progress(folder)
    total = len(info["frames"])
    check(text.strip() and number == count + 1 <= total, "현재 장면의 관찰이 필요합니다.")
    keep(folder / f"{number:02}.md", (text.strip() + "\n").encode())
    if number == total:
        if "revisit" in info:
            order = (1, 2) if info["revisit"] == "same" else (2, 1)
            for target, source in enumerate(order, 3):
                data = (folder / f"{source:02}.png").read_bytes()
                check(stamp(data) == info["frames"][source-1], "처음 두 장을 확인하세요.")
                keep(folder / f"{target:02}.png", data)
            return "03.png 다음 04.png도 확인한 뒤 처음 본 순서로 선택하세요."
        return "두 안의 관찰이 끝났습니다. 비교 근거를 별도로 기록하세요."
    return expose(folder, number + 1, info)


def prefer(folder: Path, tag: str, text: str, *, first_again=None):
    info, count, choice = progress(folder)
    check(count == len(info["frames"]) and not choice, "모든 관찰 뒤에 한 번만 비교하세요.")
    check(tag in CHOICES and text.strip(), "판단과 근거 확인")
    if "revisit" in info:
        check(first_again in ("03", "04", "unknown"), "01과 같은 장면 번호를 기록하세요.")
        text = first_again + "\n" + text
    else:
        check(first_again is None, "재제시가 없는 검토입니다.")
    keep(folder / "preference.md", (tag + "\n" + text.strip() + "\n").encode())


def same_pixels(folder: Path, index: int, offset: int):
    # A different encoder, resolution tag or an invisible RGB value can change the file.
    with Image.open(folder / f"{index:02}.png") as a, Image.open(folder / f"{index+offset:02}.png") as b:
        return (a.size == b.size and a.convert("RGBA").convert("RGBa").tobytes() ==
                b.convert("RGBA").convert("RGBa").tobytes())


def paired(left: Path, right: Path):
    records = []
    for folder in (left, right):
        info, _, selected = progress(folder)
        check(selected, "둘 다 독립 비교를 마친 뒤에 대조하세요.")
        order = info["order"]
        mapped = {"first": order[0], "second": order[1]}.get(selected, selected)
        if not info.get("matched", True):
            mapped = "unknown"
        records.append((info, mapped))
    (x, _), (y, _) = records
    half = len(x["frames"]) // 2
    check(x["group"] == y["group"] and x["order"] == y["order"][::-1] and
          x.get("goal") == y.get("goal") and x.get("revisit") == y.get("revisit") and
          x["frames"][half:] + x["frames"][:half] == y["frames"], "같은 쌍의 반대 순서가 필요합니다.")
    return records, all(same_pixels(left, i, half) for i in range(1, half + 1))


def compare(left: Path, right: Path):
    ((x, a), (y, b)), identical = paired(left, right)
    line = (f"{a} 선호 일치" if a in "AB" else "동률") if a == b != "unknown" else "우세 미확인"
    if identical:
        line = "두 자료 동일 • 우세 미확인"
    return f'{left.name} {x["order"]} → {a} / {right.name} {y["order"]} → {b} • {line}'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest="action", required=True)
    for action in ("prepare", "note", "prefer", "compare"):
        sub = subs.add_parser(action)
        if action == "prepare":
            sub.add_argument("pair", type=Path)
        sub.add_argument("folder", type=Path)
        if action in ("prepare", "compare"):
            sub.add_argument("other", type=Path)
        if action == "prepare":
            sub.add_argument("views", nargs="+")
            sub.add_argument("--goal", help="Delay this question until the second of two views per design")
            sub.add_argument("--revisit", choices=("same", "reverse"),
                             help="Show both opening images once more after the independent notes")
        elif action == "note":
            sub.add_argument("number", type=int)
        elif action == "prefer":
            sub.add_argument("tag", choices=CHOICES)
            sub.add_argument("--first-again", choices=("03", "04", "unknown"))
    args = parser.parse_args()
    try:
        if args.action == "prepare":
            prepare(args.pair, args.folder, args.other, args.views, goal=args.goal, revisit=args.revisit)
        elif args.action == "note":
            print(note(args.folder, args.number, sys.stdin.read()))
        elif args.action == "prefer":
            prefer(args.folder, args.tag, sys.stdin.read(), first_again=args.first_again)
        else:
            print(compare(args.folder, args.other))
    except (OSError, ValueError, KeyError) as error:
        sys.exit(f"순차 검토 확인 • {error}")


if __name__ == "__main__":
    main()
