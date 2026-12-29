"""Attempt a single-field correction with visible text, empty input or a lone selector."""
import argparse
import json
from pathlib import Path

from lab import check
from research.cases.forum import CHANGES
from research.cases.forum_audit import reference
from research.cases.forum_frames import DELAY, LARGE, SMALL, read_frames
from research.cases.forum_play import click, controls
from research.qt_stage import record

CASES = {"empty": "", "spaces": "   ", "filler": "\u3164", "180b": "\u180b",
         "fe0f": "\ufe0f", "e0100": "\U000e0100", "visible": None}
FIELDS = ("name", "organization")


def correction(console, viewport, field, case, mouse):
    check(viewport in (SMALL, LARGE) and field in FIELDS and case in CASES, "Choose a correction")
    places = console.small if viewport == SMALL else console.large
    value = CASES[case]
    if value is None:
        value = CHANGES[1][FIELDS.index(field)]
    steps = [click(places.rows[0]), click(getattr(places, field)), {"key": "CTRL+A"}]
    steps.append({"text": value} if value else {"key": "BACKSPACE"})
    steps.append(click(places.take) if mouse else {"key": console.send})
    return steps


def attempt(source, target, viewport, field, case, x11, mouse):
    keys = reference(source)
    steps = correction(controls(source), viewport, field, case, mouse)
    record(source, target, viewport, steps, x11=x11, observe=True, delay=DELAY)
    log = read_frames(target, [{"action": a} for a in [None, *steps]], viewport,
                      "xcb" if x11 else "offscreen", True)
    check(log[0]["qt"] == "6.12.1", "Check Qt version")
    names = {v: k for k, v in keys.items()}
    # A changed picture cannot tell us if the field is visually empty. Inspect it and
    # compare the pixels after suppressing the label in a separate disposable scene.
    return dict(field=field, case=case, step=len(steps), size=viewport, mouse=mouse, x11=x11,
                settled=[names.get(r["output"], r["output"]) for r in log],
                frames=[[names.get(h, h) for h in r["frames"]] for r in log],
                unfocused=[r["step"] for r in log if not r["focus"]])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("field", choices=FIELDS)
    parser.add_argument("case", choices=CASES)
    parser.add_argument("--wide", action="store_true")
    parser.add_argument("--x11", action="store_true")
    parser.add_argument("--mouse", action="store_true")
    args = parser.parse_args()
    print(json.dumps(attempt(args.source, args.target, LARGE if args.wide else SMALL,
                             args.field, args.case, args.x11, args.mouse)))


if __name__ == "__main__":
    main()
