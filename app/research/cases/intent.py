"""Replay 0006's post-review exercise. Keep the outcome separate until predictions exist."""
import argparse
from pathlib import Path

from PySide6.QtCore import Qt

from lab import ROOT, check
from research.cases.scatter import Chart, INITIAL, SMALL
from research.quick import session


def exercise(path, style, folder):
    lessons = {
        "button": [set(), {12, 13, 15}, {12, 13, 15}],
        "band": [{12, 13, 15}, {12, 13, 15}, set()],
    }
    for step, seconds in enumerate(lessons[style], 1):
        with session(path, *SMALL) as q:
            c = Chart(q, style)
            if step > 1:
                c.pick(2)
            if step == 3:
                q.key(Qt.Key_Left)
            c.point(0, (14, 12, 11)[step-1])
            c.verify_saved()
            q.grab(folder / "question" / f"{step:02}.png")
            c.hit("saveRange", bool(seconds))
            c.expected.update((0, t) for t in seconds)
            c.verify_saved()
            q.grab(folder / "answer" / f"{step:02}.png")
            print(folder.name, step, "new points", sorted(c.expected - INITIAL))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    path = args.target.absolute()
    check(path.resolve() == path and path.parent == ROOT / ".local" and not path.exists(),
          "Use a new directory immediately under .local/")
    # These tags reproduce the supplementary exercise, independent of lab.py's pair.
    for tag, side, style in [("A", "after", "button"), ("B", "before", "band")]:
        exercise(ROOT / f"runs/0006/{side}/out/Main.qml", style, path / tag)


if __name__ == "__main__":
    main()
