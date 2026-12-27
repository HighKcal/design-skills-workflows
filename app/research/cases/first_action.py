"""Recreate the two different first actions chosen during the sequential reading of 0006."""
import argparse
from pathlib import Path

from PySide6.QtCore import QPoint, Qt
from PySide6.QtGui import QImage
from PySide6.QtTest import QTest

from lab import ROOT, check
from research.cases.scatter import Chart, SMALL
from research.quick import session


def replay(src, dest):
    check(dest.parent == ROOT / ".local" and dest.resolve() == dest and not dest.exists(),
          "Use a new directory immediately below .local/")
    check(ROOT / ".local" in src.parents and src.resolve() == src, "Use local question images")
    for tag, side, style in [("A", "after", "button"), ("B", "before", "band")]:
        with session(ROOT / f"runs/0006/{side}/out/Main.qml", *SMALL) as q:
            chart = Chart(q, style)
            prompt = src / tag / "question"
            for index in ("01", "03"):
                if index == "03":
                    chart.pick(2)
                    q.key(Qt.Key_Left)
                    chart.point(0, 11)
                original = prompt / f"{index}.png"
                check(original.resolve() == original and original.is_file(), "Check prompt")
                image = q.grab()
                check(image == QImage(str(original)).convertToFormat(image.format()),
                      f"Not the screen seen by the reviewer: {tag} {index}")
            chart.verify_saved()
            if style == "band":
                # A brighter range after the arrow key may simply be under the pointer.
                x, y, w, h = chart.node("range12")["rect"]
                probe = QPoint(round(x + 8), round(y + h/2))
                QTest.mouseMove(q.window, QPoint(48, 30))
                q.settle()
                away = q.grab(dest / "away.png")
                chart.point(0, 11)
                chart.verify_saved()
                check(not chart.node("saveRange")["enabled"], "Moved pointer changed selection")
                check(image.pixelColor(probe) != away.pixelColor(probe), "No hover difference")
                print("B pointer", image.pixelColor(probe).name(), "→", away.pixelColor(probe).name())
                QTest.mouseMove(q.window, QPoint(round(x + w/2), round(y + h/2)))
                q.settle()
                check(q.grab() == image, "Pointer not restored")
                chart.pick(2)
                chart.verify_saved()
                check(chart.node("saveRange")["enabled"], "Cannot continue")
                q.grab(dest / "B-first.png")
                print("B first press • selected 12 • saved unchanged")
            chart.hit("saveRange")
            chart.expected.update((0, t) for t in (12, 13, 15))
            chart.point(0, 11 if style == "button" else 12)
            chart.verify_saved()
            check(not chart.node("saveRange")["enabled"], "Can add duplicates")
            q.grab(dest / f"{tag}-complete.png")
            print(tag, "complete • saved 12, 13, 15 in addition to the three originals")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("prompts", type=Path)
    parser.add_argument("out", type=Path)
    options = parser.parse_args()
    replay(options.prompts.absolute(), options.out.absolute())
