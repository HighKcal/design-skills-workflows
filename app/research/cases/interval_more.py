"""Exploration after the assigned tasks. Move the 11th first, then the series."""
import argparse
from dataclasses import replace
from pathlib import Path

from research.cases.appointments import adjusted, choices, match, original
from research.cases.interval import LARGE, PATHS, choose, commands, record
from research.cases.interval_side import CONTROLS, LATER_CALL

# The first sequence commits a single change from 14:00 to 15:00 on the 11th.
# Then return to the 6th (when needed) and follow the original series command.
ONE = {
    "strip": ((599, 132), (1018, 233), (1023, 463), (930, 708)),
    "ledger": ((151, 500), (1008, 270), (700, 514), (931, 701)),
    "slots": ((157, 483), (1029, 374), (1040, 206), (994, 717)),
    "slip": ((470, 712), (1028, 156), (710, 273), (710, 409), (710, 477), (924, 703)),
    "ribbon": ((598, 116), (863, 455), (1013, 374), (908, 684)),
    "spread": ((190, 508), (1034, 182), (1032, 223), (724, 280), (940, 705)),
}
# This is a record of what each delivery did, not a preference. If the whole
# group started at 14:00, setting 15:00 and adding an hour would look identical.
ADD_HOUR = {"ledger", "slots", "slip"}


def moved_once_more(events):
    return tuple(replace(e, start=e.start + 60, end=e.end + 60) if e.day == 11 else e
                 for e in events)


def scenario(style):
    path, controls = PATHS[style][0], CONTROLS[style][0]
    first = ONE[style]
    group = (() if style == "slip" else (controls.sixth,)) + path.shift
    # The later offer is unavailable for apps which aligned all starts to 15:00.
    # Try adding 15:30 in all six. Include a title where the app asks for one.
    call = path.call[:1] + (controls.later,)
    if style in ADD_HOUR:
        call += path.call[2:]
    points = first + group + call
    return commands(points + path.revisit, LARGE), (len(first), len(first + group), len(points))


def snapshot(style, cuts, index):
    single, series, call = cuts
    if index < single:
        return original()
    if index < series:
        return adjusted((11,))
    if style in ADD_HOUR:
        return moved_once_more(adjusted()) + ((LATER_CALL,) if index >= call else ())
    return adjusted()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    source, style, _ = choose(args.source, LARGE)
    actions, cuts = scenario(style)
    record(source, style, LARGE, actions, args.target,
           check_step=lambda index, data: match(data, snapshot(style, cuts, index)))
    for name, index in zip(("11일만", "전체", "15:30 시도", "다시 11일"), (*cuts, len(actions)), strict=True):
        events = snapshot(style, cuts, index)
        print(name, index, [e for e in events if e.day == 11], "겹치지 않는 30분", choices(events))


if __name__ == "__main__":
    main()
