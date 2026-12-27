"""Optional Linux suite. First run python3 -B -m research.flutter.setup."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image, ImageChops

from research.flutter.run import passed, run
from research.flutter.scenario import plan
from research.flutter.setup import SDK, digest


FIXTURE = Path("tests/fixtures/flutter")


def load(frame):
    return json.loads(frame.with_suffix(".json").read_text())


def node(data, label):
    row, = [e for e in data["semantics"] if e["label"] == label and not e["merged"]]
    return row


class FlutterTest(unittest.TestCase):
    def test_replay(self):
        actions = json.loads((FIXTURE / "actions.json").read_text())
        with TemporaryDirectory(dir=".local") as folder:
            out = Path(folder) / "views"
            run(FIXTURE / "main.dart", out, actions=actions, dpr=1.5, repeat=True)
            initial = load(out / "start")
            button = node(initial, "표시하기")
            self.assertEqual(button["logicalRect"], [20, 150, 320, 56])
            self.assertTrue(button["button"] and button["enabled"])
            self.assertIn("tap", button["actions"])
            self.assertFalse(node(initial, "비활성")["enabled"])
            self.assertIsNone(node(initial, "표시한 곳 0")["enabled"])
            self.assertTrue(node(initial, "서쪽\n동쪽"))
            self.assertFalse(any(n["label"] == "좌표 대조" for n in initial["semantics"]))
            self.assertIn("좌표 대조", [n.get("text") for n in initial["boxes"]])
            start = digest(out / "start.png")
            for name in ("blocked", "cancelled"):
                self.assertEqual(initial["semantics"], load(out / name)["semantics"])
                self.assertEqual(start, digest(out / (name + ".png")))
            self.assertTrue(node(load(out / "added"), "표시한 곳 1"))
            with Image.open(out / "start.png") as before, Image.open(out / "press.png") as press:
                delta = ImageChops.difference(before.convert("RGB"), press.convert("RGB"))
                self.assertEqual(delta.getbbox(), (30, 225, 510, 309))
            self.assertEqual(node(initial, "항목 2")["logicalRect"], [20, 322, 320, 25])
            hidden = node(initial, "항목 3")
            self.assertTrue(hidden["hidden"])
            self.assertIsNotNone(hidden["simulatedRank"])
            self.assertIn("tap", hidden["actions"])
            self.assertTrue(node(load(out / "edge"), "선택 없음"))
            self.assertTrue(node(load(out / "partial"), "선택 2"))
            scrolled = load(out / "scrolled")
            self.assertIn(280, [n.get("scrollPosition") for n in scrolled["semantics"]])
            self.assertEqual(node(scrolled, "항목 7")["logicalRect"], [20, 292, 320, 50])
            self.assertTrue(node(load(out / "later"), "선택 7"))
            for name, text, selection, composing in [
                ("draft", "밤 공워", [4, 4], [3, 4]),
                ("reverse", "밤 공원", [4, 2], [-1, -1]),
                ("left", "밤 산책", [3, 3], [-1, -1]),
                ("right", "밤 산책", [4, 4], [-1, -1]),
            ]:
                data = load(out / name)
                editor, = data["editors"]
                self.assertTrue(editor["focused"] and data["hasClient"] and data["requestedKeyboard"])
                self.assertEqual([editor[k] for k in ("text", "selection", "composing")],
                                 [text, selection, composing])
            for name in ("saved", "wide", "large", "back"):
                data = load(out / name)
                self.assertTrue(node(data, "표시한 곳 2"))
                self.assertTrue(node(data, "선택 7"))
                self.assertTrue(node(data, "기록 밤 산책"))
            self.assertTrue(node(load(out / "large"), "밤 · 줄임"))
            self.assertEqual(digest(out / "saved.png"), digest(out / "back.png"))

    def test_toggle_mixed_and_folded_editor(self):
        source = FIXTURE / "state"
        actions = json.loads((source / "actions.json").read_text())
        with TemporaryDirectory(dir=".local") as folder:
            out = Path(folder)
            run(source / "main.dart", out, actions=actions, repeat=True)
            rows = [load(out / name) for name in ("start", "alarm", "share", "mixed")]
            self.assertEqual([node(d, "알림")["toggled"] for d in rows], [False, True, True, True])
            self.assertEqual([node(d, "공유")["checked"] for d in rows],
                             ["isFalse", "isFalse", "isTrue", "mixed"])
            self.assertEqual(len({digest(out / (n + ".png"))
                                  for n in ("start", "alarm", "share", "mixed")}), 4)
            self.assertEqual(digest(out / "folded.png"), digest(out / "changed.png"))
            for name, text, stage in (("focused", "달", True), ("folded", "달", False),
                                      ("changed", "별", False), ("open", "별", True)):
                data = load(out / name)
                field, = data["editors"]
                self.assertTrue(data["hasClient"] and field["focused"])
                self.assertEqual((field["text"], field["selection"]), (text, [1, 1]))
                self.assertEqual(field["onstage"], stage)
                self.assertEqual(field["rect"] is not None, stage)

    def test_failed_replay_keeps_old_frames(self):
        with TemporaryDirectory(dir=".local") as folder:
            out = Path(folder)
            old = out / "start.png"
            old.write_bytes(b"previous")
            with self.assertRaisesRegex(ValueError, "engine failed"):
                run(FIXTURE / "main.dart", out, actions=[
                    {"shot": "start"}, {"edit": {"text": "초점 없음"}}, {"shot": "end"},
                ])
            self.assertEqual(old.read_bytes(), b"previous")
            self.assertEqual(list(out.iterdir()), [old])

    def test_touch_and_edit_boundaries(self):
        last = {"shot": "last"}
        self.assertIn("last", plan(320, 640, 2, [
            {"edit": {"text": "가🌱나", "selection": [4, 1], "composing": [1, 3]}}, last,
        ])[1])
        for actions in [
            [{"resize": [300, 600]}, {"tap": [300, 450]}], [{"up": True}],
            [{"down": [30, 40]}], [{"down": [20, 20]}, {"tap": [40, 40]}],
            [{"drag": [5, 5, 20, -1, 900]}], [{"pump": 0}], [{"fontScale": True}],
            [{"edit": {"text": "가🌱나", "selection": [1, 2]}}],
            [{"edit": {"text": "가", "selection": [2, 2]}}],
            [{"edit": {"text": "가", "composing": [1, 0]}}],
            [{"keyboard": 400}, {"resize": [640, 400]}],
            [{"shot": "../bad"}], [{"shot": "trace"}], [last],
        ]:
            with self.subTest(actions=actions), self.assertRaises(ValueError):
                plan(320, 640, 2, actions + [last])

    def test_only_complete_runner_success(self):
        self.assertTrue(passed("00:00 +1: All tests passed!"))
        for log in ("", "Some tests failed.", "All tests passed!\nSome tests failed."):
            self.assertFalse(passed(log))

    def test_no_results_in_runtime(self):
        for dst in (SDK / "results", Path("tests")):
            with self.assertRaisesRegex(ValueError, "separate"):
                run(FIXTURE / "main.dart", dst)
