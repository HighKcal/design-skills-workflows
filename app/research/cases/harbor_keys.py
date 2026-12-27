"""Trace a change of input method when the focused item becomes disabled."""
import argparse
from pathlib import Path

from PySide6.QtCore import Qt

from research.cases.harbor import Bench, SMALL
from research.quick import session


def observe(source):
    for command in ["cancel", "save"]:
        with session(source, *SMALL) as q:
            bench = Bench(q, None)
            bench.adjust((-1, 0))
            if command == "cancel":
                bench.cancel()
            else:
                bench.save()

            def read():
                return [bench.node(axis)["text"] for axis in bench.axes]

            start = read()
            active = [w["name"] for w in q.tree() if w["focus"]]
            q.key(Qt.Key_Up)
            first = read()
            q.key(Qt.Key_Tab)
            q.key(Qt.Key_Up)
            second = read()
            print(command, "focus", active, "start", start, "Up", first, "Tab then Up", second)
            assert first[0] == second[0] == start[0]
            assert first[1] in ("0.0", "−0.1") and second[1] == (
                "−0.2" if first[1] == "−0.1" else "−0.1"
            )


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    observe(cli.parse_args().source)
