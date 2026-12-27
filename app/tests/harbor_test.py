"""Post-comparison example. Guard input handoff, page identity and saved totals."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PySide6.QtCore import Qt

from research.cases.harbor import Bench, SMALL, WIDE
from research.quick import session

SOURCE = Path("examples/harbor/Main.qml")


class HarborTests(unittest.TestCase):
    def test_draft_and_ledger(self):
        with session(SOURCE, *SMALL) as q:
            b = Bench(q, None)
            b.adjust((-1, 1))
            b.click("page12")
            b.page, b.value = 12, (0, 0)
            b.adjust((1, -1))
            b.save()
            b.click("ledger")
            self.assertTrue(b.node("row12")["focus"])
            self.assertIn("미확정", [n["text"] for n in q.tree()])
            self.assertIn("조정 중", [n["text"] for n in q.tree()])
            q.key(Qt.Key_Right)
            q.key(Qt.Key_Escape)
            b.verify()
            b.click("ledger")
            b.click("row6")
            b.page, b.value = 6, (-1, 1)
            b.verify()
            q.key(Qt.Key_Left)
            b.value = (-2, 1)
            b.verify()
            q.key(Qt.Key_Escape)
            b.value = (0, 0)
            b.verify()
            b.navigate(12)
            b.adjust((2, -1))
            b.click("ledger")
            self.assertIn("재조정 중", [n["text"] for n in q.tree()])
            self.assertEqual("+0.1", b.node("row12X")["text"])
            b.click("close")
            b.cancel()
            b.verify()

    def test_pointer_keyboard_handoff(self):
        for w, h in [SMALL, WIDE, (320, 540), (720, 540), (430, 820)]:
            with self.subTest(size=(w, h)), session(SOURCE, w, h) as q:
                self.assertEqual((w, h), (q.window.width(), q.window.height()))
                b = Bench(q, None)
                for name in ("left", "right", "up", "down", "cancel", "save", "ledger"):
                    x, y, width, height = b.node(name)["rect"]
                    self.assertGreaterEqual(min(width, height), 44)
                    self.assertTrue(0 <= x < x + width <= w and 0 <= y < y + height <= h)
                b.adjust((-1, 0))
                b.save()
                self.assertTrue(b.node("editor")["focus"])
                q.key(Qt.Key_Left)
                b.value = (-2, 0)
                b.verify()
                b.cancel()
                self.assertTrue(b.node("editor")["focus"])
                q.key(Qt.Key_Up)
                b.value = (-1, -1)
                b.verify()
                q.key(Qt.Key_PageDown)
                self.assertTrue(b.node("page12")["focus"])
                q.key(Qt.Key_PageUp)
                b.verify()
                self.assertTrue(b.node("page6")["focus"])

    def test_keyboard_confirmation_and_return(self):
        with session(SOURCE, *SMALL) as q:
            b = Bench(q, None)
            q.key(Qt.Key_Left)
            b.value = (-1, 0)
            b.verify()
            for key, name in [(Qt.Key_Space, "save"), (Qt.Key_Return, "cancel")]:
                for _ in range(16):
                    if b.node(name)["focus"]:
                        break
                    q.key(Qt.Key_Tab)
                self.assertTrue(b.node(name)["focus"])
                q.key(key)
                self.assertTrue(b.node("page6")["focus"])
                if name == "save":
                    b.saved[6] = (-1, 0)
                b.value = (-1, 0)
                b.verify()
                q.key(Qt.Key_Down)
                b.value = (-1, 1)
                b.verify()

    def test_four_totals(self):
        with TemporaryDirectory(dir=".local") as folder, session(SOURCE, *SMALL) as q:
            b = Bench(q, Path(folder))
            b.run()
            self.assertEqual(44, b.checks)
            for page, numbers in [(6, ["−0.4", "+0.2"]), (12, ["+0.3", "−0.5"]),
                                  (18, ["0.0", "+0.4"]), (24, ["−0.2", "−0.3"])]:
                row = "row" + str(page)
                x, y, w, h = b.node(row)["rect"]
                for axis, value in zip(("X", "Y"), numbers):
                    node = b.node(row + axis)
                    self.assertEqual(node["text"], value)
                    nx, ny, nw, nh = node["rect"]
                    self.assertTrue(x <= nx < nx+nw <= x+w and y <= ny < ny+nh <= y+h)


if __name__ == "__main__":
    unittest.main()
