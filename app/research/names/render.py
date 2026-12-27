"""Render synthetic labels through Qt Quick, check the text tree and compare complete row pixels."""
import json
from hashlib import sha256
from itertools import combinations
from pathlib import Path

from PySide6 import __version__
from PySide6.QtCore import qVersion
from PySide6.QtGui import QImage

from lab import check
from research.quick import session

HERE = Path(__file__).absolute().parent
FONT = "Noto Sans CJK KR"
MODES = ("right", "middle", "left", "two", "wrap")
WIDTHS = (320, 390, 600)
SIZES = (16, 24, 32)
PAIRS = ((1, 4), (2, 5), (3, 6))
OWN = [
    f.format(side=side)
    for side in ("동", "서")
    for f in (
        "{side}문_새벽관찰_야생조류_분기보고서_수정본.pdf",
        "수변공원_새벽관찰_{side}문_야생조류_분기보고서.pdf",
        "수변공원_새벽관찰_야생조류_분기보고서_{side}문.pdf",
    )
]


def rgba(image):
    converted = image.convertToFormat(QImage.Format_RGBA8888)
    check(converted.bytesPerLine() == image.width() * 4, "unexpected stride")
    return bytes(converted.constBits())


def frame(trial, names, mode, width, px, target=None):
    window = trial.window
    for key, val in [("names", names), ("strategy", mode), ("pixels", px)]:
        check(window.setProperty(key, val), f"unknown property {key}")
    if window.width() != width:
        trial.resize(width, 432)
    trial.settle(50)
    height = window.property("totalHeight")
    check(height > 0 and trial.resize(width, height) == (width, height), "wrong frame")
    image = trial.grab(target)
    check(image.size() == window.size() and image.devicePixelRatio() == 1, "wrong DPR")
    data = json.loads(window.measurements())
    nodes = {n["name"]: n for n in trial.tree() if n["name"].startswith("name-")}
    check(len(data) == len(names) == len(nodes) == 6, "lost a row")
    rows = {}
    end = 0
    for i, (name, meta) in enumerate(zip(names, data), 1):
        node = nodes[f"name-{i}"]
        left, top, w, h = node["rect"]
        y, rh = meta["top"], meta["height"]
        check((y, top >= y, top + h < y + rh) == (end, True, True), "overlap")
        check(meta["contentHeight"] <= h + 0.1, "vertical overflow")
        check((left, w, meta["left"], meta["width"]) == (48, width - 96, 48, width - 96), "geometry")
        check((node["text"], meta["family"], meta["px"]) == (name, FONT, px), "text or font")
        check(mode == "wrap" or meta["lines"] <= (2 if mode == "two" else 1), "too many lines")
        check(mode != "wrap" or not meta["truncated"], "wrap lost content")
        row = image.copy(0, y, width, rh)
        raw = rgba(row)
        # Exclude the rule along the bottom when ruling out a blank label.
        red = raw[:width * (rh - 1) * 4:4]
        check(min(red) < 100, "missing ink")
        occupied = [x for x in range(width) if min(red[x::width]) < 255]
        meta["inkLeft"], meta["inkRight"] = min(occupied), max(occupied)
        meta["leftOverhang"] = max(0, 48 - min(occupied))
        meta["rightOverhang"] = max(0, max(occupied) - (width - 49))
        check(min(occupied) > 0 and max(occupied) < width - 1, "ink at window edge")
        meta["digest"] = sha256(raw).hexdigest()
        rows[i] = raw
        end += rh
    check(end == image.height(), "incomplete crop")
    return image, data, rows


def run(dest, names):
    check(len(names) == len(set(names)) == 6, "expected 6 distinct strings")
    dest.mkdir()
    summary = dict(names=names, pairs=PAIRS, qt=qVersion(), pyside=__version__, cases=[])
    check(qVersion() == __version__ == "6.12.1", "expected the tested Qt runtime")
    with session(HERE / "Names.qml", 320, 432) as trial:
        cases = [(w, px, m) for w in WIDTHS for px in SIZES for m in MODES]
        cases += [(1600, px, "right") for px in SIZES]
        for w, px, m in cases:
            key = f"{w}-{px}-{m}"
            image, data, pixels = frame(trial, names, m, w, px, dest / (key + ".png"))
            equal = [(a, b) for a, b in combinations(range(1, 7), 2) if pixels[a] == pixels[b]]
            same = [p for p in PAIRS if p in equal]
            if w == 1600 or m == "wrap":
                check(not equal and not any(x["truncated"] for x in data), "control failed")
            # Swap all three pairs. Require each label to follow its data to its new position.
            swapped = names[3:] + names[:3]
            _, swapped_data, moved = frame(trial, swapped, m, w, px, dest / (key + "-reversed.png"))
            for i in range(1, 7):
                index = (i + 2) % 6 + 1
                check(moved[index] == pixels[i], f"position dependence: {key} {i}")
                check(swapped_data[i-1]["top"] == data[i-1]["top"] and
                      swapped_data[i-1]["height"] == data[i-1]["height"], "Labels moved while swapping")
            summary["cases"].append(dict(key=key, width=w, textWidth=w-96, px=px, mode=m,
                                         height=image.height(), rows=data, same=same, allEqual=equal))
    (dest / "result.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n")
    return summary["cases"]
