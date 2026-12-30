"""Secondary scheduling checks. Keep failures and detours out of the four assigned scenes."""
import argparse
from dataclasses import dataclass
import json
from pathlib import Path

from research.cases.appointments import CALL, Event, adjusted, match, original
from research.cases.interval import LARGE, SMALL, choose, commands, record

LATER_CALL = Event(11, 930, 960, CALL.title)


@dataclass(frozen=True)
class Extra:
    cancel: tuple
    sixth: tuple
    later: tuple
    conflict: tuple = ()
    offset_shift: tuple = (-16, -12)
    offset_call: tuple = (-16, -12)


# The "later" point is in the 15:30 offer/slot. Once the recording has
# moved, "conflict" describes an attempt to use that time if the UI allows it.
CONTROLS = {
    "strip": [
        Extra((676, 704), (225, 130), (968, 370)),
        Extra((576, 633), (190, 117), (827, 340)),
    ],
    "ledger": [
        Extra((716, 702), (167, 315), (748, 535)),
        Extra((621, 630), (158, 277), (679, 481)),
    ],
    "slots": [
        Extra((857, 717), (152, 235), (750, 534), ((638, 138), (752, 534))),
        Extra((705, 636), (126, 208), (706, 482), ((572, 123), (706, 482))),
    ],
    "ribbon": [
        Extra((708, 684), (222, 116), (955, 586)),
        Extra((612, 616), (188, 103), (823, 529)),
    ],
    "spread": [
        Extra((720, 705), (188, 281), (762, 555)),
        Extra((614, 633), (149, 252), (662, 486)),
    ],
    "slip": [
        Extra((701, 703), (116, 240), (749, 623)),
        Extra((604, 633), (102, 216), (652, 559)),
    ],
}


@dataclass(frozen=True)
class Probe:
    """Collect even unintended state changes. Sequence starts at step 0."""
    steps: tuple
    shifted: int = 0
    called: int = 0
    early: int = 0

    def expected(self, step):
        events = adjusted() if self.shifted and step >= self.shifted else original()
        if self.called and step >= self.called:
            return events + (CALL,)
        if self.early and step >= self.early:
            return events + (LATER_CALL,)
        return events


def probes(style, path, size):
    more = CONTROLS[style][int(size == SMALL)]
    shift, call, revisit = path.shift, path.call, path.revisit
    n, m = len(shift), len(shift) + len(call)
    retry = shift[:-1] + (more.cancel, revisit[0], more.sixth) + shift
    late = call[:1] + (more.later,) + call[2:]
    bad = call[:1] + (more.conflict or (more.later,))
    if more.conflict:
        bad += call[2:]
    result = {
        "cancel": Probe(retry + call + revisit, len(retry), len(retry) + len(call)),
        "early": Probe(late + (more.sixth,) + shift, early=len(late)),
        "clash": Probe(shift + bad, n),
    }
    for part, prefix, count, offset in [
            ("shift", shift, 0, more.offset_shift),
            ("call", shift + call, m, more.offset_call)]:
        x, y = prefix[-1]
        for name, (dx, dy) in (("repeat", (0, 0)), ("near", offset)):
            result[part + "-" + name] = Probe(prefix + ((x + dx, y + dy),) + revisit, n, count)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("--small", action="store_true")
    parser.add_argument("--only", action="append")
    args = parser.parse_args()
    size = SMALL if args.small else LARGE
    source, style, path = choose(args.source, size)
    work = probes(style, path, size)
    mismatches = []
    for name in args.only or work:
        scenario = work[name]
        folder = args.target / name
        record(source, style, size, commands(scenario.steps, size), folder)
        rows = (folder / "steps.jsonl").read_text().splitlines()
        for i, line in enumerate(rows):
            events = [Event(**obj) for obj in json.loads(line)["actual"]]
            try:
                match(events, scenario.expected(i))
            except ValueError as err:
                mismatches.append((name, i, str(err)))
        print(name, len(rows) - 1, flush=True)
    if mismatches:
        for name, i, diff in mismatches:
            print(name, i, diff)
        raise SystemExit("Inspect the unexpected bookings and the recorded scenes")
    print("추가 경로 예약값 일치. 겹침 표시와 복귀한 화면은 각 그림에서 별도 확인하세요.")


if __name__ == "__main__":
    main()
