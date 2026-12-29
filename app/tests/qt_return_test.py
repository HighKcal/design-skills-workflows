"""Compare the same name after returning with a smaller but factual change to its caption."""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from PIL import ImageChops

from research.qt_letters import changed, pixels
from research.qt_pair import session

SOURCE = Path("tests/fixtures/ReturnLabel.qml")
MODES = ("normal", "alone", "later", "name", "both", "layer")
KEYS = "BAKKCDBA"


def trace(mode, observe=True):
    if mode not in MODES:
        raise ValueError(mode)
    with TemporaryDirectory(dir=".local") as tmp:
        # A startup choice. Changing it on a running window would change what was painted first.
        path = Path(tmp) / SOURCE.name
        path.write_text(SOURCE.read_text().replace('"normal"', json.dumps(mode)))
        entries = []
        images = []
        with session(path, [1120, 720], observe=observe) as pair:
            for key in [None, *KEYS]:
                if key:
                    pair.act({"key": key}, 90)
                info, (_, viewer), _ = pair.sample()
                entries.append((pair.editor.record(), info))
                images.append(viewer)
    return entries, images


def difference(first, second):
    d = ImageChops.difference(pixels(first), pixels(second))
    return dict(**changed(first, second), maximum=[v for _, v in d.getextrema()])


def summary(mode, observe=True):
    entries, images = trace(mode, observe)
    return dict(mode=mode,
                returned=difference(images[0], images[2]),
                typo=difference(images[4], images[5]),
                black=pixels(images[3]).getextrema(),
                output=[step["output"] for _, step in entries],
                frames=[step["frames"] for _, step in entries],
                focus=[step["focus"] for _, step in entries],
                captions=[s for s, _ in entries])


def fresh(*modes, observe=True):
    # The application process, not just the QML object, is part of the condition.
    args = ["bash", "research/env.sh", "qt", "-m", "tests.qt_return_test", *modes]
    if not observe:
        args.append("--no-watch")
    run = subprocess.run(args, capture_output=True, text=True, timeout=90, check=True)
    if run.stderr:
        raise RuntimeError(run.stderr)
    return json.loads(run.stdout)


class Returns(unittest.TestCase):
    def check_route(self, r):
        initial = "이현/모퉁이책방/false"
        other = "서도윤/모퉁이책방/false"
        wrong = "이현/모퉁이책상/false"
        blank = "이현/모퉁이책방/true"
        self.assertEqual(r["captions"],
                         [initial, other, initial, blank, initial, wrong, initial, other, initial])
        self.assertEqual(r["black"], [[0, 0]] * 3)
        self.assertTrue(all(r["focus"]))
        output = r["output"]
        self.assertEqual(len(output), len(KEYS) + 1)
        self.assertEqual(len(output), len(r["frames"]))
        for frames, expected in zip(r["frames"][1:], output[1:]):
            self.assertEqual(set(frames), {expected})
        self.assertNotEqual(output[0], output[1])
        self.assertEqual(output[1], output[7])
        for i in (4, 6, 8):
            self.assertEqual(output[2], output[i])
        self.assertGreater(r["typo"]["pixels"], 0)
        self.assertGreaterEqual(r["typo"]["bounds"][1], 344)
        self.assertEqual(output[0] == output[2], r["returned"]["pixels"] == 0)

    def test_the_larger_change_can_be_the_same_text(self):
        first, = fresh("normal")
        self.check_route(first)
        edge, typo = first["returned"], first["typo"]
        self.assertGreater(edge["pixels"], typo["pixels"])
        self.assertLessEqual(edge["bounds"][3], 344)
        self.assertTrue(all(a < b for a, b in zip(edge["maximum"], typo["maximum"])))
        quiet, = fresh("normal", observe=False)
        self.assertEqual(quiet["frames"], [None] * len(first["output"]))
        self.assertEqual(dict(first, frames=quiet["frames"]), quiet)

    def test_fixed_title_and_drawing_context(self):
        for mode in MODES[1:]:
            with self.subTest(mode=mode):
                case, = fresh(mode)
                self.check_route(case)
                self.assertEqual(case["returned"]["pixels"] == 0, mode != "name")

    def test_new_window_in_the_same_process(self):
        first, second = fresh("normal", "normal")
        self.check_route(first)
        self.check_route(second)
        self.assertGreater(first["returned"]["pixels"], 0)
        self.assertEqual(second["returned"]["pixels"], 0)
        self.assertEqual(first["output"][1:], second["output"][1:])


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("modes", choices=MODES, nargs="+")
    parser.add_argument("--no-watch", action="store_true")
    args = parser.parse_args()
    print(json.dumps([summary(mode, not args.no_watch) for mode in args.modes], ensure_ascii=False))
