"""Compose JVM host tests. Run in app/ after local setup."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

from research.compose.run import plan, run
from research.compose.setup import artifacts

FIXTURE = Path("tests/fixtures/compose")


class ComposeTest(unittest.TestCase):
    def test_tools(self):
        jars = artifacts()
        self.assertEqual(len(jars), 32)
        for name in ("ui-desktop-1.8.2", "foundation-desktop-1.8.2",
                     "skiko-awt-runtime-linux-x64-0.9.4.2",
                     "kotlin-compiler-embeddable-2.1.21",
                     "kotlin-compose-compiler-plugin-embeddable-2.1.21"):
            self.assertIn(name + ".jar", jars)

    def test_bad_plans(self):
        for actions in [
            [], {}, [{"shot": "../item"}], [{"shot": "name"}] * 2, [{"shot": "x", "tap": [1, 2]}],
            [{"tap": [360, 110]}], [{"resize": [240, 200]}, {"drag": [100, 10, 260, 12]}],
            [{"key": "SHIFT+R"}], [{"wait": -1}], [{"scroll": [0, 0, 0, 0]}], [{"fontScale": True}],
            [{"text": "one\ntwo"}], [{"text": "🌒"}], [{"fontScale": float("nan")}],
        ]:
            with self.subTest(actions=actions), self.assertRaises(ValueError):
                plan(360, 400, actions if not actions else [*actions, {"shot": "final"}])
        self.assertEqual(plan(360, 480, None)[1], {"initial": (360, 480, 1)})

    def test_output_dir(self):
        for folder in ["tests", ".local", ".local/compose/stage", ".local/android/jdk/scratch"]:
            with self.assertRaisesRegex(ValueError, "separate"):
                run(FIXTURE / "App.kt", folder)

    def test_different_inputs_and_replay(self):
        actions = json.loads((FIXTURE / "actions.json").read_text())
        with TemporaryDirectory(dir=".local") as work:
            dest = Path(work)
            run(FIXTURE / "App.kt", dest, 360, 480, actions, repeat=True)

            def nodes(name, mode="merged"):
                scene = json.loads((dest / (name + ".json")).read_text())
                return scene["layers"][0][mode]

            def pixels(name, bounds=None):
                with Image.open(dest / (name + ".png")) as image:
                    return image.crop(bounds).tobytes() if bounds else image.tobytes()

            self.assertEqual(pixels("initial"), pixels("miss"))
            for name, count in zip(["initial", "touch", "field", "keyboard", "mouse"], [0, 1, 1, 2, 3]):
                button, = [n for n in nodes(name) if n.get("role") == "Button"]
                self.assertTrue(button["click"] and not button["disabled"])
                self.assertEqual(button["text"], [f"사진 {count} 장"])
                self.assertEqual(button["focus"], name not in ("field", "initial"))
                self.assertEqual(button["clickLabel"], "한 장 더")
                self.assertEqual([n["text"] for n in nodes(name, "unmerged") if "text" in n][0],
                                 button["text"])
            self.assertNotEqual(pixels("keyboard", button["bounds"]), pixels("mouse", button["bounds"]))
            for name, value in [("typed", "여름 한글"), ("erase", "여름 한"), ("edit", "겨울"),
                                ("wide", "겨울"), ("large", "겨울")]:
                field, = [n for n in nodes(name) if "editable" in n]
                self.assertEqual((field["focus"], field["editable"]), (True, value))
                self.assertEqual(field["selection"], [len(value)] * 2)

            def width(name, expected):
                indicator, = [n for n in nodes(name) if n.get("text") == [f"폭 {expected}"]]
                return indicator["layouts"][0]

            self.assertEqual(width("initial", 360)["layout"][1], width("wide", 600)["layout"][1])
            self.assertGreater(width("large", 600)["layout"][1], width("wide", 600)["layout"][1])
            self.assertNotEqual(pixels("large"), pixels("drag"))
            self.assertEqual(pixels("large"), pixels("wheel"))
            row, = [n for n in nodes("drag") if n.get("text") == ["장면 1"]]
            self.assertEqual(row["bounds"][1], row["bounds"][3])

            # Calibrate both failure modes. Labels differ, only the full one visibly changes.
            labels = []
            for name in ["initial", "mouse"]:
                long, = [n for n in nodes(name) if n.get("text", [""])[0].startswith("말줄임")]
                labels.append(long["text"])
                metric, = long["layouts"]
                self.assertTrue(metric["exceededLines"])
                self.assertLess(metric["end"], metric["length"])
                self.assertFalse(metric["reportsEllipsis"])
                short = width(name, 360)
                self.assertTrue(short["widthOverflow"])
                self.assertEqual(short["length"], short["end"])
                self.assertFalse(short["exceededLines"])
            self.assertNotEqual(*labels)
            self.assertEqual(pixels("initial", long["bounds"]), pixels("mouse", long["bounds"]))


if __name__ == "__main__":
    unittest.main()
