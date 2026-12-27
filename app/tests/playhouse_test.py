"""Restore a measured mark exactly and also keep the adjacent ruler usable."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import ImageChops

from research.cases.rehearsal import BOARDS, image, same, verify_state
from research.cases.shadow import magnification, measure
from research.compose.run import run
from research.compose.window import exercise

SOURCE = Path("examples/playhouse/App.kt")


def moves(scene):
    """Actions apply to the public example at 1 px/dp. All results below are mm."""
    actions, readings = [], {}

    def keys(*names):
        actions.extend({"key": k} for k in names)

    def click(x, y):
        actions.append({"click": [x, y]})

    def record(label, mm, tape=681):
        actions.append({"shot": label})
        readings[label] = (mm, tape)

    record("initial", 0, None)
    click(455, 513)
    keys("RIGHT", "M")
    record("saved", 681)
    keys("HOME", "CTRL+M", "CTRL+DELETE")
    record("home", 0)
    for x, y, tag, mm in [
        (456, 496, "flag", 681), (460, 497, "edge", 681),
        (455, 513, "stem", 681), (459, 513, "nearby", 687),
        (457, 513, "neighbor", 683), (456, 539, "ticks", 682),
        (455, 536, "lower", 680), (465, 497, "right", 681), (466, 497, "beyond", 699),
    ]:
        click(x, y)
        record(tag, mm)
    for drag, tag, mm in [
        ([456, 496, 458, 496], "jitter", 681),
        ([456, 496, 459, 496], "intent", 687),
        ([459, 496, 489, 513], "pull", 740),
        ([420, 513, 456, 513], "arrive", 682),
        ([450, 513, 461, 513], "cross", 691),
    ]:
        keys("HOME")
        actions.append({"mouseDrag": drag})
        record(tag, mm)
        if scene:
            keys("HOME")
            actions.append({"mouseDragBeforeFrame": drag})
            record(tag + "Fast", mm)
    keys("R", "LEFT")
    record("minus", 680)
    keys("R")
    click(273, 465)
    record("plus", 682)
    click(568, 513)
    for key, tag, mm in [("LEFT", "below", 879), ("RIGHT", "touch", 880),
                         ("RIGHT", "clipped", 881), ("END", "end", 1199)]:
        keys(key)
        record(tag, mm)
    keys("M", "HOME")
    click(747, 496)
    record("endReturn", 1199, 1199)
    keys("HOME", "RIGHT", "M", "END")
    click(73, 496)
    record("one", 1, 1)
    keys("DELETE")
    click(456, 496)
    record("cleared", 682, None)
    click(455, 513)
    keys(*["RIGHT"] * 4, "M", "HOME")
    actions.append({"resize": [1240, 800]})
    record("wide", 0, 684)
    click(693, 691)
    record("wideFlag", 684, 684)
    click(695, 708)
    record("wideNear", 687, 684)
    keys("R", "RIGHT")
    record("wideKey", 685, 684)
    if scene:
        actions.append({"resize": [820, 600]})
        for scale, tag in [(1.25, "large"), (1.5, "larger")]:
            actions.append({"fontScale": scale})
            keys("HOME")
            click(456, 496)
            record(tag + "Flag", 684, 684)
            keys("HOME", *(["PAGEUP"] * 8), *(["SHIFT+RIGHT"] * 8))
            record(tag + "Touch", 880, 684)
            keys("RIGHT")
            record(tag + "Clip", 881, 684)
            keys("END")
            record(tag + "End", 1199, 684)
        actions.append({"resize": [1240, 800]})
        record("wideEnd", 1199, 684)
    return actions, readings


def nodes(folder, key):
    return json.loads((folder / (key + ".json")).read_text())["layers"][0]["merged"]


class PlayhouseTest(unittest.TestCase):
    def test_whole_pixel_roundtrip(self):
        # Even rounding to the closest pixel can change an exact physical measurement.
        for length, count in [(676, 524), (1036, 164)]:
            def quantize(value):
                px = (value * length + 600) // 1200
                return min(1199, (px * 1200 + length // 2) // length)
            errors = [abs(quantize(v) - v) for v in range(1200)]
            self.assertEqual((max(errors), sum(errors)), (1, count))

    def inspect(self, scene, window):
        for key, (distance, mark) in moves(True)[1].items():
            verify_state(scene, key, distance, mark)
            items = nodes(scene, key)
            labels = [label for n in items for label in n.get("text", [])]
            subtitle = ("등불 바로 앞" if distance == 1199 else "귀 끝이 잘려요" if distance > 880
                        else "귀 끝이" if distance == 880 else "그림자극 연습")
            self.assertTrue(any(label.startswith(subtitle) for label in labels), key)
            if distance == 880:
                self.assertTrue(any("닿아요" in label for label in labels))
            for title, disabled in [("0.1 cm 줄이기", distance == 0), ("0.1 cm 늘리기", distance == 1199)]:
                target, = [n for n in items if title in n.get("description", [])]
                self.assertEqual(target["disabled"], disabled)
            for node in items:
                for layout in node.get("layouts", []):
                    self.assertFalse(layout["exceededLines"] or layout["heightOverflow"], (key, node))
                    self.assertEqual(layout["end"], layout["length"], (key, node))
            ticks, = [n for n in items if "120" in n.get("text", [])]
            light, = [n for n in items if "등불" in n.get("text", [])]
            self.assertGreaterEqual(light["bounds"][0] - ticks["bounds"][2], 5, key)
        for key in ("saved", "pull", "below", "touch", "clipped", "wideFlag"):
            wide = key.startswith("wide")
            reference = image(scene, "wide" if wide else "initial")
            cloth = BOARDS["R"][int(wide)].cloth
            delta = measure(reference, image(scene, key), cloth)
            position = moves(True)[1][key][0] / 10
            expected = min(60, 16 * magnification(position))
            self.assertIsNotNone(delta.top)
            self.assertLessEqual(abs(delta.top - expected) * (cloth[3] - cloth[1]) / 60, 1)
            self.assertEqual(len(delta.shape_on_paper(15, position)), 2)
        for tag in ["jitter", "intent", "pull", "arrive", "cross"]:
            same(scene, [tag, tag + "Fast"])
        near = ["saved", "flag", "edge", "stem", "jitter"]
        for folder in [scene, window]:
            same(folder, near)
            same(folder, ["initial", "home"], BOARDS["R"][0].cloth)
        for name in moves(False)[1]:
            a, b = image(scene, name), image(window, name)
            self.assertEqual(a.size, b.size)
            delta = ImageChops.difference(a, b)
            _, y1, _, y2 = BOARDS["R"][int(a.width == 1240)].cloth
            self.assertIsNone(delta.crop((0, 0, a.width, y1)).getbbox(), name)
            self.assertIsNone(delta.crop((0, y2, a.width, a.height)).getbbox(), name)
            self.assertLessEqual(max(h for _, h in delta.getextrema()), 1, name)

    def test_two_jvms_and_window(self):
        with TemporaryDirectory(dir=".local") as folder:
            scene, window = Path(folder) / "stage", Path(folder) / "window"
            run(SOURCE, scene, 820, 600, moves(True)[0], repeat=True)
            exercise(SOURCE, window, 820, 600, moves(False)[0])
            self.inspect(scene, window)
