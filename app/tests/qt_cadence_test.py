"""Check separate clocks, window events and the pixels delivered to the other window."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

from research.qt_cadence import record, sequence
from research.qt_record import picture

APP = Path("tests/fixtures/ClickCounter.qml")
SIZE = [900, 620]
TWO = [{"click": [450, 310]}, {"click": [450, 310]}]


class CadenceTests(unittest.TestCase):
    def trial(self, *, actions=TWO, gap=50, events=True, watch=True, **kw):
        with TemporaryDirectory(dir=".local") as work:
            folder = Path(work).absolute() / "trial"
            row = record(APP, folder, SIZE, actions, gap, events=events, watch=watch, **kw)
            self.assertEqual(row["actions"], actions)
            self.assertEqual(row["size"], SIZE)
            self.assertEqual(row["output"], [640, 360])
            self.assertEqual(row["gap"], gap)
            self.assertEqual(len(row["dispatch"]), len(actions))
            for label, which in (("start", "before"), ("end", "after")):
                for pane, dims in (("editor", SIZE), ("output", row["output"])):
                    path = folder / f"{label}-{pane}.png"
                    self.assertEqual(picture(path, dims)["pixels"], row[which][pane])
            for digest in row["after"]["frames"] or []:
                self.assertIsNotNone(digest)
                path = folder / f"frame-{digest}.png"
                self.assertEqual(picture(path, row["output"])["pixels"], digest)
            with Image.open(folder / "end-output.png") as image:
                row["color"] = image.convert("RGB").getpixel((5, 5))
            return row

    def check_clicks(self, row, double, delta=None, x=450):
        events = row["events"]
        press = [e for e in events if e["kind"] == "MouseButtonPress"]
        self.assertEqual([v["point"] for v in press], [[x, 310], [x, 310]])
        self.assertEqual(sum(e["kind"] == "MouseButtonDblClick" for e in events), int(double))
        self.assertEqual(sum(e["kind"] == "MouseButtonRelease" for e in events), 2)
        diff = press[1]["stamp"] - press[0]["stamp"]
        if delta is not None:
            self.assertEqual(diff, delta)
        self.assertEqual(diff < row["interval"], double)

    def test_default_and_explicit_qtest_clock(self):
        default = self.trial()
        combined = self.trial(stamp_gap=50)
        split = self.trial(stamp_gap=585)
        self.check_clicks(default, False, 502)
        self.check_clicks(combined, True, 50)
        self.check_clicks(split, False, 585)
        self.assertEqual(default["after"]["output"], split["after"]["output"])
        self.assertNotEqual(default["after"]["output"], combined["after"]["output"])
        delayed = self.trial(gap=585, stamp_gap=50)
        self.check_clicks(delayed, True, 50)
        self.assertGreater(delayed["dispatch"][1], delayed["interval"])
        self.assertEqual(delayed["after"]["output"], combined["after"]["output"])

    def test_private_display_and_unobserved(self):
        private = self.trial(x11=True)
        quiet = self.trial(x11=True, events=False, watch=False)
        combined = self.trial(stamp_gap=50)
        self.check_clicks(private, True)
        self.assertEqual(private["platform"], "xcb")
        self.assertIsNone(quiet["events"])
        self.assertIsNone(quiet["after"]["frames"])
        self.assertEqual(private["after"]["output"], quiet["after"]["output"])
        self.assertEqual(private["after"]["output"], combined["after"]["output"])

    def test_double_click_listener_and_rejection(self):
        results = {}
        for platform, params in (("qtest", {"stamp_gap": 50}), ("xcb", {"x11": True})):
            for x in (150, 450, 750):
                row = self.trial(actions=[{"click": [x, 310]}] * 2, **params)
                self.check_clicks(row, True, x=x)
                self.assertEqual(row["color"], (255, 165, 0) if x == 150 else (0, 0, 255))
                results[platform, x] = row["after"]["output"]
            self.assertEqual(results[platform, 450], results[platform, 750])
            self.assertNotEqual(results[platform, 150], results[platform, 750])
        for x in (150, 450, 750):
            self.assertEqual(results["qtest", x], results["xcb", x])

    def test_press_release_and_key_while_held(self):
        app = Path("tests/fixtures/TwoWindows.qml")
        down, up = {"press": [90, 54]}, {"release": [90, 54]}
        with TemporaryDirectory(dir=".local") as work:
            for x11 in (False, True):
                def play(name, group):
                    folder = Path(work) / f"{name}-{x11}"
                    result = record(app, folder, [920, 500], group, 75, x11=x11, events=True)
                    return result["after"]["output"]
                inside = play("inside", [down, up])
                outside = play("outside", [down, {"move": [15, 160]}, {"release": [15, 160]}])
                normal = play("normal", [{"click": [90, 54]}])
                reset = play("reset", [{"key": "ESC"}])
                self.assertEqual(inside, normal)
                self.assertEqual(outside, reset)
                more = play("change", [down, {"key": "F8"}, up])
                expected = play("keys", [{"key": "F8"}, {"key": "F8"}])
                self.assertEqual(more, expected)

    def test_same_point_and_frames_do_not_identify_the_recipient(self):
        from research.qt_cadence import dispatch
        from research.qt_pair import session

        app = Path("tests/fixtures/ClickSwap.qml")
        with TemporaryDirectory(dir=".local") as work:
            observations = []
            for switch, receipt in ((False, "A1A2"), (True, "A1B2")):
                prefix = [{"key": "F4"}] if switch else []
                with session(app, SIZE) as pair:
                    for action in prefix:
                        pair.act(action, 70)
                    for action, stamp in zip(TWO, [1, 49]):
                        dispatch(pair, action, 70, stamp)
                    aggregate = pair.sample()[0]
                    self.assertEqual(pair.editor.property("receipt"), receipt)
                    pair.act({"key": "F6"})
                    detail = pair.sample()[0]["output"]
                folder = Path(work) / str(switch)
                actions = [*prefix, *TWO, {"wait": 170}, {"key": "F6"}]
                row = record(app, folder, SIZE, actions, 70, x11=True, events=True, watch=True)
                self.check_clicks(row, True)
                self.assertEqual(row["after"]["output"], detail)
                self.assertEqual(row["after"]["frames"], aggregate["frames"] + [detail])
                self.assertEqual(aggregate["frames"][-1], aggregate["output"])
                observations.append((aggregate, detail))
            self.assertEqual(observations[0][0], observations[1][0])
            self.assertNotEqual(observations[0][1], observations[1][1])

    def test_double_click_across_adjacent_areas(self):
        for left, right, double, expected in ((299, 300, 1, (0, 0, 255)),
                                               (300, 299, 1, (255, 165, 0)),
                                               (297, 302, 1, (0, 0, 255)),
                                               (296, 302, 0, (255, 165, 0))):
            row = self.trial(actions=[{"click": [x, 310]} for x in (left, right)], stamp_gap=50)
            self.assertEqual(sum(e["kind"] == "MouseButtonDblClick" for e in row["events"]), double)
            self.assertEqual(row["color"], expected)
            self.assertEqual(row["distance"], 5)
        for stamp_gap in (399, 400):
            row = self.trial(stamp_gap=stamp_gap)
            self.assertEqual(row["interval"], 400)
            self.check_clicks(row, stamp_gap < 400, stamp_gap)

    def test_invalid_sequence_and_mode(self):
        down, up = {"press": [20, 10]}, {"release": [20, 10]}
        sequence([down, {"key": "F8"}, up], SIZE)
        for group in ([], TWO * 9, [up], [down], [down, down, up], [down, *TWO, up],
                      [{"press": [0, 0]}, up], [down, {"release": [900, 200]}],
                      [{"resize": SIZE}], [{"text": "한"}], [None]):
            with self.assertRaises(ValueError):
                sequence(group, SIZE)
        for opts in ({"gap": 0}, {"stamp_gap": 1}, {"stamp_gap": True},
                     {"stamp_gap": 60, "x11": True}, {"stamp_gap": 80, "actions": [down, up]}):
            with self.assertRaises(ValueError):
                self.trial(**opts)
