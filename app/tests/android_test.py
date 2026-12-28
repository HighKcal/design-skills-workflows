"""Optional Linux host suite. Run after bash research/env.sh android-setup."""

import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

from research.android.run import run
from research.android.setup import artifacts

FIXTURE = Path("tests/fixtures/android")


class AndroidTest(unittest.TestCase):
    def test_pinned_host_dependencies(self):
        files = artifacts()
        self.assertEqual(len(files), 36)
        self.assertEqual(sum(name.endswith(".aar") for name in files), 2)
        self.assertEqual(len({Path(n).with_suffix(".jar") for n in files}), len(files))
        self.assertIn("android-all-15-robolectric-14663667-2.jar", files)
        self.assertIn("robolectric-4.18.1.jar", files)

    def test_no_output_outside_scratch(self):
        with self.assertRaisesRegex(ValueError, "separate"):
            run(FIXTURE / "MainActivity.java", "tests")
        with self.assertRaisesRegex(ValueError, "separate"):
            run(FIXTURE / "MainActivity.java", ".local/android")
        with TemporaryDirectory(dir=".local") as directory:
            target = Path(directory) / "alias"
            target.symlink_to(Path(directory).resolve(), target_is_directory=True)
            with self.assertRaisesRegex(ValueError, "app/"):
                run(FIXTURE / "MainActivity.java", target)

    def test_activity_interception_touch_source_and_window(self):
        actions = [
            {"shot": "start"}, {"tap": [45, 100]}, {"shot": "left"},
            {"tap": [135, 100]}, {"shot": "blocked"}, {"tap": [225, 100]},
            {"shot": "touch"}, {"swipe": [230, 100, 320, 480]}, {"shot": "swipe"},
            {"recreate": True}, {"shot": "again"},
        ]
        with TemporaryDirectory(dir=".local") as directory:
            dest = Path(directory)
            run(FIXTURE.parent / "window/MainActivity.java", dest, 360, 640, actions)
            for frame, counts, changed in [
                ("start", "0/0/0/0/0/0", False), ("left", "1/0/0/0/0/0", False),
                ("blocked", "1/1/0/0/0/0", False), ("touch", "1/1/0/1/0/1", True),
                ("swipe", "1/1/0/2/16/2", True), ("again", "0/0/0/0/0/0", False),
            ]:
                data = json.loads((dest / (frame + ".json")).read_text())
                with self.subTest(frame=frame, area="event"):
                    self.assertEqual(data["views"][-1]["label"], counts)
                with self.subTest(frame=frame, area="window"):
                    with Image.open(dest / (frame + ".png")) as image:
                        self.assertEqual(image.size, (360, 640))
                        self.assertEqual(image.convert("RGBA").getpixel((180, 320)),
                                         (7, 73, 105, 255) if changed else (105, 65, 85, 255))

    def test_capture_can_repaint_without_invalidation_and_resize_changes_metrics_early(self):
        actions = [
            {"shot": "start"}, {"tap": [54, 120]}, {"shot": "omit"},
            {"wait": 500}, {"shot": "still"}, {"tap": [270, 180]}, {"shot": "actual"},
            {"recreate": True}, {"shot": "again"}, {"resize": [412, 892]}, {"shot": "up"},
            {"resize": [360, 640]}, {"shot": "down"},
        ]
        with TemporaryDirectory(dir=".local") as directory:
            dest = Path(directory)
            run(FIXTURE.parent / "redraw/MainActivity.java", dest, 360, 640, actions)
            data = {p.stem: json.loads(p.read_text()) for p in dest.glob("*.json")}
            start = data["start"]["host"]["preDraws"]
            for name in ("omit", "still"):
                self.assertEqual(data[name]["host"]["preDraws"], start)
            self.assertGreater(data["actual"]["host"]["preDraws"], start)
            for name in ("start", "omit", "still", "actual"):
                with Image.open(dest / (name + ".png")) as image:
                    self.assertEqual(image.getpixel((200, 200))[:3],
                                     (20, 81, 129) if name in ("omit", "still") else (129, 33, 43))
            for name, value in [("again", "360x640 360x640"), ("up", "360x640 412x892"),
                                ("down", "412x892 360x640")]:
                self.assertEqual(data[name]["views"][-1]["label"], value)

    def test_old_picture_book_replay_and_current_selection_timing(self):
        # Reproduce an actual failure after a touchscreen tap. Waiting longer for the
        # first selection and replaying the historical input are distinct controls.
        from research.cases.moon import run as archived
        source = Path("runs/0005/before/out/MainActivity.java")
        original = "내 꿈을 반 나눠 줄게."
        for runner, fresh, delay, expected in (
            (run, True, 0, 0), (run, True, 400, 13), (run, False, 0, 13), (archived, False, 0, 13)
        ):
            with self.subTest(fresh=fresh, delay=delay, archived=runner is archived), \
                    TemporaryDirectory(dir=".local") as directory:
                dest = Path(directory)
                actions = [
                    {"tap": [181, 460]}, {"tap": [181, 591]}, {"tap": [176, 338]},
                    {"wait": delay}, {"select": [0, 13]}, {"shot": "selection"},
                    {"commit": "고친 글"}, {"shot": "result"},
                ]
                runner(source, dest, actions=actions, fresh_boot=fresh)
                for name in ("selection", "result"):
                    data = json.loads((dest / (name + ".json")).read_text())
                    self.assertEqual(data["host"]["archiveContent"], runner is archived)
                    self.assertEqual(data["host"]["startUptimeMs"] < 15000, fresh or runner is archived)
                    field, = [v for v in data["views"] if "selection" in v]
                    if name == "selection":
                        self.assertEqual(field["selection"], [0, expected])
                    else:
                        self.assertEqual(field["text"], "고친 글" + original[expected:])

    def test_invalid_selection_fails_even_if_the_input_connection_would_accept_it(self):
        with TemporaryDirectory(dir=".local") as directory:
            dest = Path(directory)
            actions = dest / "changes.json"
            for invalid in ([0, 20], [-1, 0]):
                with self.subTest(selection=invalid):
                    actions.write_text(json.dumps([
                        {"tap": [56, 112]}, {"commit": "한 글"}, {"select": [1, 2]},
                        {"shot": "legal"}, {"select": invalid},
                    ]))
                    trial = subprocess.run([
                        sys.executable, "-B", "-m", "research.android.run",
                        FIXTURE / "MainActivity.java", dest, "--actions", actions,
                    ], capture_output=True, text=True)
                    self.assertNotEqual(trial.returncode, 0)
                    self.assertIn("legal 360x720", trial.stdout)
                    self.assertIn("Selection outside the current text", trial.stdout)
                    self.assertFalse((dest / "legal.png").exists())

    def test_restore_then_change_selection_before_timer(self):
        text = "가나다라마바\n사아자차카타"
        short = "가나다라마바\n별카타"
        actions = []
        expected = {}
        for i, name in enumerate(("기본", "지연", "교환 확인")):
            actions.extend([{"tap": [70, 80 + i*240]}, {"commit": text}])
            for j, (command, value, pos) in enumerate([
                ({"select": [2, 2]}, text, [2, 2]),
                ({"commit": "별"}, short, [8, 8]),
            ]):
                key = f"field{i}-edit{j}"
                actions.extend([
                    {"select": [11, 7]}, {"shot": key+"-before"},
                    {"recreate": True}, {"shot": key+"-reload"},
                    command, {"shot": key+"-first"},
                    {"wait": 1000}, {"shot": key+"-late"},
                ])
                expected[key+"-before"] = (name, text, [11, 7])
                expected[key+"-reload"] = (name, text, [11, 7] if i == 2 else [7, 11])
                expected[key+"-first"] = (name, value, pos)
                # The middle field is deliberately broken. It steals the new position.
                stale = [min(len(value), 11), 7]
                expected[key+"-late"] = (name, value, stale if i == 1 else pos)
        with TemporaryDirectory(dir=".local") as directory:
            dest = Path(directory)
            run(FIXTURE.parent / "selection/MainActivity.java", dest, actions=actions)
            self.assertEqual(len(list(dest.glob("*.png"))), 24)
            for step, (name, words, bounds) in expected.items():
                with self.subTest(step=step):
                    data = json.loads((dest / (step + ".json")).read_text())
                    focused, = [node for node in data["views"] if node["focus"]]
                    self.assertEqual(focused["label"], name)
                    self.assertEqual(focused["text"], words)
                    self.assertEqual(focused["selection"], bounds)
                    self.assertEqual(focused["composing"], [-1, -1])

    def test_tap_composition_and_recreation(self):
        actions = json.loads((FIXTURE / "actions.json").read_text())
        with TemporaryDirectory(dir=".local") as directory:
            dest = Path(directory)
            run(FIXTURE / "MainActivity.java", dest, actions=actions)
            sequence = ["start", "blocked", "changed", "partial", "typed",
                        "restored", "wide", "again", "large"]
            for i, name in enumerate(sequence):
                with self.subTest(name=name):
                    data = json.loads((dest / (name + ".json")).read_text())
                    self.assertEqual((data["sdk"], data["target"]), (35, 35))
                    self.assertEqual(data["generation"], max(0, i-4))
                    width, height = (760, 640) if name == "wide" else (360, 720)
                    self.assertEqual((data["width"], data["height"]), (width, height))
                    nodes = data["views"]
                    self.assertTrue(any(n.get("text") == ("0장 기록" if i < 2 else "1장 기록")
                                        and n["intersects"] for n in nodes))
                    button, = [n for n in nodes if n["class"] == "Button"]
                    self.assertTrue(button["enabled"] and button["clickable"])
                    field, = [n for n in nodes if n["class"] == "EditText"]
                    self.assertEqual(field["text"], "" if i < 3 else "바" if i == 3 else "밤의 산책")
                    self.assertEqual(field["composing"], [0, 1] if i == 3 else [-1, -1])
                    if i >= 3:
                        self.assertTrue(field["focus"])
                        self.assertEqual(field["selection"], [len(field["text"])] * 2)
                    self.assertAlmostEqual(data["fontScale"], 1.7 if name == "large" else 1, places=3)
                    poem = "새벽에\n\n파도는\n조용히."
                    left, right = [n for n in nodes if n.get("text") == poem]
                    for view in (left, right):
                        self.assertEqual(view["lines"], 4)
                        self.assertEqual(view["lineEnds"], [4, 5, 9, 13])
                        self.assertEqual(view["locale"], "ko-KR")
                        self.assertEqual(view["layoutEnd"], len(poem))
                        self.assertTrue(view["intersects"])
                        self.assertEqual(view["ellipsis"], 0)
                        self.assertEqual(view["textSizePx"] > 20, name == "large")
                        self.assertEqual(view["lastLineInView"], view is left)
                        self.assertEqual(view["lastBaselineInView"], view is left)
                    with Image.open(dest / (name + ".png")) as image:
                        self.assertEqual(image.size, (width, height))
                        # The default host's action bar covers the top 56 pixels.
                        self.assertTrue(data["host"]["actionBar"])
                        self.assertEqual(image.getpixel((11, 20))[:3], (26, 27, 32))
                        self.assertEqual(image.getpixel((11, 64))[:3],
                                         (36, 88, 171) if i < 2 else (176, 55, 36))
                        self.assertEqual(image.getpixel((width//2+52, height//2))[:3], (34, 34, 34))
                        for view, expected in [(left, True), (right, False)]:
                            x, y, w, _ = view["rect"]
                            bottom = y + view["lastBaseline"]
                            band = image.crop((x, bottom-9, x+w, bottom+2)).convert("L")
                            self.assertEqual(band.getextrema()[0] < 200, expected)


if __name__ == "__main__":
    unittest.main()
