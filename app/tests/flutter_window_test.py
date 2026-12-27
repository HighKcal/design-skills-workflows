"""A real Flutter GTK window in a fresh virtual display, with a private AT-SPI bus."""
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest

from PIL import Image, ImageChops

from research.flutter.desktop import FONTS, LIBRARY, SHADERS, preview
from research.flutter.setup import digest
from research.xdisplay import prepare

SOURCE = Path("tests/fixtures/flutter/main.dart")


def click(x, y):
    return [{"click": [x, y]}, {"move": [3, 3]}, {"wait": 650}]


ACTIONS = [
    {"wait": 320}, {"shot": "first"}, *click(90, 175), {"shot": "blocked"},
    *click(90, 175), {"shot": "one"}, {"click": [80, 108]},
    {"key": "X"}, {"key": "K"}, {"shot": "typing"},
    *click(90, 175), {"shot": "saved"}, *click(180, 298), {"shot": "second"},
    {"resize": [680, 500]}, {"wait": 350}, {"shot": "wide"},
    {"resize": [360, 720]}, {"wait": 350}, {"shot": "again"},
]


class FlutterWindowTest(unittest.TestCase):
    def test_refuse_bad_output_and_input(self):
        with TemporaryDirectory(dir=".local") as directory:
            base = Path(directory)
            dest = base / "out"
            for path in [base, Path("tests/out"), Path(".local/flutter-gtk/out"),
                         Path(".local/compose/out"), Path(".local/flutter/out")]:
                for option in ("build", "exercise"):
                    with self.assertRaisesRegex(ValueError, "new .local"):
                        preview(SOURCE, **{option: path})
            for opts in (dict(actions=ACTIONS), dict(build=dest, atspi=True)):
                with self.assertRaisesRegex(ValueError, "require --exercise"):
                    preview(SOURCE, **opts)
            with self.assertRaisesRegex(ValueError, "GTK session"):
                prepare(base, dest, 360, 720, ACTIONS, 60, atspi=True)
            with self.assertRaisesRegex(ValueError, "desktop window"):
                preview(SOURCE, exercise=dest, actions=[{"tap": [20, 20]}, {"shot": "done"}])
            self.assertFalse(dest.exists())

    def test_built_app_and_real_clicks(self):
        with TemporaryDirectory(dir=".local") as directory:
            base = Path(directory).resolve()
            out, bundle = base / "shots", base / "bundle"
            preview(SOURCE, build=bundle)
            assets = bundle / "data/flutter_assets"
            self.assertEqual(digest(bundle / "lib" / LIBRARY).hex(),
                             "45356a87698e93a4834ba398d8d229534c6b3024b43a8c5526ff7ddb5550a216")
            for src, dest in SHADERS:
                expected = ("bc7599dbbbaab310efe41520574138d21fb18a88c8fe4495ed79315309336f6f"
                            if "stretch" in src else
                            "21975d71de6c4a6ef89eee193565b8d5583136ba5810565dbea3b4556fd70274")
                self.assertEqual(digest(assets / dest / Path(src).name).hex(), expected)
            fonts = json.loads((assets / "FontManifest.json").read_text())
            self.assertEqual({f["family"] for f in fonts}, FONTS.keys())
            for entry in fonts:
                self.assertTrue((assets / entry["fonts"][0]["asset"]).is_file())
            for notice in ["LICENSE", "OFL.txt", "MaterialIcons_LICENSE.txt",
                           "sky_engine/LICENSE", "material_ui/LICENSE"]:
                self.assertTrue((bundle / "licenses" / notice).is_file())
            # Invalid dimensions exit before GTK starts.
            bad = subprocess.run([bundle / "preview", "320", "0"], capture_output=True, env={}, timeout=5)
            self.assertEqual(bad.returncode, 2)
            self.assertIn(b"Usage", bad.stderr)
            display = prepare(base, out, 360, 720, ACTIONS, 60, gtk=True, atspi=True)
            display.exercise([bundle / "preview", "360", "720", display.title], [bundle])
            frames = {f.stem: json.loads(f.read_text()) for f in out.glob("*.json")}

            def entry(key, label):
                node, = [n for n in frames[key] if n["name"] == label]
                return node

            def crop(key, box):
                with Image.open(out / (key + ".png")) as image:
                    return image.crop(box).convert("RGB")

            button = entry("first", "표시하기")
            self.assertEqual(button["role"], "button")
            self.assertIn("Tap", button["actions"])
            self.assertNotIn("enabled", entry("first", "비활성")["states"])
            self.assertNotIn("좌표 대조", [n["name"] for n in frames["first"]])
            # Hidden row and partially visible row can both have an action.
            for name in ["항목 2", "항목 3"]:
                self.assertIn("Tap", entry("first", name)["actions"])
                self.assertIn("showing", entry("first", name)["states"])
            self.assertIn("visible", entry("first", "항목 2")["states"])
            self.assertNotIn("visible", entry("first", "항목 3")["states"])
            self.assertEqual(frames["first"], frames["blocked"])
            self.assertEqual(digest(out / "first.png"), digest(out / "blocked.png"))
            title = (0, 0, 360, 75)
            old = crop("blocked", title)
            current = crop("one", title)
            self.assertIsNotNone(ImageChops.difference(old, current).getbbox())
            for key, count in (("first", 0), ("one", 1), ("typing", 1), ("saved", 2)):
                self.assertTrue(entry(key, f"표시한 곳 {count}"))
            editor, = [node for node in frames["typing"] if node["role"] == "text"]
            self.assertEqual(editor["text"], "xk")
            self.assertIn("focused", editor["states"])
            for key in ["second", "wide", "again"]:
                for name in ["표시한 곳 2", "기록 xk", "선택 1"]:
                    self.assertIn("visible", entry(key, name)["states"])
                chosen = entry(key, "항목 1")
                self.assertIn("selected", frames[key][chosen["parent"]]["states"])
                self.assertNotIn("selected", chosen["states"])
                for box in [title, (24, 86, 125, 130), (0, 357, 270, 412)]:
                    self.assertIsNone(ImageChops.difference(crop(key, box), crop("second", box)).getbbox())
