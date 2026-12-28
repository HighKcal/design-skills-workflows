"""Compare two taps in the same place with intentionally throwing away an edit."""
import argparse
from pathlib import Path

from lab import ROOT, check
from research.android.run import local, run
from research.cases.moon import ORIGINAL, expect, page_mode, scene, shot, tap
from research.cases.panels import find_phrase

# Coordinates refer to the content rectangle of each host, not the whole guest screen.
# Each pair changes only the second point. A 200 ms host idle follows every touch.
CASES = {
    (360, 564): ((82, 525), (248, 525)),
    (320, 568): ((82, 528), (235, 528)),
    (760, 640): ((490, 590), (662, 590)),
}


def episode(name, first, second):
    return [shot(name), tap(first), shot(name + "-question"), tap(second), shot(name + "-end")]


def exercise(source, apk, dest, *, original=False):
    source, apk, dest = map(local, (source, apk, dest))
    check(ROOT / ".local" in dest.parents and not dest.exists(), "Choose an unused local folder")
    for size, (first, second) in CASES.items():
        folder = dest / str(size[0])
        # Both pages have exactly the same words. Only the picture identifies them.
        choose = [tap((180, 333)), tap((182, 447))]
        actions = [*choose, {"resize": list(size)}, *episode("repeat", first, first)]
        # Rebuild the draft even if the repeated tap already discarded it.
        lost = original and size != (360, 564)
        if lost:
            actions.append(tap((size[0] // 2, size[1] - 47)))
        actions += [{"resize": [360, 564]}, *choose, {"resize": list(size)},
                    *episode("intent", first, second)]
        run(source, folder, 360, 564, actions, resources=apk, public_api=True)
        for prefix in ("repeat", "intent"):
            expect(folder, prefix, 1, 1, ORIGINAL, edit=True, size=size)
            expect(folder, prefix + "-question", 0, 0, ORIGINAL, edit=False,
                   confirming=True, size=size)
        if size[0] == 760 and not original:
            for prefix in ("repeat", "intent"):
                data = scene(folder, prefix + "-question")
                matches = find_phrase(data, ORIGINAL, editing=False)
                check(len(matches) == 2, "Expected both the last line and the identical draft")
        end = page_mode(scene(folder, "repeat-end"))
        expected = "read" if lost else "edit"
        check(end == expected, f"Repeat at {size} reached {end}, expected {expected}")
        choice = 0 if lost else 1
        expect(folder, "repeat-end", choice, choice, ORIGINAL, edit=not lost, size=size)
        expect(folder, "intent-end", 0, 0, ORIGINAL, edit=False, size=size)
        print(f"{size} repeated → {end}, deliberate → read")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("apk", type=Path)
    cli.add_argument("dest", type=Path)
    cli.add_argument("--original", action="store_true",
                     help="Expect unintended discards at 320 and 760 in the 64c21c1 example")
    args = cli.parse_args()
    exercise(args.source, args.apk, args.dest, original=args.original)


if __name__ == "__main__":
    main()
