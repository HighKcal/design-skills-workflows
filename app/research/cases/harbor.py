"""Reproduce the registration task through the two original Qt windows."""
import argparse
from pathlib import Path
import re

from research.quick import session
from research.cases.registration import SHIFT, Marks, residual, compare_motion


SMALL = (360, 720)
WIDE = (910, 570)


def label(value):
    sign = "−" if value < 0 else "+" if value > 0 else ""
    return f"{sign}{abs(value) / 10:.1f}"


class Bench:
    def __init__(self, trial, destination):
        self.q = trial
        self.destination = destination
        self.saved = {p: None for p in SHIFT}
        self.page = 6
        self.value = (0, 0)
        self.checks = 0
        # Map each app's button names to one shared sequence of real mouse clicks.
        self.ledger = any(n["name"] == "ledger" for n in self.q.tree())
        if self.ledger:
            self.page_prefix = "page"
            self.directions = (("left", "right"), ("up", "down"))
            self.axes, self.commit = ("horizontal", "vertical"), "save"
            self.boxes = ((87, 148, 120, 93), (243, 181, 94, 112), (50, 285, 178, 61))
        else:
            self.page_prefix = "p"
            self.directions = (("xMinus", "xPlus"), ("yMinus", "yPlus"))
            self.axes, self.commit = ("xTotal", "yTotal"), "confirm"
            self.boxes = ((118, 150, 108, 87), (244, 141, 94, 96), (52, 282, 224, 65))

    def node(self, name):
        hits = [n for n in self.q.tree() if n["name"] == name]
        assert len(hits) == 1, (name, hits)
        return hits[0]

    def click(self, name):
        node = self.node(name)
        assert node["enabled"], name
        x, y, w, h = node["rect"]
        assert w > 0 and h > 0
        self.q.click(round(x + w/2), round(y + h/2))

    def shot(self, name):
        self.q.settle()
        return self.q.grab(self.destination / (name + ".png"))

    def verify(self):
        texts = [n["text"] for n in self.q.tree() if n["text"]]
        for axis, value in zip(self.axes, self.value):
            assert self.node(axis)["text"] == label(value), (axis, self.value, texts)
        saved = self.saved[self.page]
        dirty = self.value != (saved or (0, 0))
        assert self.node("cancel")["enabled"] == dirty
        assert self.node(self.commit)["enabled"] == (saved is None or dirty)
        assert f"{self.page}쪽" in self.node(self.commit)["text"]
        assert f"{sum(v is not None for v in self.saved.values())}/4" in texts
        if saved is not None:
            lines = [s for s in texts if "가로" in s and "세로" in s]
            assert len(lines) == 1, texts
            assert re.findall(r"[−+]?\d+\.\d", lines[0]) == list(map(label, saved)), lines[0]
        self.checks += 1

    def navigate(self, page):
        self.click(self.page_prefix + str(page))
        self.page = page
        self.value = self.saved[page] or (0, 0)
        self.verify()

    def adjust(self, target):
        for axis in (0, 1):
            while target[axis] != self.value[axis]:
                direction = 1 if target[axis] > self.value[axis] else -1
                self.click(self.directions[axis][direction > 0])
                self.value = tuple(v + (direction if i == axis else 0) for i, v in enumerate(self.value))
                self.verify()

    def save(self):
        self.click(self.commit)
        self.saved[self.page] = self.value
        self.verify()

    def cancel(self):
        self.click("cancel")
        self.value = self.saved[self.page] or (0, 0)
        self.verify()

    def run(self):
        self.verify()
        first = Marks.read(self.shot("01"), *self.boxes)
        self.adjust((-1, 0))
        second = Marks.read(self.shot("horizontal"), *self.boxes)
        self.adjust((-1, 1))
        third = Marks.read(self.shot("vertical"), *self.boxes)
        print("Left", compare_motion(first, second, (-1, 0)))
        print("Down", compare_motion(second, third, (0, 1)))
        self.cancel()
        assert first == Marks.read(self.q.grab(), *self.boxes)
        self.adjust((-3, 2))
        self.save()
        assert residual(6, self.value) == (1, 0)
        almost = Marks.read(self.shot("02"), *self.boxes)
        self.navigate(12)
        self.adjust((3, -5))
        self.save()
        self.shot("crane")
        self.navigate(6)
        assert almost == Marks.read(self.q.grab(), *self.boxes)
        self.adjust((-4, 2))
        aligned = Marks.read(self.shot("aligned"), *self.boxes)
        print("Last step", compare_motion(almost, aligned, (-1, 0)))
        assert self.q.resize(*WIDE) == WIDE
        self.verify()
        self.shot("03")
        self.cancel()
        assert self.value == (-3, 2)
        self.adjust((-4, 2))
        self.save()
        for page, final in [(18, (0, 4)), (24, (-2, -3))]:
            self.navigate(page)
            self.adjust(final)
            self.save()
            self.shot(str(page))
        assert self.q.resize(*SMALL) == SMALL
        self.verify()
        self.shot("04")
        for page in SHIFT:
            self.navigate(page)
            assert residual(page, self.value) == (0, 0)
        self.click("ledger" if self.ledger else "openTable")
        self.shot("summary")
        print("Readouts checked", self.checks, "on", list(self.saved.items()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    with session(args.source, *SMALL) as q:
        assert (q.window.width(), q.window.height()) == SMALL
        Bench(q, args.destination).run()


if __name__ == "__main__":
    main()
