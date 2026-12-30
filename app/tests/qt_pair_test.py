"""Optional desktop checks. Run with bash research/env.sh qt -m unittest tests.qt_pair_test."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image, ImageChops
from PySide6.QtGui import QGuiApplication, QImage

from research.qt_pair import digest, dimensions, screen, session, wait, xkey
from research.qt_stage import record

APP = Path("tests/fixtures/TwoWindows.qml")
SIZE = [920, 500]


class PairTests(unittest.TestCase):
    def test_output_during_input(self):
        with session(APP, SIZE) as p:
            self.assertEqual(dimensions(p.output), [640, 360])
            p.act({"click": [85, 50]})
            self.assertEqual(p.editor.property("count"), 1)
            start = p.sample()[0]["output"]
            p.act({"click": [245, 50]})
            early = p.sample()[0]
            self.assertEqual(early["output"], start)
            self.assertEqual(set(early["frames"]), {start})

            p.act({"click": [410, 50]}, 300)
            late, _, frames = p.sample()
            self.assertEqual(late["output"], start)
            self.assertEqual(late["frames"][-1], start)
            self.assertNotIn(None, late["frames"])
            self.assertEqual([frames[f].pixelColor(10, 10).name() for f in late["frames"]],
                             ["#ffcc4d", "#0c7078"])
            p.act({"key": "F8"})
            self.assertEqual(p.editor.property("count"), 2)
            self.assertNotEqual(p.sample()[0]["output"], start)

    def test_queued_reader_and_forced_render(self):
        with session(APP, SIZE) as p:
            start = p.sample()[0]["output"]
            self.assertTrue(p.editor.setProperty("signalColor", p.editor.property("flash")))
            self.assertEqual(digest(screen(p.output)), start)
            self.assertEqual(p.watch.sent, 0)
            forced = p.output.grabWindow()
            self.assertEqual(forced.pixelColor(10, 10).name(), "#ffcc4d")
            self.assertEqual(p.watch.sent, 1)
            p.editor.setProperty("signalColor", p.editor.property("normal"))
            back = p.output.grabWindow()
            self.assertEqual(back.pixelColor(10, 10).name(), "#0c7078")
            with self.assertRaisesRegex(ValueError, "Pending"):
                p.sample()
            wait(100)
            report, _, frames = p.sample()
            self.assertEqual(report["frames"], [None, start])
            self.assertEqual(set(frames), {start})

    def test_composition_selection_and_submit(self):
        with session(APP, SIZE) as p:
            with self.assertRaisesRegex(ValueError, "Focus"):
                p.act({"text": "한"})
            p.act({"click": [585, 55]})
            field = QGuiApplication.focusObject()
            self.assertEqual(field.objectName(), "phrase")
            for action in [{"key": "CTRL+A"}, {"text": "한"}, {"preedit": "글"}]:
                p.act(action, 80)
            self.assertTrue(field.property("inputMethodComposing"))
            self.assertEqual(field.property("displayText"), "한글")
            self.assertEqual(field.property("text"), "한")
            p.act({"key": "ENTER"})
            self.assertEqual(p.editor.property("submitted"), "한")
            first = p.sample()[0]["output"]
            p.act({"text": "글"})
            p.act({"key": "ENTER"})
            self.assertEqual(p.editor.property("submitted"), "한글")
            second = p.sample()[0]["output"]
            self.assertNotEqual(first, second)
            p.act({"key": "SHIFT+LEFT"})
            self.assertEqual(field.property("selectedText"), "글")
            p.act({"preedit": "강"})
            self.assertEqual(field.property("displayText"), "한강")
            p.act({"preedit": ""})
            self.assertFalse(field.property("inputMethodComposing"))
            self.assertEqual(field.property("text"), "한")
            self.assertEqual(p.sample()[0]["output"], second)

    def test_commit_and_continue_without_a_gap(self):
        with session(APP, SIZE) as p:
            action = {"compose": {"commit": "한", "preedit": "ㅂ"}}
            with self.assertRaisesRegex(ValueError, "Focus"):
                p.act(action)
            p.act({"click": [585, 55]})
            field = QGuiApplication.focusObject()
            before = p.sample()[0]["output"]
            p.act({"key": "CTRL+A"})
            p.act({"preedit": "ㅎ"})
            events = []
            field.inputMethodComposingChanged.connect(
                lambda: events.append(field.property("inputMethodComposing")))
            p.act(action)
            self.assertEqual(field.property("displayText"), "한ㅂ")
            self.assertEqual(field.property("text"), "한")
            self.assertTrue(field.property("inputMethodComposing"))
            self.assertEqual(events, [])
            p.act({"preedit": ""})
            self.assertEqual(events, [False])
            self.assertEqual(field.property("text"), "한")
            p.act({"key": "CTRL+A"})
            p.act(action)
            p.act({"text": "빛"})
            self.assertEqual(events, [False, True, False])
            self.assertEqual(field.property("text"), "한빛")
            self.assertEqual(before, p.sample()[0]["output"])
            p.act({"key": "ENTER"})
            self.assertEqual(p.editor.property("submitted"), "한빛")
            self.assertNotEqual(before, p.sample()[0]["output"])

    def test_shortcut_can_hide_a_stale_preview(self):
        bad = Path("tests/fixtures/CommitPreview.qml")
        together = {"compose": {"commit": "한", "preedit": "ㅂ"}}
        final = {"text": "빛"}
        paths = [
            ([{"text": "한빛"}], "한빛", True),
            ([{"text": "한"}, {"preedit": "ㅂ"}, final], "한", True),
            ([together, final], "이현", False),
            ([{"preedit": "ㅎ"}, together, final], "이현", False),
        ]
        outputs = set()
        for actions, preview, ready in paths:
            with self.subTest(actions=actions), session(bad, [640, 240]) as p:
                original = p.sample()[0]["output"]
                for action in [{"click": [110, 50]}, {"key": "CTRL+A"}, *actions]:
                    p.act(action, 55)
                    self.assertEqual(p.sample()[0]["output"], original)
                self.assertEqual(p.editor.property("input"), "한빛")
                self.assertEqual(p.editor.property("draft"), preview)
                self.assertEqual(p.editor.property("ready"), ready)
                self.assertEqual(p.editor.property("caption"), preview + " 보내기    F5")
                p.act({"click": [480, 50]})
                self.assertEqual(p.editor.property("sent"), "한빛" if ready else "이현")
                self.assertEqual(p.sample()[0]["output"] != original, ready)
                p.act({"key": "F5"})
                self.assertEqual(p.editor.property("sent"), "한빛")
                sent = p.sample()[0]["output"]
                self.assertNotEqual(sent, original)
                outputs.add(sent)
        self.assertEqual(len(outputs), 1)

    def test_transient_cover_after_it_has_disappeared(self):
        with session(APP, SIZE) as p:
            start = digest(screen(p.output))
            with self.assertRaisesRegex(ValueError, "extra window"):
                p.act({"click": [85, 235]}, 350)
            self.assertEqual(sum(w.isVisible() for w in QGuiApplication.topLevelWindows()), 2)
            self.assertEqual(start, digest(screen(p.output)))
            with self.assertRaisesRegex(ValueError, "extra window"):
                p.sample()

    def test_focus_exposure_and_geometry(self):
        with session(APP, SIZE) as p:
            p.output.requestActivate()
            wait(100)
            self.assertFalse(p.sample()[0]["focus"])
            for action in [{"key": "F8"}, {"text": "입력"}]:
                with self.assertRaisesRegex(ValueError, "keyboard"):
                    p.act(action)
            self.assertEqual(p.editor.property("count"), 0)
            p.output.setPosition(p.editor.position())
            wait(80)
            with self.assertRaisesRegex(ValueError, "Overlapping"):
                p.sample()
            p.output.setPosition(24, 1140)
            p.output.resize(640, 361)
            wait(80)
            with self.assertRaisesRegex(ValueError, "size"):
                p.sample()
            p.output.hide()
            wait(80)
            with self.assertRaisesRegex(ValueError, "exposed"):
                p.act({"click": [85, 50]})

    def test_disabled_recorder_and_validation(self):
        with session(APP, SIZE, observe=False) as p:
            self.assertIsNone(p.watch)
            p.act({"resize": [1000, 700]})
            self.assertEqual(dimensions(p.editor), [1000, 700])
            self.assertIsNone(p.sample()[0]["frames"])
            for action in [{"click": [0, 0]}, {"click": [1000, 699]}, {"move": [True, 8]},
                           {"key": "CTRL+SHIFT+F13"}, {"wait": 0}, {"wait": False},
                           {"resize": [800, 1081]}, {"text": "A\nB"}, {"preedit": None},
                           {"click": [25, 10], "wait": 2}, {"shot": "test"}, None]:
                with self.subTest(action=action), self.assertRaises(ValueError):
                    p.act(action)
        for symbols in ["", " 74 0xffc5 (F8)\n 86 0xffc5 (F8)"]:
            with self.assertRaises(ValueError):
                xkey(["F8"], symbols)
        chord = xkey(["CTRL", "F8"], " 74 0xffc5 (F8)")
        self.assertEqual(chord[3::4], ["ctrl", "74", "74", "ctrl"])
        self.assertEqual(xkey(["ESC"], " 9 0xff1b (Escape)")[3::4], ["Escape", "Escape"])
        horizontal = QImage(2, 1, QImage.Format_RGB32)
        vertical = QImage(1, 2, QImage.Format_RGB32)
        for image in (horizontal, vertical):
            image.fill(0xff112233)
        self.assertNotEqual(digest(horizontal), digest(vertical))


class DisplayTests(unittest.TestCase):
    def test_single_window_uses_actual_display(self):
        source = Path("tests/fixtures/Desk.qml")
        steps = [{"click": [60, 70]}, {"resize": [460, 320]}, {"click": [90, 90]}]
        with TemporaryDirectory(dir=".local") as folder:
            screens = []
            for platform in ("offscreen", "xcb"):
                dest = Path(folder) / platform
                record(source, dest, [360, 240], steps, x11=platform == "xcb", delay=120, single=True)
                rows = [json.loads(r) for r in (dest / "steps.jsonl").read_text().splitlines()]
                self.assertEqual([r["action"] for r in rows], [None, *steps])
                self.assertEqual(rows[-1]["size"], [460, 320])
                self.assertFalse(list(dest.glob("*output.png")))
                for row in rows:
                    self.assertEqual(row["platform"], platform)
                    self.assertIsNone(row["second"])
                    self.assertNotIn("output", row)
                    self.assertEqual(row["frames"], [])
                    self.assertTrue(row["focus"])
                screens.append([row["editor"] for row in rows])
                self.assertNotEqual(screens[-1][0], screens[-1][1])
                self.assertNotEqual(screens[-1][2], screens[-1][3])
            self.assertEqual(screens[0], screens[1])

    def test_offscreen_and_private_xvfb(self):
        actions = [{"key": "F8"}, {"key": "ESC"}, {"key": "CTRL+ENTER"},
                   {"click": [85, 50]}, {"click": [245, 50]}, {"click": [410, 50]},
                   {"key": "F8"}, {"click": [585, 55]}, {"key": "CTRL+A"}, {"text": "한"},
                   {"preedit": "글"}, {"text": "글"}, {"key": "ENTER"}, {"key": "SHIFT+LEFT"},
                   {"key": "BACKSPACE"}, {"resize": [1200, 840]}, {"key": "CTRL+A"},
                   {"preedit": "ㅎ"}, {"compose": {"commit": "한", "preedit": "ㅂ"}},
                   {"text": "빛"}, {"key": "ENTER"}]
        with TemporaryDirectory(dir=".local") as work:
            places = [Path(work) / name for name in ("offscreen", "xcb")]
            reports = []
            for path in places:
                record(APP, path, [1000, 700], actions, x11=path.name == "xcb", delay=260)
                series = [json.loads(line) for line in (path / "steps.jsonl").read_text().splitlines()]
                self.assertEqual([s["action"] for s in series], [None, *actions])
                self.assertEqual(series[-1]["size"], [1200, 840])
                self.assertNotEqual(series[0]["output"], series[1]["output"])
                self.assertEqual(series[0]["output"], series[2]["output"])
                self.assertNotEqual(series[2]["output"], series[3]["output"])
                self.assertEqual(series[4]["output"], series[6]["output"])
                self.assertEqual(len(series[6]["frames"]), 2)
                self.assertNotEqual(series[6]["output"], series[7]["output"])
                self.assertNotEqual(series[12]["output"], series[13]["output"])
                self.assertEqual(series[-2]["output"], series[13]["output"])
                self.assertNotEqual(series[-2]["output"], series[-1]["output"])
                for s in series:
                    self.assertTrue(s["focus"])
                    self.assertEqual(s.pop("platform"), path.name)
                    self.assertEqual(s["second"], [640, 360])
                    self.assertNotIn(None, s["frames"])
                    for code in s["frames"]:
                        self.assertTrue((path / f"frame-{code}.png").is_file())
                reports.append(series)
                with self.assertRaises(ValueError):
                    record(APP, path, SIZE, [])
            self.assertEqual([s["frames"] for s in reports[0]], [s["frames"] for s in reports[1]])
            # Caret blink in a live input can differ. Check the entire output at every step.
            for i in range(len(actions) + 1):
                with Image.open(places[0] / f"{i:02}-output.png") as a, \
                        Image.open(places[1] / f"{i:02}-output.png") as b:
                    self.assertEqual(a.size, b.size)
                    self.assertIsNone(ImageChops.difference(a.convert("RGB"), b.convert("RGB")).getbbox())
                    self.assertEqual(reports[0][i]["output"], reports[1][i]["output"])
