"""Independent Flutter sessions from one immutable input file."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from research.flutter.batch import batch

FIXTURE = Path("tests/fixtures/flutter/main.dart")


class BatchTest(unittest.TestCase):
    def test_plans(self):
        with TemporaryDirectory(dir=".local") as d:
            out = Path(d) / "output"
            for invalid in ({}, {"../x": None}, {3: None}, {"one": [], "two": None}):
                with self.assertRaises(ValueError):
                    batch(FIXTURE, out, 360, 720, invalid)
            self.assertFalse(out.exists())
            for folder in (d, "tests/frames", ".local/flutter/bad-output"):
                with self.assertRaisesRegex(ValueError, "new .local"):
                    batch(FIXTURE, folder, 360, 720, {"initial": None})

    def test_start_over(self):
        with TemporaryDirectory(dir=".local") as d:
            out = Path(d) / "output"
            hit = {"tap": [90, 175]}
            scenarios = {"two": [hit, hit, {"shot": "result"}],
                         "one": [hit, {"shot": "result"}],
                         "zero": [{"shot": "result"}]}
            self.assertEqual(batch(FIXTURE, out, 360, 720, scenarios), 3)
            for name, expected in [("two", 1), ("one", 0), ("zero", 0)]:
                fields = json.loads((out / name / "result.json").read_text())["semantics"]
                self.assertIn(f"표시한 곳 {expected}", [f["label"] for f in fields])
            self.assertEqual((out / "one/result.png").read_bytes(), (out / "zero/result.png").read_bytes())
            self.assertNotEqual((out / "one/trace.json").read_bytes(), (out / "zero/trace.json").read_bytes())

    def test_partial_results_stay_private(self):
        with TemporaryDirectory(dir=".local") as d:
            out = Path(d) / "output"
            with self.assertRaisesRegex(ValueError, "bad: Flutter engine failed"):
                batch(FIXTURE, out, 360, 720,
                      {"ok": None, "bad": [{"edit": {"text": "새벽"}}, {"shot": "notReached"}]}, repeat=False)
            self.assertFalse(out.exists())
