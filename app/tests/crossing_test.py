"""Identical Flutter pixels and labels can conceal a pending touch."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

from research.flutter.run import run

FIXTURE = Path("tests/fixtures/flutter/crossing")


class CrossingTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = TemporaryDirectory(dir=".local")
        cls.addClassCleanup(folder.cleanup)
        cls.out = Path(folder.name) / "shots"
        cls.actions = json.loads((FIXTURE / "actions.json").read_text())
        run(FIXTURE / "main.dart", cls.out, 360, 760, cls.actions, repeat=True)

    def nodes(self, name):
        return json.loads((self.out / f"{name}.json").read_text())["semantics"]

    def record(self, name):
        labels = [n["label"] for n in self.nodes(name + "_log")]
        lines, = [value for value in labels if "ms" in value or value == "기록 없음"]
        return [line.split() for line in lines.splitlines()]

    def same(self, *names):
        for ext in ("png", "json"):
            data = {(self.out / f"{name}.{ext}").read_bytes() for name in names}
            self.assertEqual(len(data), 1, (ext, names))

    def gesture(self, name, target, t, end=None, cancel=False):
        up = end if end is not None else t
        events = ["cancel"] if cancel else ["up", "tap"]
        expected = [[str(t), "ms", "down", target]] + [[str(up), "ms", e, target] for e in events]
        self.assertEqual(self.record(name), expected, name)

    def test_virtual_clock(self):
        trace = json.loads((self.out / "trace.json").read_text())
        elapsed = 0
        for action, entry in zip(self.actions, trace, strict=True):
            elapsed += action.get("pump", 0)
            self.assertEqual(entry["ms"], elapsed)
        self.assertEqual(len(trace), 172)
        self.assertEqual(len(list(self.out.glob("*.png"))), 63)

    def test_fresh_presses(self):
        for name, target, t in [
            ("start_left", "A", 0), ("start_right", "B", 0),
            ("end_left", "B", 800), ("end_right", "A", 800),
            ("fresh300", "A", 300), ("fresh500", "B", 500),
            ("early", "A", 352), ("late", "B", 368), ("center", "B", 400),
            ("gap0", "A", 0), ("gap300", "A", 300), ("gap500", "B", 500), ("gap800", "B", 800),
        ]:
            self.gesture(name, target, t)
            self.same(name + "_before", name + "_after")
        self.assertEqual(self.record("gap400"), [["기록", "없음"]])

    def test_pending_touch(self):
        for name in ("hold", "stepped", "through"):
            self.gesture(name, "A", 300, 500)
        self.gesture("short", "A", 352, 368)
        self.gesture("cancel", "A", 300, 500, cancel=True)
        self.same("hold_log", "stepped_log", "through_log")
        self.same("gap400_before", "gap400_after", "center_before", "through_gap")
        self.same("fresh300_before", "gap300_before", "hold_before",
                  "through_before", "cancel_before", "stepped_before")
        self.same("fresh500_before", "fresh500_after", "gap500_after", "hold_held", "hold_after",
                  "through_held", "through_after", "cancel_held", "cancel_after", "stepped_held", "stepped_after")
        self.same("late_before", "late_after", "short_held", "short_after")
        self.same("early_before", "short_before")

    def test_colors_and_tappable_nodes(self):
        colors = dict(A="ae3b24", B="185ca6", W="ffffff")
        for name, pair in [("gap0", "AW"), ("gap300", "AA"), ("early", "WA"), ("late", "WB"),
                           ("gap400", "WB"), ("gap500", "BB"), ("gap800", "BW")]:
            with Image.open(self.out / f"{name}_before.png") as im:
                for x, target in zip((110, 140), pair, strict=True):
                    self.assertEqual(bytes(im.convert("RGB").getpixel((x, 270))).hex(), colors[target])
        for name, left in [("center_before", [130, 130]), ("hold_held", [155, 105])]:
            for expected, x in zip("AB", left, strict=True):
                n, = [row for row in self.nodes(name) if row["label"] == expected]
                self.assertEqual(n["logicalRect"], [x, 220, 100, 100])
                self.assertFalse(n["hidden"])
                self.assertIn("tap", n["actions"])
