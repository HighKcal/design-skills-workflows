"""Fast tests for the anonymous Android replay protocol, without launching the JVM."""
from contextlib import ExitStack
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image

from lab import ROOT
from research.android import play


class Replay(unittest.TestCase):
    def setUp(self):
        area = ROOT / ".local"
        area.mkdir(exist_ok=True)
        contexts = ExitStack()
        self.addCleanup(contexts.close)
        root = Path(contexts.enter_context(tempfile.TemporaryDirectory(dir=area)))
        for path in ("research.android.play.ROOT", "research.glance.ROOT"):
            contexts.enter_context(patch(path, root))
        contexts.enter_context(patch.object(play, "QUEUE", root / ".local/queue"))
        self.pair = root / ".local/two"
        self.first = root / ".local/one-reader"
        self.other = root / ".local/two-reader"
        for tag in "AB":
            code = self.pair / tag / "out"
            code.mkdir(parents=True)
            (code / play.CLASS).write_text("fake" + tag)
        apk = root / ".local/mock.apk"
        apk.write_bytes(b"test")
        self.assign = (self.pair, self.first, self.other, apk, [360, 640])
        play.assign(*self.assign)
        self.paint = "white"
        contexts.enter_context(patch.object(play.subprocess, "run", side_effect=self.render))

    def render(self, command, **kwargs):
        out = Path(command[command.index("--size")-1])
        out.mkdir()
        steps = json.loads(command[command.index("--actions")+1].read_text())
        for i, action in enumerate(steps):
            if "shot" in action:
                Image.new("RGB", (360, 640), self.paint if not i else "gray").save(
                    out / (action["shot"] + ".png"))
        return play.subprocess.CompletedProcess(command, 0)

    def test_opposite_order_and_only_seen_results(self):
        a, b = self.first, self.other
        ra, rb = [json.loads((play.area(p)[1] / "record.json").read_text()) for p in (a, b)]
        self.assertEqual(ra["order"], rb["order"][::-1])
        self.assertEqual(ra["group"], rb["group"])
        with self.assertRaises(ValueError):
            play.assign(*self.assign)
        for i in (1, 2):
            self.assertEqual(play.replay(a, "start"), f"{i}-00.png")
            for op, values in (("tap", [-1, 40]), ("swipe", [300, 140, 360, 400]), ("wait", [60001])):
                with self.assertRaises(ValueError):
                    play.replay(a, op, values, "outside")
            play.replay(a, "tap", (20, 20), "change")
            play.replay(a, "swipe", (12, 500, 10, 100), "scroll")
            play.replay(a, "wait", (300,), "settle")
            with self.assertRaises(ValueError):
                play.replay(a, "finish")
            play.replay(a, "finish", reason="done")
            self.assertEqual(sorted(p.name for p in a.glob(f"{i}*")),
                             [f"{i}-0{j}.png" for j in range(4)] + [f"{i}.md"])
            self.assertEqual(list(b.iterdir()), [])
        with self.assertRaises(ValueError):
            play.replay(a, "start")

    def test_prediction_and_previous_render_required(self):
        with self.assertRaises(ValueError):
            play.replay(self.first, "tap", (23, 35), "before")
        play.replay(self.first, "start")
        with self.assertRaises(ValueError):
            play.replay(self.first, "start")
        with self.assertRaises(ValueError):
            play.replay(self.first, "tap", (23, 35))
        self.paint = "red"
        with self.assertRaisesRegex(ValueError, "차이"):
            play.replay(self.first, "tap", (23, 35), "now")
        self.assertEqual([p.name for p in self.first.iterdir()], ["1-00.png"])
        self.paint = "white"
        self.assertEqual(play.replay(self.first, "tap", (23, 35), "now"), "1-01.png")
