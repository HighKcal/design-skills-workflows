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
        self.replays = []
        contexts.enter_context(patch.object(play.subprocess, "run", side_effect=self.render))

    def render(self, command, **kwargs):
        out = Path(command[command.index("--size")-1])
        out.mkdir()
        steps = json.loads(command[command.index("--actions")+1].read_text())
        self.replays.append((steps, "--public-api" in command))
        shots = 0
        for action in steps:
            if "shot" in action:
                color = self.paint if not shots else "gray"
                if action["shot"] == "check":
                    color = "red" if steps[0] == {"tap": [15, 30]} else "blue"
                Image.new("RGB", (360, 640), color).save(out / (action["shot"] + ".png"))
                shots += 1
        return play.subprocess.CompletedProcess(command, 0)

    def packet(self):
        for tag, x, color in (("A", 15, "red"), ("B", 75, "blue")):
            folder = self.pair / tag / "opening"
            folder.mkdir()
            steps = {"prefix": [{"tap": [x, 30]}], "check": [{"tap": [44, 60]}]}
            (folder / "steps.json").write_text(json.dumps(steps))
            for name, paint in (("start", self.paint), ("check", color)):
                Image.new("RGB", (360, 640), paint).save(folder / (name + ".png"))
        self.a = self.first.with_name("mid-one")
        self.b = self.other.with_name("mid-two")
        return self.pair, self.a, self.b, *self.assign[3:]

    def test_mid_task_repeats_prefix_only_and_hides_old_actions(self):
        play.assign(*self.packet(), mid_task=True, public_api=True)
        self.assertEqual(len(self.replays), 2)
        self.assertTrue(all(api for _, api in self.replays))
        # Changing the preparer's materials has no effect on the assigned copies.
        (self.pair / "A/opening/steps.json").write_text("[]")
        for person in (self.a, self.b):
            self.assertEqual(list(person.iterdir()), [])
            record = json.loads((play.area(person)[1] / "record.json").read_text())
            for number, letter in enumerate(record["order"], 1):
                first = {"tap": [15 if letter == "A" else 75, 30]}
                play.replay(person, "start")
                expected = [first, {"shot": f"{number}-00"}]
                self.assertEqual(self.replays[-1], (expected, True))
                play.replay(person, "tap", [52, 31], "open")
                self.assertEqual(self.replays[-1][0], expected + [
                    {"tap": [52, 31]}, {"shot": f"{number}-01"}])
                play.replay(person, "finish", reason="review")
            self.assertEqual(len(list(person.iterdir())), 6)
            self.assertFalse((person / "check.png").exists())

    def test_assignment_uses_the_same_bytes_as_both_previews(self):
        args = self.packet()

        def change_inputs(command, **kwargs):
            args[3].write_bytes(b"changed")
            (self.pair / "B/out" / play.CLASS).write_text("changed")
            self.assertEqual(command[command.index("--resources")+1].read_bytes(), b"test")
            self.assertIn(command[command.index("--size")-2].read_text(), ("fakeA", "fakeB"))
            return self.render(command, **kwargs)

        with patch.object(play.subprocess, "run", side_effect=change_inputs):
            play.assign(*args, mid_task=True)
        for person in (self.a, self.b):
            private = play.area(person)[1]
            self.assertEqual((private / "theme.apk").read_bytes(), b"test")
            order = json.loads((private / "record.json").read_text())["order"]
            for i, letter in enumerate(order, 1):
                self.assertEqual((private / str(i) / play.CLASS).read_text(), "fake" + letter)

    def test_same_first_image_wrong_past_is_rejected_before_assignment(self):
        args = self.packet()
        folder = self.pair / "A/opening"
        (folder / "steps.json").write_bytes((self.pair / "B/opening/steps.json").read_bytes())
        with self.assertRaisesRegex(ValueError, "check 장면"):
            play.assign(*args, mid_task=True)
        for person in (self.a, self.b):
            self.assertFalse(person.exists())
            self.assertFalse(play.area(person)[1].exists())

    def test_held_frame_must_match_at_assignment_and_at_first_exposure(self):
        args = self.packet()
        self.paint = "blue"
        with self.assertRaisesRegex(ValueError, "start 장면"):
            play.assign(*args, mid_task=True)
        self.paint = "white"
        play.assign(*args, mid_task=True)
        self.paint = "red"
        with self.assertRaisesRegex(ValueError, "출발 장면"):
            play.replay(self.a, "start")
        self.assertEqual(list(self.a.iterdir()), [])
        self.paint = "white"
        play.replay(self.a, "start")

    def test_no_extra_captures_or_dimensions_in_private_path(self):
        args = self.packet()
        for step in ({"shot": "peek"}, {"resize": [360, 640]}, {}, {"tap": [], "wait": 1}, 1):
            with self.subTest(step=step):
                (self.pair / "A/opening/steps.json").write_text(json.dumps(
                    {"prefix": [{"tap": [24, 35]}], "check": [step]}))
                with self.assertRaisesRegex(ValueError, "캡처"):
                    play.assign(*args, mid_task=True)
                self.assertFalse(self.a.exists())
        self.assertEqual(self.replays, [])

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
