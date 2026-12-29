"""Optional offscreen counterexamples. Do not use the altered windows for a behavior trial."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PySide6.QtGui import QFont, QFontInfo, QFontMetrics

from research.quick import application, session
from research.qt_letters import changed, probe, query, replay
from research.qt_pair import screen, wait
from research.qt_stage import record

APP = "tests/fixtures/KoreanLabel.qml"


class LabelTests(unittest.TestCase):
    def test_crop_overlay_and_second_copy(self):
        application()
        font = QFont("Noto Sans CJK KR")
        font.setPixelSize(32)
        font.setStyleStrategy(QFont.NoFontMerging)
        self.assertEqual(QFontInfo(font).family(), font.family())
        self.assertTrue(all(QFontMetrics(font).inFontUcs4(ord(c)) for c in "한가람온"))
        samples, muted = {}, {}
        for mode in ("full", "short", "narrow", "clip", "parent", "cover", "half", "copy", "elide"):
            with session(APP, 220, 72) as trial:
                win = trial.window
                win.setProperty("mode", mode)
                wait(80)
                samples[mode] = screen(win)
                text = "한가" if mode == "short" else "한가람"
                if mode == "copy":
                    with self.assertRaisesRegex(ValueError, "one visible"):
                        probe(win, text)
                muted[mode] = probe(win, text, path=[0, 0], ms=60)
                self.assertEqual(screen(win), samples[mode])
        short, full = samples["short"], samples["full"]
        edge = changed(full, short)
        self.assertGreater(edge["pixels"], 0)
        self.assertEqual(muted["full"]["pixels"] - muted["short"]["pixels"], edge["pixels"])
        self.assertEqual(full, samples["copy"])
        self.assertEqual(full, samples["narrow"])
        self.assertLess(muted["narrow"]["label"]["rect"][2], muted["narrow"]["label"]["painted"][0])
        for mode in ("parent", "cover", "half", "copy"):
            self.assertEqual(muted[mode]["label"], muted["full"]["label"])
        for mode in ("parent", "clip", "cover", "copy"):
            self.assertEqual(muted[mode]["pixels"], muted["short"]["pixels"])
            self.assertFalse(muted[mode]["label"]["truncated"])
            if mode != "copy":
                self.assertEqual(samples[mode], short)
        self.assertLess(muted["short"]["pixels"], muted["half"]["pixels"])
        self.assertLess(muted["half"]["pixels"], muted["full"]["pixels"])
        self.assertTrue(muted["elide"]["label"]["truncated"])
        self.assertNotEqual(short, samples["elide"])

    def test_substitution_reaches_the_composition(self):
        for mode, different in (("full", True), ("parent", False), ("copy", True), ("cover", False)):
            with session(APP, 220, 72) as trial:
                win = trial.window
                win.setProperty("mode", mode)
                wait(80)
                self.assertEqual(query(win)[0]["text"], "한가람")
                result = probe(win, "한가람", path=[0, 0], substitute="한가온", ms=60)
                self.assertEqual(result["pixels"] > 0, different)
                if different:
                    self.assertGreaterEqual(result["bounds"][0], 12 + win.property("edge"))

    def test_unaligned_reference(self):
        with session(APP, 220, 72) as trial:
            with self.assertRaisesRegex(ValueError, "Reference scene"):
                probe(trial.window, "한가람", expected="not the same window", ms=50)
            with self.assertRaises(ValueError):
                probe(trial.window, "없는 이름")

    def test_equal_pixels_after_probe_do_not_restore_the_binding(self):
        photos = []
        for change in (False, True):
            with session(APP, 220, 72) as trial:
                win = trial.window
                if change:
                    probe(win, "한가람", substitute="한가온", ms=60)
                photos.append(screen(win))
                win.setProperty("mode", "other")
                wait(100)
                photos.append(screen(win))
                self.assertEqual(query(win)[0]["text"], "한가람" if change else "한가온")
        self.assertEqual(photos[0], photos[2])
        self.assertNotEqual(photos[1], photos[3])
        self.assertEqual(photos[0], photos[3])

    def test_replay_uses_new_window_and_matches_baseline(self):
        with TemporaryDirectory(dir=".local") as folder:
            app = "tests/fixtures/TwoWindows.qml"
            dest = Path(folder) / "first"
            data = [{"click": [585, 55]}, {"key": "CTRL+A"}, {"text": "한글"}, {"key": "ENTER"}]
            record(app, dest, [920, 500], data, delay=120)
            picture = dest / "04-output.png"
            initial = picture.read_bytes()
            report = replay(app, dest, 4, "output", "0 한글", substitute="0 한가")
            self.assertTrue(report["sameGeometry"])
            self.assertGreater(report["pixels"], 0)
            self.assertEqual(picture.read_bytes(), initial)
            picture.write_bytes((dest / "00-output.png").read_bytes())
            with self.assertRaisesRegex(ValueError, "reference screenshot"):
                replay(app, dest, 4, "output", "0 한글")
            picture.write_bytes(initial)
            log = dest / "steps.jsonl"
            log.write_text(log.read_text().replace("한글", "다름"))
            with self.assertRaisesRegex(ValueError, "Audience frame"):
                replay(app, dest, 4, "output", "0 한글")
