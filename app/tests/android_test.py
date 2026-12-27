"""Optional Linux host suite. Run after bash research/env.sh android-setup."""

import json
from pathlib import Path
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

    def test_tap_composition_and_recreation(self):
        actions = json.loads((FIXTURE / "actions.json").read_text())
        with TemporaryDirectory(dir=".local") as directory:
            dest = Path(directory)
            run(FIXTURE / "MainActivity.java", dest, actions=actions)
            sequence = ["start", "blocked", "changed", "partial", "typed",
                        "restored", "wide", "again"]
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
                    if i >= 3:
                        self.assertTrue(field["focus"])
                        self.assertEqual(field["selection"], [len(field["text"])] * 2)
                    with Image.open(dest / (name + ".png")) as image:
                        self.assertEqual(image.size, (width, height))
                        self.assertEqual(image.getpixel((11, 20))[:3],
                                         (36, 88, 171) if i < 2 else (176, 55, 36))
                        self.assertEqual(image.getpixel((width//2+52, height//2))[:3], (34, 34, 34))


if __name__ == "__main__":
    unittest.main()
