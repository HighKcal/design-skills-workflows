"""Compose in its own Xvfb, compared to the synthetic ComposeScene path."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image, ImageChops

from research.compose.run import run
from research.compose.window import exercise

SOURCE = Path("tests/fixtures/compose/App.kt")
START = [
    {"shot": "base"}, {"click": [180, 44]}, {"shot": "clicked"},
    {"key": "TAB"}, {"key": "SHIFT+TAB"}, {"key": "ENTER"}, {"shot": "again"},
    {"resize": [600, 400]}, {"shot": "wide"}, {"resize": [360, 480]}, {"click": [36, 116]},
]
WORD = "abcdefghijklm"


def type_and_pull(window, op="mouseDrag", prefix=""):
    def write(text):
        if window:
            return [{"key": c.upper()} for c in text]
        return [{"text": text}]

    return [
        *write(WORD), {"wait": 600}, {"shot": prefix + "typed"},
        {op: [25, 104, 112, 104]}, {"shot": prefix + "pulled"},
        *write("z"), {"shot": prefix + "after"}, {"move": [10, 2]}, {"key": "TAB"},
        {"shot": prefix + "tab"},
    ]


def difference(a, b):
    with Image.open(a) as first, Image.open(b) as second:
        if first.size != second.size:
            raise ValueError("Mismatched comparison")
        return ImageChops.difference(first.convert("RGB"), second.convert("RGB")).getbbox()


class WindowTest(unittest.TestCase):
    def test_bad_jobs_before_compilation(self):
        with TemporaryDirectory(dir=".local") as work:
            fresh = Path(work) / "result"
            for dst in [Path("tests"), Path(".local/android"), Path(work)]:
                with self.assertRaisesRegex(ValueError, "new .local"):
                    exercise(SOURCE, dst)
            for action in [{"tap": [10, 5]}, {"text": "X"}, {"drag": [10, 5, 20, 15]},
                           {"mouseDragBeforeFrame": [10, 5, 20, 15]}, {"fontScale": 2}]:
                with self.assertRaisesRegex(ValueError, "desktop window"):
                    exercise(SOURCE, fresh, actions=[action, {"shot": "end"}])
            for duration in [-1, 2001, True, 1.5]:
                with self.assertRaisesRegex(ValueError, "press duration"):
                    exercise(SOURCE, fresh, press_ms=duration)
            self.assertFalse(fresh.exists())

    def test_typing_and_drag(self):
        with TemporaryDirectory(dir=".local") as work:
            scene = Path(work) / "scene"
            both = [*START, *type_and_pull(False), {"click": [36, 116]}, {"key": "CTRL+A"},
                    *type_and_pull(False, "mouseDragBeforeFrame", "fast")]
            run(SOURCE, scene, 360, 480, both, repeat=True)

            def editor(name):
                data = json.loads((scene / (name + ".json")).read_text())
                field, = [n for n in data["layers"][0]["merged"] if "editable" in n]
                return field["editable"], field["selection"]

            self.assertEqual(editor("pulled"), (WORD, [0, 11]))
            self.assertEqual(editor("fastpulled"), (WORD, [13, 11]))
            self.assertEqual(editor("tab"), ("zlm", [1, 1]))
            self.assertEqual(editor("fasttab"), ("abcdefghijkz", [12, 12]))
            for delay in [60, 0]:
                window = Path(work) / f"window-{delay}"
                exercise(SOURCE, window, 360, 480, [*START, *type_and_pull(True)], press_ms=delay)
                for shot in ["base", "clicked", "again", "wide"]:
                    self.assertIsNone(difference(scene / f"{shot}.png", window / f"{shot}.png"), shot)
                # The insertion caret blinks on real time. Never exempt an entire line.
                self.assertIn(difference(scene / "typed.png", window / "typed.png"),
                              [None, (137, 92, 138, 117)])
                options = [prefix for prefix in ("", "fast")
                           if not difference(scene / (prefix + "pulled.png"), window / "pulled.png")]
                self.assertEqual(len(options), 1)
                prefix, = options
                if delay == 60:
                    self.assertEqual(prefix, "")
                self.assertIsNone(difference(scene / (prefix + "tab.png"), window / "tab.png"))
                self.assertIn(difference(scene / (prefix + "after.png"), window / "after.png"),
                              [None, (32, 92, 33, 117) if not prefix else (124, 92, 125, 117)])
                print(f"Xvfb {delay} ms • matched {editor(prefix + 'pulled')[1]}")
