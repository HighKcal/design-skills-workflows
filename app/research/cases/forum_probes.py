"""Emit a forum input sequence for qt_stage or qt_cadence. No Qt session is opened."""
import argparse
import json
from pathlib import Path

from lab import check
from research.cases.forum_frames import LARGE, SMALL
from research.cases.forum_play import click, controls
from research.qt_cadence import sequence
from research.qt_input import validate


def editing(console, viewport):
    check(viewport in (SMALL, LARGE), "Choose one of the two desk sizes")
    places = console.small if viewport == SMALL else console.large
    other = LARGE if viewport == SMALL else SMALL
    one, two, _, four, _ = map(click, places.rows)
    name, org = click(places.name), click(places.organization)
    mask = {"key": console.mask}
    send = {"key": console.send}
    take = click(places.take)
    select = {"key": "CTRL+A"}
    clear = [select, {"key": "BACKSPACE"}]
    im = [one, name, {"key": "END"}, {"preedit": "우"}]
    swap, back = {"resize": other}, {"resize": viewport}
    return {
        "compose": [*im, send, {"text": "우"}, send],
        "tab": [*im, {"key": "TAB"}, send],
        "focus": [*im, org, send],
        "blank": [one, name, *clear, {"text": "   "}, send, name, *clear, {"text": "이현우"}, send],
        "long": [one, name, *clear, {"text": "도시건축과도시사이에핀일곱송이들꽃은작은이야기를나눕니다"}, send],
        "wideorg": [one, org, *clear, {"text": "고개마을건축사사무소 공간공유자료실 협동조합"}, send],
        "stretch": [two, take, four, mask, swap, back, mask, swap, send, back, one, take],
    }


def successive(console):
    target = console.small.take
    take, mask = click(target), click(console.cover_small)
    start, end = {"press": list(target)}, {"release": list(target)}
    cancel = [start, {"move": [30, 42]}, {"release": [30, 42]}]
    send = {"key": console.send}
    veil = {"key": console.mask}
    choose = {"key": "CTRL+4"}
    return {
        "take": [take, take], "mask": [mask, mask], "shortcut": [send, send],
        "inside": [start, end], "outside": cancel, "after": [*cancel, take],
        "changed": [start, choose, end], "keyduring": [start, send, end],
        "masked": [start, veil, veil, end], "chosen": [take, choose, take],
        "chosenkey": [take, choose, send], "reselect": [send, choose, take],
        "offset": [take, choose, click((target[0] - 35, target[1]))],
    }


def select(console, name, viewport):
    slow = editing(console, viewport)
    if name in slow:
        actions = slow[name]
        for action in actions:
            op, arg = validate(action, viewport)
            if op == "resize":
                viewport = arg
        return actions
    rapid = successive(console)
    check(name in rapid and viewport == SMALL, "Check the probe name and window size")
    sequence(rapid[name], SMALL)
    return rapid[name]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("probe")
    parser.add_argument("--wide", action="store_true")
    args = parser.parse_args()
    steps = select(controls(args.source), args.probe, LARGE if args.wide else SMALL)
    print(json.dumps(steps, ensure_ascii=False))


if __name__ == "__main__":
    main()
