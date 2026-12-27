import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image, PngImagePlugin

from research import firstlook as look


class FirstLookTests(unittest.TestCase):
    def setUp(self):
        look.LOCAL.mkdir(exist_ok=True)
        temp = tempfile.TemporaryDirectory(dir=look.LOCAL)
        self.addCleanup(temp.cleanup)
        self.work = Path(temp.name)
        self.pair = self.work / "pair"
        (self.pair / "A").mkdir(parents=True)
        (self.pair / "B").mkdir()
        self.views = ["first.png", "middle.png"]
        for i, color in enumerate(("orange", "cyan", "green", "purple")):
            Image.new("RGB", (3, 4), color).save(self.pair / "AABB"[i] / self.views[i % 2])
        self.readers = [look.LOCAL / (self.work.name + suffix) for suffix in ("x", "y")]
        for reader in self.readers:
            self.addCleanup(self.discard, reader)
        held = patch.object(look, "QUEUE", self.work / "queue")
        held.start()
        self.addCleanup(held.stop)

    @staticmethod
    def discard(folder):
        if folder.is_dir():
            for path in folder.iterdir():
                path.unlink()
            folder.rmdir()

    def deal(self, views=None):
        with patch.object(look.secrets, "choice", return_value="BA"):
            look.prepare(self.pair, *self.readers, self.views if views is None else views)

    def complete(self, a, b):
        for folder, choice in zip(self.readers, (a, b)):
            for i in range(1, 5):
                look.note(folder, i, "보이는 단서와 예상")
            look.prefer(folder, choice, "설계별 차이와 대가")
        return look.compare(*self.readers)

    def test_one_number_at_a_time_and_no_names(self):
        self.deal()
        for folder, sides in zip(self.readers, ("BBAA", "AABB")):
            for i, side in enumerate(sides, 1):
                expected = {f"{j:02}.md" for j in range(1, i)}
                expected.update(f"{j:02}.png" for j in range(1, i + 1))
                self.assertEqual({p.name for p in folder.iterdir()}, expected)
                source = self.pair / side / self.views[(i-1) % 2]
                self.assertEqual((folder / f"{i:02}.png").read_bytes(), source.read_bytes())
                look.note(folder, i, "직접 읽은 부분과 추정")
        with self.assertRaises(ValueError):
            look.compare(*self.readers)
        look.prefer(self.readers[0], "first", "이유")
        with self.assertRaises(ValueError):
            look.prefer(self.readers[0], "tie", "수정")
        look.prefer(self.readers[1], "second", "이유")
        self.assertIn("B 선호 일치", look.compare(*self.readers))
        with self.assertRaises(ValueError):
            look.compare(self.readers[0], self.readers[0])

    def test_goal_is_released_after_unprompted_view_and_repeated_for_other_order(self):
        goal = "나중에 어디서 다시 찾을 수 있을까?"
        with self.assertRaises(ValueError):
            look.prepare(self.pair, *self.readers, self.views[:1], goal=goal)
        look.prepare(self.pair, *self.readers, self.views, goal=goal)
        for folder in self.readers:
            self.assertEqual([p.name for p in folder.iterdir()], ["01.png"])
            self.assertEqual(look.note(folder, 1, "근거"), "02.png\n" + goal)
            self.assertEqual(look.note(folder, 2, "근거"), "03.png")
            self.assertEqual(look.note(folder, 3, "근거"), "04.png\n" + goal)
            self.assertNotIn(goal, look.note(folder, 4, "근거"))

    def test_position_only_is_not_agreement(self):
        self.deal()
        self.assertIn("우세 미확인", self.complete("first", "first"))

    def test_identical_images_cannot_win_by_label_or_metadata(self):
        for name in self.views:
            with Image.open(self.pair / "A" / name) as image:
                image.save(self.pair / "B" / name, dpi=(300, 300))
        self.deal()
        self.assertIn("동일 • 우세 미확인", self.complete("first", "second"))

    def test_unknown_does_not_break_ties(self):
        self.deal()
        self.assertIn("우세 미확인", self.complete("tie", "unknown"))

    def test_no_skipping_or_overwriting(self):
        self.deal()
        folder = self.readers[0]
        with self.assertRaises(ValueError):
            look.prefer(folder, "first", "성급한 결론")
        for n, message in [(2, "두 번째"), (0, "첫 번째"), (1, " ")]:
            with self.assertRaises(ValueError):
                look.note(folder, n, message)
        self.assertEqual(look.note(folder, 1, "첫 번째"), "02.png")
        with self.assertRaises(ValueError):
            look.note(folder, 1, "덮어쓰기")
        self.assertEqual((folder / "01.md").read_text(), "첫 번째\n")
        (folder / "02.png").unlink()
        (folder / "02.png").write_bytes(b"changed")
        with self.assertRaises(ValueError):
            look.note(folder, 2, "두 번째")
        self.assertFalse((folder / "03.png").exists())

    def test_no_unrelated_or_linked_files(self):
        self.deal()
        a, b = self.readers
        (a / "other").touch()
        (b / "01.md").symlink_to(self.pair / "A" / "first.png")
        for folder in (a, b):
            with self.assertRaises(ValueError):
                look.note(folder, 1, "예상")

    def test_bad_correspondence_never_releases_first(self):
        for names in ([], ["first.png"] * 2, ["../A/first.png"], ["missing.png"]):
            with self.assertRaises(ValueError):
                self.deal(names)
        with self.assertRaises(ValueError):
            look.prepare(self.pair, self.readers[0], self.readers[0], self.views)
        with self.assertRaises(ValueError):
            look.prepare(self.pair, self.readers[0], self.work, self.views)
        last = self.pair / "B" / self.views[1]
        info = PngImagePlugin.PngInfo()
        info.add_text("Comment", "revealed")
        Image.new("RGB", (3, 4)).save(last, pnginfo=info)
        with self.assertRaises(ValueError):
            self.deal()
        Image.new("RGB", (4, 3)).save(last)
        with self.assertRaises(ValueError):
            self.deal()
        last.unlink()
        last.symlink_to(self.pair / "A" / self.views[1])
        with self.assertRaises(ValueError):
            self.deal()
        self.assertFalse(any(p.exists() for p in self.readers))
