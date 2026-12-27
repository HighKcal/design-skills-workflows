"""Optional Qt suite. Run via bash research/env.sh qt -m unittest tests.quick_test."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PySide6.QtCore import Qt
from research.quick import session


APP = Path("tests/fixtures/Counter.qml")


class QuickTests(unittest.TestCase):
    def test_window_focus_and_occluded_button(self):
        with session(APP, 360, 720) as q:
            def label(value):
                self.assertIn(f"{value}장", [w["text"] for w in q.tree()])

            def verify_focus():
                self.assertEqual(["add"], [w["name"] for w in q.tree() if w["focus"]])

            label(0)
            verify_focus()
            first = q.grab()
            self.assertEqual(first.pixelColor(124, 280).name(), "#2458ab")
            q.click(180, 360)
            verify_focus()
            label(1)
            self.assertEqual(q.grab().pixelColor(124, 280).name(), "#fe8000")
            self.assertEqual(q.resize(910, 570), (910, 570))
            label(1)
            verify_focus()
            q.key(Qt.Key_Space)
            label(2)
            button = next(w for w in q.tree() if w["name"] == "add")
            self.assertTrue(button["enabled"])
            q.click(455, 285)  # MouseArea above the enabled button consumes this event.
            label(2)
            q.key(Qt.Key_Space)
            label(3)
            self.assertEqual(q.resize(360, 720), (360, 720))
            label(3)

    def test_capture_and_fresh_session(self):
        with TemporaryDirectory(dir=".local") as d:
            with session(APP, 360, 720) as q:
                q.click(180, 360)
                target = Path(d) / "frame.png"
                q.grab(target)
                self.assertTrue(target.read_bytes().startswith(b"\x89PNG"))
                with self.assertRaises(ValueError):
                    q.grab("bad-place.png")
                with self.assertRaises(ValueError):
                    q.click(360, 720)
            with session(APP, 360, 720) as q:
                self.assertIn("0장", [w["text"] for w in q.tree()])


if __name__ == "__main__":
    unittest.main()
