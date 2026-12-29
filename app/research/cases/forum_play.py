"""Replay the forum's frozen tasks with the visible controls of one submitted Main.qml."""
import argparse
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path

from lab import check
from research.cases.forum import CHANGES, ROUTES
from research.cases.forum_frames import DELAY, SMALL, LARGE, read_frames, schedule
from research.compose.run import local
from research.qt_stage import record

TRIALS = ROUTES + ("1xnp", "1yop")


@dataclass(frozen=True)
class Places:
    rows: tuple
    name: tuple
    organization: tuple
    take: tuple


@dataclass(frozen=True)
class Console:
    small: Places
    large: Places
    send: str
    mask: str
    cover_small: tuple = (985, 36)


def rows(x, *ys):
    check(len(ys) == 5, "Use the five visible entries")
    return tuple((x, y) for y in ys)


CONSOLES = {
    "af1c6055676d10a250596cf005bebd10bd070545f1f3e698ef4006afd398c374": Console(
        Places(rows(104, 491, 537, 584, 627, 674), (763, 492), (763, 555), (838, 665)),
        Places(rows(123, 573, 625, 669, 716, 768), (932, 578), (932, 644), (991, 755)),
        "F5", "F9"),
    "8d003d634a18e448b7229db2253d8ebb3f25a713351acb03acdbfaf350af3816": Console(
        Places(((98, 591), (330, 591), (555, 591), (770, 591), (982, 591)),
               (144, 475), (425, 475), (946, 478)),
        Places(((140, 682), (405, 682), (642, 682), (917, 682), (1205, 682)),
               (162, 557), (480, 557), (1110, 557)),
        "F5", "F9", (985, 29)),
    "07ea906dd60c53af89d438e11296a430394ed4c96a90354aa689586c8228f93d": Console(
        Places(rows(106, 185, 295, 409, 526, 636), (416, 516), (778, 516), (934, 660)),
        Places(rows(108, 201, 327, 466, 589, 718), (464, 604), (813, 604), (1140, 750)),
        "F5", "F8"),
    "53819ac31337932b6c59412b8594c6d11be34e084e86dee761d645061d66a949": Console(
        Places(rows(106, 185, 295, 409, 526, 636), (416, 544), (778, 544), (934, 660)),
        Places(rows(108, 201, 327, 466, 589, 718), (464, 620), (813, 620), (1140, 750)),
        "F5", "F8"),
}


def click(point):
    return {"click": list(point)}


def controls(source):
    source = local(source)
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    check(digest in CONSOLES, "Use a reviewed delivery")
    return CONSOLES[digest]


def program(console, route, viewport):
    check(viewport in (SMALL, LARGE) and route in TRIALS, "Unknown conditions")
    places = console.small if viewport == SMALL else console.large
    steps = []
    chosen = None
    for op in route:
        if op in "12345":
            chosen = int(op)
            group = [click(places.rows[chosen - 1])]
        elif op in "xy":
            field = places.name if op == "x" else places.organization
            group = [click(field), {"key": "CTRL+A"}, {"key": "BACKSPACE"}]
        elif op in "no":
            group = [{"text": CHANGES[chosen][0 if op == "n" else 1]}]
        elif op == "p":
            group = [click(places.take)]
        else:
            check(op in "kbr", "Unknown operation")
            group = [{"key": console.send if op == "k" else console.mask}]
        steps.append(group)
    return schedule(route, steps, viewport)


def perform(source, target, route, viewport, platform, observe):
    check(platform in ("offscreen", "xcb"), "Unsupported platform")
    plan, ends = program(controls(source), route, viewport)
    actions = [step["action"] for step in plan[1:]]
    record(source, target, viewport, actions, x11=platform == "xcb", observe=observe, delay=DELAY)
    log = read_frames(target, plan, viewport, platform, observe)
    check(log[0]["qt"] == "6.12.1", "Check Qt version")
    return dict(route=route, platform=platform, size=viewport, observe=observe, ends=ends,
                actual=[row["output"] for row in log], expected=[row["card"] for row in plan])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("--route", required=True, choices=TRIALS)
    parser.add_argument("--wide", action="store_true")
    parser.add_argument("--x11", action="store_true")
    parser.add_argument("--no-watch", action="store_true")
    args = parser.parse_args()
    result = perform(args.source, args.target, args.route, LARGE if args.wide else SMALL,
                     "xcb" if args.x11 else "offscreen", not args.no_watch)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
