"""Replay the 0008 Flutter scoreboards with touches in screen coordinates."""
import argparse
import json
import re
from pathlib import Path

from lab import check
from research.cases.rally import CASES, check as check_rows, trace
from research.flutter.batch import batch
from research.flutter.setup import local

GAMES = {**CASES, "E": "LRU", "F": "RLU", "H": "LLRLRRLLWURRRP"}
SIZES = {"P": [360, 760], "W": [864, 640]}
SCREENS = ("H00", "H07", "H08", "H09", "H10", "A22", "A26", "A33")
TIMES = [16, 84, 200, 600]
POINTS = {"P": {"L": [95, 557], "R": [265, 557], "U": [180, 708]},
          "W": {"L": [224, 479], "R": [640, 479], "U": [640, 586]}}
PROBES = ("early", "held", "cancel", "settled")


def pause():
    return [{"pump": ms} for ms in TIMES]


def game(points, name, script):
    viewport = "P"
    actions = [*pause(), {"shot": name + "00"}]
    for i, op in enumerate("".join(script.split()), 1):
        if op in SIZES:
            viewport = op
            actions.append({"resize": SIZES[op]})
        else:
            actions.append({"tap": points[viewport][op]})
        actions.extend([*pause(), {"shot": f"{name}{i:02}"}])
    return actions


def crossing(points, mode):
    check(mode in PROBES, "Unknown transition probe")
    left = points["P"]["L"]
    actions = [*pause()]
    for event in "LLRLRRL":  # 4–3. The next left point moves both people.
        actions.extend([{"tap": points["P"][event]}, *pause()])
    actions.extend([{"shot": "before"}, {"tap": left}, {"pump": 16}, {"shot": "ms16"},
                    {"pump": 84}, {"shot": "ms100"}])
    if mode == "early":
        actions.append({"tap": left})
    if mode in ("held", "cancel"):
        actions.append({"down": left})
    actions.extend([{"pump": 200}, {"shot": "ms300"}])
    if mode in ("held", "cancel"):
        actions.append({"up" if mode == "held" else "cancel": True})
    actions.extend([{"pump": 600}, {"shot": "ms900"}])
    if mode == "settled":
        actions.append({"tap": left})
    return [*actions, *pause(), {"shot": "after"}]


def scenarios(points):
    return {**{name: game(points, name, script) for name, script in GAMES.items()},
            **{mode: crossing(points, mode) for mode in PROBES}}


def picture(directory, frame):
    return directory / frame[0] / f"{frame}.png"


def read_state(data):
    """Read the painted text layout and separately check the two semantic lanes."""
    viewport, = [key for key, size in SIZES.items() if size == data["size"]]
    width, height = data["size"]
    names = {"밤톨", "유자"}
    items = [box for box in data["boxes"] if box.get("text")]
    for item in items:
        x, y, w, h = item["rect"]
        check(x >= -0.01 and y >= -0.01 and x+w <= width+.01 and y+h <= height+.01 and
              w > 0 and h > 0 and not item.get("exceeded"), "Check bounds and overflow")
    call, = [item["text"] for item in items if re.fullmatch("(유자|밤톨) (승리|서브)", item["text"])]
    who, role = call.split()
    server, winner = (who, "-") if role == "서브" else ("-", who)
    lanes = []
    for index, side in enumerate(["왼쪽", "오른쪽"]):
        def in_lane(item):
            x, _, w, _ = item["rect"]
            return index * width/2 <= x and x+w <= (index+1) * width/2

        name, = [i["text"] for i in items if in_lane(i) and i["text"] in names]
        score, = [i["text"] for i in items if in_lane(i) and i["text"].isdecimal()]
        node, = [n for n in data["semantics"] if not n["merged"] and
                 n["label"].startswith((side + " ", side + ","))]
        left, top, w, h = node["logicalRect"]
        check(index * width/2 <= left and left + w <= (index+1) * width/2 and
              top >= 0 and top+h <= height and not node["hidden"], "Unclear lane coordinates")
        label = node["label"].replace(",", "").split()
        check(label[:3] == [side, name, score + "점"] and
              ("서브" in label) == (server == name) and ("승리" in label) == (winner == name),
              f"Lane label and text disagree for {side}")
        check(("tap" in node["actions"]) == (winner == "-"), "Unexpected action at game end")
        lanes.extend([name, score])
    return " ".join([viewport, *lanes, server, winner])


def read_frame(directory, label):
    return read_state(json.loads((directory / f"{label}.json").read_text()))


def verify(directory, views=None):
    for key, script in GAMES.items():
        folder = directory / key
        ops = "I" + "".join(script.split())
        rows = [op + " " + read_frame(folder, f"{key}{n:02}") for n, op in enumerate(ops)]
        check_rows(script, rows)
    unchanged = ["A22", "A23", "A24"]
    check(len({picture(directory, key).read_bytes() for key in unchanged}) == 1,
          "Check the effect of touches after match point")
    sample = list(trace("LLRLRRLLL"))
    before, swapped, scored = (row[2:] for row in sample[-3:])
    for mode in PROBES:
        folder = directory / mode
        # Differentiate holding a press, tapping now, and waiting before the tap.
        states = {frame: read_frame(folder, frame) for frame in
                  ["before", "ms16", "ms100", "ms300", "ms900", "after"]}
        expected = [before, swapped, swapped, scored if mode == "early" else swapped,
                    scored if mode in ("early", "held") else swapped, swapped if mode == "cancel" else scored]
        check(list(states.values()) == expected, f"{mode}: {states}")
        check((folder / "before.png").read_bytes() == picture(directory, "H07").read_bytes(),
              "Wrong starting frame")
    if views:
        for i, key in enumerate(SCREENS, 1):
            check(picture(directory, key).read_bytes() == (views / f"{i:02}.png").read_bytes(),
                  f"{key} does not match published view")


def prediction(y):
    """Start on 11–9 exactly as seen by the two independent readers."""
    prefix = "".join(CASES["A"].split())[:22]
    events = [*pause()]
    for step in prefix:
        events.extend([{"tap": POINTS["P"][step]}, *pause()])
    return [*events, {"shot": "question"}, {"tap": [180, y]}, *pause(), {"shot": "undo"},
            {"tap": POINTS["P"]["L"]}, *pause(), {"shot": "corrected"}]


def replay_predictions(pair, directory):
    for tag, taps in [("A", [709, 710]), ("B", [711])]:
        src = pair / tag
        dest = directory / tag
        batch(src / "out/main.dart", dest, 360, 760, {str(y): prediction(y) for y in taps})
        for y in taps:
            frames = dest / str(y)
            for label, view in [("question", "06"), ("corrected", "07")]:
                check((frames / (label + ".png")).read_bytes() == (src / "views" / (view + ".png")).read_bytes(),
                      f"Unexpected frame for {tag} at {y}: {label}")
            check(read_frame(frames, "question") == "P 밤톨 9 유자 11 - 유자", "Expected match end")
            check(read_frame(frames, "undo") == "P 밤톨 9 유자 10 유자 -", "Wrong first action")
            check(read_frame(frames, "corrected") == "P 밤톨 10 유자 10 밤톨 -", "Wrong correction")
            print(f"{tag} (180,{y}): end, one point undone, deuce")


def compare_return(pair, directory):
    """Additional history check identified during the implementation review."""
    script = "LRLRLRLR LL U U"
    for tag in "AB":
        src = pair / tag / "out/main.dart"
        target = directory / tag
        batch(src, target, 360, 760, {"history": game(POINTS, "J", script)})
        folder = target / "history"
        rows = (op + " " + read_frame(folder, f"J{i:02}")
                for i, op in enumerate("I" + "".join(script.split())))
        check_rows(script, rows)
        equal = (folder / "J09.png").read_bytes() == (folder / "J11.png").read_bytes()
        check(equal == (tag == "B"), "Unexpected return to 5–4")
        print(f"{tag} • first and second 5–4 identical: {equal}")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("directory", type=Path)
    cli.add_argument("--views", type=Path)
    cli.add_argument("--review", action="store_true", help="Use the rebuilt 0008 pair as source")
    args = cli.parse_args()
    source, directory = local(args.source), local(args.directory)
    if args.review:
        check(not args.views, "The review reads its images from the pair")
        replay_predictions(source, directory / "first")
        compare_return(source, directory / "return")
        return
    batch(source, directory, 360, 760, scenarios(POINTS))
    verify(directory, local(args.views) if args.views else None)
    print("Seven match records and four same-position sequences checked")


if __name__ == "__main__":
    main()
