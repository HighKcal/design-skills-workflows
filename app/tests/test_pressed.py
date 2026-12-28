import unittest

from PIL import Image

from research.cases import pressed


def example():
    states = {key: Image.new("RGB", (3, 2), color) for key, color in
              [("start", "navy"), ("back", "white"), ("proof", "green")]}
    frames = {name: states["start"] for name in ("start", "drag-initial", "drag-down", "drag-cancel")}
    for i in range(3):
        prefix = str(i) + "-"
        for name in ("arrive", "late", "repeat", "back"):
            frames[prefix + name] = states["back"]
        frames[prefix + "proof"] = states["proof"]
        frames[prefix + "reset"] = states["start"]
    return frames


class PressedTests(unittest.TestCase):
    def test_only_paint_invalidation_changes(self):
        for tag in ("a", "b"):
            base = pressed.source(tag, False).splitlines()
            revised = pressed.source(tag, True).splitlines()
            pos = next(i for i, line in enumerate(revised) if "void drawableStateChanged()" in line)
            self.assertEqual(base, revised[:pos] + revised[pos+4:])
            self.assertEqual(revised[pos+2].strip(), "invalidate();")
            self.assertIn(pressed.TRIALS[tag][2], base[pos-1])

    def test_route_covers_each_last_action(self):
        taps, shots = [], []
        pressed.route(lambda i, t: taps.append(i), shots.append, lambda t: None)
        self.assertEqual(len(taps), 24)
        self.assertEqual(set(shots), {key for key in example() if not key.startswith("drag-")})
        for z in range(0, 24, 8):
            self.assertEqual(sorted(taps[z:z+3]), [0, 1, 2])
            self.assertEqual(taps[z+3:z+8], [taps[z], 3, 4, 3, 5])
        self.assertEqual(set(taps[2::8]), {0, 1, 2})

    def test_new_press_and_late_paint_are_separate(self):
        old, new = example(), example()
        old["1-late"] = old["1-late"].copy()
        old["1-late"].putpixel((1, 0), (2, 2, 2))
        new["drag-down"] = new["start"].copy()
        new["drag-down"].putpixel((0, 1), (2, 3, 4))
        (a, before), (b, after) = pressed.compare(old.__getitem__, new.__getitem__)
        self.assertIsNone(a)
        self.assertEqual(b, (0, 1, 1, 2))
        self.assertEqual(before[1], (None, (1, 0, 2, 1), None))
        self.assertEqual(after, [(None, None, None)] * 3)

    def test_mismatched_story_cannot_explain_paint(self):
        old = example()
        for key in ("1-back", "0-proof", "2-reset", "drag-initial", "drag-cancel", "start"):
            changed = example()
            changed[key] = Image.new("RGB", (3, 2), "red")
            with self.assertRaises(ValueError):
                pressed.compare(old.__getitem__, changed.__getitem__)
        consistently_wrong = example()
        for i in range(3):
            consistently_wrong[f"{i}-proof"] = Image.new("RGB", (3, 2), "orange")
        with self.assertRaises(ValueError):
            pressed.compare(old.__getitem__, consistently_wrong.__getitem__)
        with self.assertRaises(ValueError):
            pressed.report(lambda _: old["start"])
