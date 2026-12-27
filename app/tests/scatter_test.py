"""산란 follow-up. Exercise pinning, cursor, visible focus and repeated actions."""
from pathlib import Path
import unittest

from PySide6.QtCore import Qt

from research.cases.plot import tone, verify_columns
from research.cases.scatter import Chart, INITIAL, LARGE, SMALL
from research.quick import session


SOURCE = Path("examples/scatter/Main.qml")


def tabs(q, count):
    for _ in range(count):
        q.key(Qt.Key_Tab)


def flags(c):
    """Read the rendered flags below the time axis, independently of savedIndex."""
    marker, = [n["rect"] for n in c.q.tree() if n["text"] == "0" and n["rect"][0] > 200]
    y = int(marker[1] + marker[3]/2) + 30
    image = c.q.grab()
    result = set()
    for node in c.q.tree():
        if node["name"].startswith("sample"):
            x, _, width, _ = node["rect"]
            rgb = image.pixelColor(int(x + width/2), y).getRgb()[:3]
            if tone(*rgb) == "low":
                result.add(int(node["name"][6:]))
    return result


class ScatterTests(unittest.TestCase):
    def test_pin_and_reopen_in_the_same_scene(self):
        with session(SOURCE, *SMALL) as q:
            c = Chart(q, "band")
            self.assertEqual(flags(c), {14})
            self.assertEqual(c.node("saveRange")["text"], "12–15초  3개 추가 저장")
            c.hit("lock")
            c.point(0, 14)
            c.hit("sample11")
            c.point(0, 11)
            self.assertTrue(c.prop("outside"))
            self.assertEqual(c.node("saveRange")["text"], "12–15초  3개 추가 저장")
            self.assertEqual(c.node("toggle")["text"], "11초  지점 저장")
            c.hit("saveRange")
            c.expected.update((0, t) for t in (12, 13, 15))
            c.hit("saveRange", False)
            c.verify_saved()
            c.point(0, 11)
            self.assertEqual(flags(c), {12, 13, 14, 15})
            c.toggle()
            self.assertEqual(flags(c), {11, 12, 13, 14, 15})
            c.hit("range19")
            c.hit("sample14")
            self.assertEqual(c.prop("heldStart"), 19)
            c.revisit(0, 14)
            self.assertEqual(c.prop("heldStart"), 0)
            self.assertEqual(c.node("saveRange")["text"], "12–15초  저장 완료")
            c.toggle()
            self.assertEqual(c.node("saveRange")["text"], "12–15초  1개 추가 저장")
            c.hit("range12")
            c.hit("scene2")
            self.assertEqual(c.prop("heldStart"), 0)
            c.hit("saveRange", False)
            self.assertEqual(flags(c), {10})

    def test_sample_focus_and_space(self):
        with session(SOURCE, *SMALL) as q:
            c = Chart(q, "band")
            x, y, w, h = map(int, c.node("sample14")["rect"])
            plain = q.grab().copy(x, y, w, h)
            tabs(q, 5)
            self.assertTrue(c.node("sample14")["focus"])
            focused = q.grab().copy(x, y, w, h)
            # The inner bar is already outlined when selected. Require a visible
            # extra outline at both edges of the focus target.
            for col in (1, w - 2):
                changed = sum(focused.pixelColor(col, i) != plain.pixelColor(col, i)
                              for i in range(h))
                self.assertGreater(changed, h * .9)
            q.key(Qt.Key_Tab)
            self.assertTrue(c.node("range5")["focus"])
            c.hit("sample11")
            q.key(Qt.Key_Right)
            c.point(0, 12)
            self.assertTrue(c.node("sample12")["focus"])
            for expected in ({12, 14}, {14}):
                q.key(Qt.Key_Space)
                c.expected.symmetric_difference_update({(0, 12)})
                c.verify_saved()
                self.assertEqual(flags(c), expected)
                c.point(0, 12)
                self.assertTrue(c.node("sample12")["focus"])
            self.assertEqual(c.expected, INITIAL)

    def test_repeated_batch_and_step(self):
        for key in (Qt.Key_Space, Qt.Key_Return):
            with self.subTest(key=key), session(SOURCE, *SMALL) as q:
                c = Chart(q, "band")
                tabs(q, 11)
                self.assertTrue(c.node("saveRange")["focus"])
                for _ in range(2):
                    q.key(key)
                    c.expected.update((0, t) for t in (12, 13, 15))
                    c.verify_saved()
                    c.point(0, 14)
                    self.assertTrue(c.node("rangeStatus")["focus"])
                    self.assertEqual(c.prop("heldStart"), 0)
                q.key(Qt.Key_Tab)
                self.assertTrue(c.node("lock")["focus"])
                tabs(q, 2)
                for second in (15, 16):
                    self.assertTrue(c.node("forward")["focus"])
                    q.key(key)
                    c.point(0, second)

    def test_saved_row_remains_visible_at_height_break(self):
        with session(SOURCE, *SMALL) as q:
            c = Chart(q, "band")
            c.save(2)
            c.hit("saved5")
            c.point(1, 23)
            for size in (SMALL, (980, 730), (1149, 729), (1150, 730), LARGE, SMALL):
                with self.subTest(size=size):
                    self.assertEqual(q.resize(*size), size)
                    self.assertTrue(c.node("saved5")["focus"])
                    _, top, _, height, _ = c.list_state()
                    _, y, _, h = c.node("saved5")["rect"]
                    self.assertTrue(top <= y < y + h <= top + height)
                    q.key(Qt.Key_Return)
                    c.point(1, 23)
            q.key(Qt.Key_Up)
            q.key(Qt.Key_Space)
            c.point(2, 10)
            c.verify_saved()

    def test_adjacent_targets_and_release(self):
        with session(SOURCE, *SMALL) as q:
            c = Chart(q, "band")
            for size in (SMALL, (1149, 729), (1150, 730), LARGE):
                with self.subTest(size=size):
                    q.resize(*size)
                    verify_columns(q, *c.rows[0][1:3])
                    for t, side in ((5, 1), (7, -1)):
                        x, y, w, h = c.node(f"range{t}")["rect"]
                        self.assertGreaterEqual(w, 44)
                        self.assertGreaterEqual(h, 38)
                        q.click(round(x + (w - 2 if side == 1 else 2)), round(y + h/2))
                        c.point(0, t)
                        q.key(Qt.Key_Left)
                        c.point(0, t - 1)
                        self.assertEqual(c.prop("heldStart"), t)
                        if t == 5:
                            q.key(Qt.Key_Escape)
                        else:
                            c.hit("lock")
                        self.assertEqual(c.prop("heldStart"), 0)
                        self.assertTrue(c.node(f"sample{t-1}")["focus"])
                        c.hit("saveRange", False)
                    c.verify_saved()
