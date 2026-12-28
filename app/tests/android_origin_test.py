"""A real click and a complete label do not prove that a custom button was drawn."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

from research.android.package import test_resources as compile_theme
from research.android.run import run


class ContentOrigin(unittest.TestCase):
    def test_label_touch_and_pixels(self):
        source = Path("tests/fixtures/origin/MainActivity.java")
        actions = [{"shot": "first"}]
        for i in range(1, 6):
            actions.extend([{"tap": [180, i*64+32]}, {"shot": f"hit{i}"}])
        actions.extend([{"recreate": True}, {"shot": "again"},
                        {"resize": [412, 892]}, {"shot": "wide"}])
        with TemporaryDirectory(dir=".local") as directory:
            out = Path(directory)
            theme = out / "theme.apk"
            compile_theme(theme)
            run(source, out, 360, 640, actions, resources=theme)
            for i in range(1, 6):
                frame = json.loads((out / f"hit{i}.json").read_text())
                self.assertEqual(next(v["text"] for v in frame["views"] if v["class"] == "TextView"),
                                 str(i))
            for name, width in (("first", 360), ("again", 360), ("wide", 412)):
                data = json.loads((out / (name + ".json")).read_text())
                buttons = [v for v in data["views"] if v["class"] == "Tile"]
                self.assertEqual(len(buttons), 5)
                with Image.open(out / (name + ".png")) as screen:
                    for i, tile in enumerate(buttons):
                        x, y, w, h = tile["rect"]
                        self.assertEqual(w, width)
                        self.assertEqual(tile["text"], "한 장 고르기")
                        self.assertTrue(tile["intersects"] and tile["clickable"] and tile["enabled"])
                        self.assertEqual(tile["ellipsis"], 0)
                        self.assertTrue(tile["lastLineInView"])
                        n, layout, scroll = map(int, tile["label"].split("/"))
                        self.assertEqual(n, i)
                        self.assertEqual(layout, width if i in (2, 3) else 1048576)
                        self.assertEqual(scroll, (layout - width) // 2)
                        pixels = screen.crop((x, y, x+w, y+h)).convert("L")
                        self.assertEqual(pixels.getextrema()[0] < 150, i != 1, (name, i))
