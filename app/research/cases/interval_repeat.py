"""Post-study checks: an identical confirmation point may lead to different actions."""
import argparse
from dataclasses import dataclass
from pathlib import Path

from research.cases.appointments import CALL, adjusted, match, original
from research.cases.interval import DELAY, LARGE, SMALL, choose, commands, record
from research.cases.interval_side import CONTROLS, LATER_CALL

UNDO = {"key": "CTRL+Z"}
CANCEL = {"key": "ESC"}


@dataclass(frozen=True)
class PathCheck:
    steps: tuple
    # The committed calendar after each change, including the initial state.
    transitions: tuple

    def expected(self, index):
        return next(value for step, value in reversed(self.transitions) if step <= index)


def extra_paths(style, path, size):
    small = int(size == SMALL)
    more = CONTROLS[style][small]
    future, call, visit = path.shift, path.call, path.revisit
    n = len(future)
    initial, changed = original(), adjusted()
    registered, late = changed + (CALL,), initial + (LATER_CALL,)
    saved = ((0, initial), (n, changed), (n + len(call), registered))
    # Book before the series changes. The later proposal now follows the reading.
    before = call[:1] + (more.later,) + call[2:]
    result = {}
    for tag, (dx, dy) in (("same", (0, 0)), ("near", more.offset_call)):
        x, y = before[-1]
        second = ((x + dx, y + dy),)
        m = len(before)
        steps = before + second + visit
        transitions = ((0, initial), (m, late))
        if style == "ribbon":
            # As delivered: the second click deletes the new call.
            steps += (UNDO,)
            transitions += ((m + 1, initial), (len(steps), late))
            # After changing the series the same repeat opens a blank edit.
            # First undo is unavailable. Reopen, discard, then try again.
            again = future + call + second + visit + (UNDO, call[-1], CANCEL, UNDO)
            result["after-" + tag] = PathCheck(again, saved + ((len(again), changed),))
        result["before-" + tag] = PathCheck(steps, transitions)
    if style == "ledger":
        edit = ((782, 390), (701, 358))[small]
        result["reopen"] = PathCheck(future + call + (edit,) + visit + (CANCEL,) + visit, saved)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("--small", action="store_true")
    parser.add_argument("--x11", action="store_true")
    parser.add_argument("--only", action="append")
    args = parser.parse_args()
    size = SMALL if args.small else LARGE
    source, style, path = choose(args.source, size)
    paths = extra_paths(style, path, size)
    for name in args.only or paths:
        route = paths[name]
        moves = commands(route.steps, size)
        target = args.target / name
        if args.x11:
            from research.qt_stage import record as desktop
            desktop(source, target, size, moves, x11=True, single=True, delay=DELAY)
        else:
            record(source, style, size, moves, target,
                   check_step=lambda i, events: match(events, route.expected(i)))
        print(name, len(moves), "X11" if args.x11 else "offscreen", flush=True)
    print("이 검사는 결함을 포함해 원본이 어떻게 동작했는지 재현합니다. 장면과 안내도 확인하세요.")


if __name__ == "__main__":
    main()
