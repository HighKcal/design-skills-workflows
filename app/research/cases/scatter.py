"""Replay the 산란 interval and point paths with real Qt Quick input."""
import argparse
import json
from pathlib import Path
import re

from PySide6.QtCore import QPoint, QPointF, Qt
from PySide6.QtGui import QGuiApplication, QWheelEvent
from PySide6.QtQml import qmlEngine

from lab import ROOT, check
from research.cases.plot import verify_columns
from research.cases.series import assert_bookmarks, crossing_ranges, expand
from research.quick import session


SOURCE = ROOT / "runs/0006/frozen/brief"
SMALL = (980, 650)
LARGE = (1280, 800)
INITIAL = {(0, 14), (1, 23), (2, 10)}


def materials():
    # Reconstruct the oracle from the supplied files, independent of either app.
    prev = dict(re.findall(r"^- (.*?) — ([0-9, ]+)$",
                           (SOURCE / "request.md").read_text(), re.M))
    items = re.findall(r'\{name: "([^"]+)", series: (\[.+?\])\}',
                       (SOURCE / "Main.qml").read_text())
    check(len(items) == len(prev) == 3 and len(dict(items)) == 3, "Scene mismatch")
    rows = []
    for name, raw in items:
        old = [int(item) for item in prev[name].split(",")]
        new = json.loads(raw)
        check(len(new) == len(old) == 24, "Missing second")
        rows.append((name, old, new, crossing_ranges(old, new, 16)))
    return rows


class Chart:
    def __init__(self, q, style):
        self.q = q
        self.style = style
        self.rows = materials()
        self.expected = set(INITIAL)
        self.point(0, 14)
        self.verify_saved()

    def prop(self, key):
        value = self.q.window.property(key)
        return value.toVariant() if hasattr(value, "toVariant") else value

    def node(self, name):
        nodes = [n for n in self.q.tree() if n["name"] == name]
        check(len(nodes) == 1, f"Expected one {name}")
        return nodes[0]

    def hit(self, name, enabled=True):
        node = self.node(name)
        check(node["enabled"] is enabled, f"Unexpected availability {name}")
        x, y, w, h = node["rect"]
        check(0 <= x < x + w <= self.q.window.width() and
              0 <= y < y + h <= self.q.window.height(), f"Outside window {name}")
        self.q.click(round(x + w/2), round(y + h/2))

    def point(self, scene, t):
        check((self.prop("scene"), self.prop("second")) == (scene, t),
              f"Did not reach {scene}, {t}")
        check(self.prop("value") == self.rows[scene][2][t-1], f"Value at {scene}, {t}")

    def verify_series(self, scene):
        name, old, new, spans = self.rows[scene]
        check(self.prop("scenes")[scene]["name"] == name, "Scene label")
        check(self.prop("limit") == 16 and self.prop("series") == new, "Current samples")
        if self.style == "band":
            actual = [(p["first"], p["last"]) for p in self.prop("comparison")["runs"]]
            prior = self.prop("previous")
        else:
            actual = [(p["start"], p["end"]) for p in self.prop("spans")]
            prior = self.prop("previous")[scene]
        check(prior == old, f"Previous samples {name}")
        check(actual == spans and self.prop("overCount") == sum(t > 16 for t in new),
              f"Changed intervals {name}")

    def verify_saved(self):
        stored = [(p["scene"], p["second"]) for p in self.prop("bookmarks")]
        assert_bookmarks(stored, self.expected)
        here = (self.prop("scene"), self.prop("second"))
        check(self.prop("savedIndex") == (stored.index(here) if here in stored else -1),
              "Selected point does not match the list")
        return stored

    def toggle(self):
        here = (self.prop("scene"), self.prop("second"))
        self.hit("toggle")
        self.expected.symmetric_difference_update({here})
        self.point(*here)
        self.verify_saved()

    def pick(self, index):
        scene = self.prop("scene")
        span = self.rows[scene][3][index]
        self.hit(f"range{span[0] if self.style == 'band' else index}")
        self.point(scene, span[0])
        return expand(scene, span)

    def save(self, index):
        points = self.pick(index)
        self.hit("saveRange", bool(points - self.expected))
        self.expected.update(points)
        self.verify_saved()
        self.hit("saveRange", False)
        self.verify_saved()

    def list_state(self):
        # A delegate can be inside the window but outside its ListView.
        engine = qmlEngine(self.q.window)
        query = engine.evaluate("""(function(root) {
            const rects = [];
            function visit(item) {
                if (item.clip && item.visible) {
                    const r = item.mapToItem(null, 0, 0, item.width, item.height);
                    rects.push([r.x, r.y, r.width, r.height, item.moving]);
                }
                for (const child of item.children) visit(child);
            }
            visit(root);
            return JSON.stringify(rects);
        })""")
        rects = json.loads(query.call([engine.newQObject(self.q.window.contentItem())]).toString())
        check(len(rects) == 1, "Expected one clipped list in this layout")
        return rects[0]

    def revisit(self, scene, t):
        self.q.settle(350)
        i = self.verify_saved().index((scene, t))
        x, y, w, h, _ = self.list_state()
        pos = QPoint(round(x + w/2), round(y + h/2))
        for step in range(16):
            nodes = [n for n in self.q.tree() if n["name"] == f"saved{i}"]
            if nodes:
                _, top, _, height = nodes[0]["rect"]
                if y <= top and top + height <= y + h:
                    self.hit(f"saved{i}")
                    self.point(scene, t)
                    self.verify_saved()
                    return
                delta = 120 if top < y else -120
            else:
                visible = [int(n["name"][5:]) for n in self.q.tree()
                           if re.fullmatch("saved[0-9]+", n["name"])]
                delta = 120 if i < min(visible) else -120
            event = QWheelEvent(QPointF(pos), QPointF(self.q.window.mapToGlobal(pos)),
                                QPoint(), QPoint(0, delta), Qt.NoButton, Qt.NoModifier,
                                Qt.ScrollPhase.NoScrollPhase, False)
            event.setTimestamp(100 + step*600)
            QGuiApplication.sendEvent(self.q.window, event)
            for _ in range(30):
                self.q.settle(60)
                if not self.list_state()[-1]:
                    break
            else:
                raise AssertionError("List still moving after wheel input")
        raise AssertionError(f"Could not scroll to {scene} {t}")


def story(path, style, target):
    with session(path, *SMALL) as q:
        c = Chart(q, style)

        def shot(n):
            q.settle(400)
            q.grab(target / f"{n:02}.png")

        shot(1)
        check(q.resize(*LARGE) == LARGE, "Large size")
        c.save(2)
        check(len(c.expected) == 6, "First interval")
        shot(2)
        c.hit("scene1")
        c.save(2)
        check(len(c.expected) == 10, "Second interval")
        shot(3)
        check(q.resize(*SMALL) == SMALL, "Small size")
        c.hit("scene2")
        c.hit("sample10")
        c.point(2, 10)
        c.verify_series(2)
        c.verify_saved()
        shot(4)
        c.revisit(0, 12)
        shot(5)
        c.toggle()
        check(len(c.expected) == 9, "Point removal")
        q.key(Qt.Key_Right)
        c.point(0, 13)
        c.verify_saved()
        print("Narrative", [3, 6, 10, 10, 10, 9], "next", c.prop("second"))


def interactions(path, style, size, target):
    with session(path, *size) as q:
        c = Chart(q, style)
        c.hit("sample16")
        c.point(0, 16)
        c.hit("back")
        c.point(0, 15)
        c.hit("forward")
        c.point(0, 16)
        c.toggle()
        c.hit("scene1")
        c.point(1, 16)
        c.toggle()
        c.revisit(0, 16)
        c.toggle()
        c.revisit(1, 16)
        c.toggle()
        check(c.expected == INITIAL, "Cross-scene mismatch")
        for i, (name, old, new, spans) in enumerate(c.rows):
            c.hit(f"scene{i}")
            c.verify_series(i)
            for t in range(1, 25):
                c.hit(f"sample{t}")
                c.point(i, t)
                if t in (1, 24):
                    control, direction = (("back", Qt.Key_Left) if t == 1 else
                                          ("forward", Qt.Key_Right))
                    check(not c.node(control)["enabled"], "Boundary control")
                    q.key(direction)
                    c.point(i, t)
            q.key(Qt.Key_Left)
            c.point(i, 23)
            q.key(Qt.Key_Right)
            c.point(i, 24)
            for j in range(len(spans)):
                c.save(j)
                if i == 0 and j == 0:
                    check(c.expected == INITIAL | {(0, 5)}, "Single point")
            if not spans:
                check(not any(n["name"] == "saveRange" and n["enabled"] for n in q.tree()),
                      "Empty scene enabled interval save")
            c.verify_saved()
            print(size, name, len(old), len(new), spans, len(c.expected))
        check(len(c.expected) == 21, "All ranges")
        c.revisit(1, 23)
        q.key(Qt.Key_Right)
        c.point(1, 24)
        c.toggle()
        c.save(2)
        c.revisit(1, 24)
        c.hit("scene0")
        c.point(0, 24)
        q.grab(target / f"{size[0]}-final.png")


def probe(path, style, target):
    with session(path, *SMALL) as q:
        c = Chart(q, style)
        points = c.pick(2)
        q.key(Qt.Key_Left)
        c.point(0, 11)
        c.verify_saved()
        q.grab(target / "outside.png")
        button = c.node("saveRange")
        c.hit("saveRange", button["enabled"])
        if button["enabled"]:
            c.expected.update(points)
        c.verify_saved()
        q.grab(target / "outside-pressed.png")
        print("After cursor left", button["text"], "saved", sorted(c.expected))


def controls(path, style):
    with session(path, *SMALL) as q:
        c = Chart(q, style)
        small = c.node("range7" if style == "band" else "range1")["rect"][2:]
        for count in range(1, 51):
            q.key(Qt.Key_Tab)
            if any(n["name"].startswith("range") and n["focus"] for n in q.tree()):
                break
        else:
            raise AssertionError("Could not reach a range")
        c.hit("sample11")
        q.key(Qt.Key_Right)
        c.point(0, 12)
        current = [n["name"] for n in q.tree() if n["focus"]]
        q.key(Qt.Key_Space)
        print("7s target", small, "Tab presses", count,
              "focus at 12s", current, "after Space", c.prop("second"))
    for size in (SMALL, LARGE):
        with session(path, *size) as q:
            c = Chart(q, style)
            for i, (_, old, new, _) in enumerate(c.rows):
                c.hit(f"scene{i}")
                verify_columns(q, old, new)
            print("Bar centres", size, "72")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path)
    parser.add_argument("style", choices=("band", "button"))
    parser.add_argument("target", type=Path)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--story-only", action="store_true")
    group.add_argument("--controls-only", action="store_true")
    args = parser.parse_args()
    if not args.story_only:
        controls(args.path, args.style)
    if args.controls_only:
        return
    story(args.path, args.style, args.target)
    if not args.story_only:
        probe(args.path, args.style, args.target)
        for size in (SMALL, LARGE):
            interactions(args.path, args.style, size, args.target)


if __name__ == "__main__":
    main()
