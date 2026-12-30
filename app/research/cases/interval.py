"""Reproduce the two-week scheduling assignment with clicks and real text entry."""
import argparse
from dataclasses import asdict, dataclass
from hashlib import sha256
import json
from pathlib import Path

from lab import ROOT, check
from research.cases.appointments import CALL, adjusted, choices, match, original
from research.qt_input import validate

LARGE, SMALL = [1120, 760], [960, 680]
DELAY = 240
SETTLE = 4000


@dataclass(frozen=True)
class Pathway:
    """Only the last action of each part may commit a change."""
    shift: tuple
    call: tuple
    revisit: tuple

    def plan(self, size):
        check(self.shift and self.call and self.revisit, "Empty path")
        return commands(self.shift + (SETTLE,) + self.call + self.revisit, size)

    def scenes(self):
        # Starting state is step 0. Interruption begins after the calendar changed.
        return (0, len(self.shift) - 1, len(self.shift) + 1, len(self.shift) + 1 + len(self.call))

    def expected(self, step):
        _, pre, _, called = self.scenes()
        return original() if step <= pre else adjusted() if step < called else adjusted() + (CALL,)


# Coordinates are for the two original Qt window sizes. No callbacks or edits to the apps.
STYLES = {
    "376a5cbe9d7046676f51a6d09a951eb57f07e4a8409497d0d14357c615cad447": "strip",
    "6cf8cf326793fcaded4fb20fb5ece9ce50783f65b3e0b47e96511514ba8c7c58": "ledger",
    "c903245588061e51b610ffc373c2dc15c00b175f080e042a40cd8a3a6b856d0e": "slots",
    "18837f3aedfbdc71ca65a44ad5a6cf68602e37e93fe2a471b2a956e0f4711625": "ribbon",
    "d620da2f4032136eb44bdd605c1a9a042fefc5f9ecb44ef4fd124f8194f39e66": "spread",
    "50d65b4842ebec3e155730c90866a2d8bde664d4eeb5de61b005497d9e173edc": "slip",
}
PATHS = {
    "strip": [
        Pathway(((460, 224), (1025, 462), (917, 703)), ((1006, 38), (728, 370)),
                ((374, 132), (599, 132))),
        Pathway(((399, 205), (881, 413), (790, 635)), ((840, 37), (618, 340)),
                ((323, 117), (513, 117))),
    ],
    "ledger": [
        Pathway(((844, 564), (941, 702)), ((1009, 659), (745, 475), (921, 704)),
                ((203, 390), (155, 485))),
        Pathway(((766, 513), (802, 630)), ((867, 598), (677, 415), (800, 630)),
                ((157, 344), (153, 444))),
    ],
    "slots": [
        Pathway(((1029, 374), (1040, 206), (889, 301), (994, 717)),
                ((158, 482), (750, 425), {"text": CALL.title}, (1000, 715)),
                ((256, 315), (188, 487))),
        Pathway(((881, 330), (905, 183), (792, 277), (848, 636)),
                ((158, 428), (706, 381), {"text": CALL.title}, (848, 636)),
                ((204, 278), (176, 428))),
    ],
    "ribbon": [
        Pathway(((863, 455), (1013, 374), (772, 537), (908, 684)),
                ((863, 668), (770, 586), (863, 668)), ((373, 116), (598, 116))),
        Pathway(((742, 404), (874, 332), (675, 479), (795, 616)),
                ((742, 602), (660, 528), (742, 602)), ((318, 103), (513, 103))),
    ],
    "spread": [
        Pathway(((1032, 420), (940, 705)),
                ((190, 508), (764, 474), (868, 635)), ((191, 369), (192, 485))),
        Pathway(((888, 374), (808, 633)),
                ((203, 457), (661, 413), (744, 562)), ((157, 331), (153, 435))),
    ],
    "slip": [
        Pathway(((470, 712), (1028, 156), (924, 703)),
                ((856, 653), (749, 536), (866, 703)), ((115, 328), (118, 465))),
        Pathway(((400, 636), (885, 143), (800, 633)),
                ((746, 585), (652, 485), (742, 633)), ((104, 293), (102, 418))),
    ],
}


def commands(points, size):
    result = []
    for point in points:
        if type(point) is int:
            action = {"wait": point}
        elif type(point) is tuple:
            action = {"click": list(point)}
        else:
            action = point
        check(validate(action, size)[0] != "resize", "Use the assigned size")
        result.append(action)
    return result


def choose(source, size):
    path = Path(source).absolute()
    check(path == path.resolve() and ROOT in path.parents and path.name == "Main.qml", "Expected Main.qml")
    digest = sha256(path.read_bytes()).hexdigest()
    check(digest in STYLES and size in (LARGE, SMALL), "Choose an original delivery and size")
    style = STYLES[digest]
    return path, style, PATHS[style][int(size == SMALL)]


def record(source, style, size, actions, target, *, check_step=None):
    from research.cases.interval_read import read
    from research.qt_pair import dimensions, session
    from research.quick import Quick

    target = target.absolute()
    check(ROOT / ".local" in target.parents and target == target.resolve(), "Use a new local folder")
    target.mkdir(parents=True)
    with session(source, size, single=True) as panel, (target / "steps.jsonl").open("x") as log:
        for i, move in enumerate([None, *actions]):
            if move is not None:
                panel.act(move, DELAY)
            report, pictures, _ = panel.sample()
            check(report["focus"] and dimensions(panel.editor) == size, "Focus or size changed")
            frame = target / f"{i:02}-editor.png"
            check(pictures[0].save(str(frame), "PNG"), "Could not save screen")
            actual = read(panel.editor, style)
            row = dict(step=i, action=move, size=size, pixels=report["editor"],
                       actual=[asdict(e) for e in actual], available=choices(actual),
                       labels=Quick(panel.editor).tree())
            print(json.dumps(row, ensure_ascii=False), file=log, flush=True)
            if check_step:
                check_step(i, actual)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("--small", action="store_true")
    parser.add_argument("--x11", action="store_true")
    args = parser.parse_args()
    size = SMALL if args.small else LARGE
    source, style, path = choose(args.source, size)
    actions = path.plan(size)
    if args.x11:
        from research.qt_stage import record as desktop
        desktop(source, args.target, size, actions, x11=True, single=True, delay=DELAY)
        print("가상 X11 조작 완료. 예약값 대조는 별도 offscreen 실행과 해당 그림에서 확인하세요.")
    else:
        record(source, style, size, actions, args.target, check_step=lambda i, events: match(events, path.expected(i)))
        print("각 입력 뒤 예약값 일치. 실제로 보이는 내용은 그림에서 확인하세요.")
    print("첫 장, 적용 전, 인계, 통화 뒤", *path.scenes(), "복귀", len(actions))


if __name__ == "__main__":
    main()
