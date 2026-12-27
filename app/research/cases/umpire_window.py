"""Follow-up on the same score reached by crossing a boundary and by undo."""
import argparse
import json
from pathlib import Path
import re

from PIL import Image, ImageChops

from lab import check
from research.cases.rally import trace
from research.cases.umpire import POINTS, SIZES, game
from research.flutter.desktop import preview
from research.xdisplay import new_destination

SCRIPT = "LRLRLRLR LL U U R W L U P"


def clicks(script=SCRIPT, points=POINTS):
    actions = []
    for step in game(points, "J", script):
        if "tap" in step:
            actions.extend([{"click": step["tap"]}, {"move": [6, 6]}])
        if "resize" in step:
            actions.append(step)
        if "shot" in step:
            actions.extend([{"wait": 700}, step])
    return actions


def difference(folder, a, b):
    with Image.open(folder / f"J{a:02}.png") as x, Image.open(folder / f"J{b:02}.png") as y:
        check(x.size == y.size, "Mismatched viewports")
        return ImageChops.difference(x, y).getbbox()


def validate(folder, repeated):
    records = []
    for i, row in enumerate(trace(SCRIPT)):
        event, size, left, first, right, second, server, winner = row.split()
        nodes = json.loads((folder / f"J{i:02}.json").read_text())
        with Image.open(folder / f"J{i:02}.png") as frame:
            check(frame.size == tuple(SIZES[size]), "Unexpected frame size")
        records.append(nodes)
        check(winner == "-", "Unexpected winner in the boundary probe")
        for location, name, score in [("왼쪽", left, first), ("오른쪽", right, second)]:
            match, = [n for n in nodes if re.match(location + r"[, ]", n["name"])]
            words = match["name"].replace(",", "").split()
            check(words[:3] == [location, name, score + "점"] and
                  ("서브" in words) == (server == name), f"{event} {i} • {location}")
            check("Tap" in match["actions"] and {"showing", "enabled", "visible"} <= set(match["states"]),
                  f"Scoring button at {i}")
        check(sum("Tap" in node["actions"] for node in nodes) == (2 if i == 0 else 3),
              "Check undo action")
    check(records[13] == records[14], "Layout change affected the exposed content")
    for old, new in [(9, 11), (13, 17)]:
        bounds = difference(folder, old, new)
        check((records[old] == records[new]) == repeated, "Different AT-SPI reproduction")
        check((bounds is None) == repeated, "Different visual reproduction")
        if not repeated:
            check(bounds[1] >= 610 and bounds[3] <= 670, "Change outside status text")
        print(f"{folder.name} • {old} → {new}, identical tree {repeated}, changed bounds {bounds}")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("directory", type=Path)
    args = cli.parse_args()
    dest = new_destination(args.directory)
    for side in ["before", "after"]:
        src = Path("runs/0008") / side / "out/main.dart"
        preview(src, *SIZES["P"], exercise=dest / side, actions=clicks(), atspi=True)
        validate(dest / side, side == "after")


if __name__ == "__main__":
    main()
