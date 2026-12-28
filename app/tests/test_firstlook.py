from itertools import product
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image, PngImagePlugin

from research import firstlook as look, positions


class FirstLookTests(unittest.TestCase):
    def setUp(self):
        look.LOCAL.mkdir(exist_ok=True)
        temp = tempfile.TemporaryDirectory(dir=look.LOCAL)
        self.addCleanup(temp.cleanup)
        self.work = Path(temp.name)
        self.round = 0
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

    def test_read_again_after_both_notes(self):
        with patch.object(look.secrets, "choice", return_value="AB"):
            look.prepare(self.pair, *self.readers, self.views[:1], revisit="reverse")
        for n, folder in enumerate(self.readers):
            self.assertEqual(look.note(folder, 1, "첫 판단"), "02.png")
            self.assertFalse((folder/"03.png").exists())
            self.assertIn("03.png", look.note(folder, 2, "두 번째 판단"))
            self.assertEqual((folder/"01.png").read_bytes(), (folder/"04.png").read_bytes())
            self.assertEqual((folder/"02.png").read_bytes(), (folder/"03.png").read_bytes())
            with self.assertRaises(ValueError):
                look.prefer(folder, "first", "처음 본 쪽")
            with self.assertRaises(ValueError):
                look.prefer(folder, "second", "두 번째", first_again="01")
            look.prefer(folder, ("first", "second")[n], "근거", first_again="04")
        self.assertIn("A 선호 일치", look.compare(*self.readers))

    def test_unmatched_choice_retained_but_not_counted(self):
        look.prepare(self.pair, *self.readers, self.views[:1], revisit="same")
        for n, folder in enumerate(self.readers):
            look.note(folder, 1, "하나")
            look.note(folder, 2, "둘")
            self.assertEqual((folder/"01.png").read_bytes(), (folder/"03.png").read_bytes())
            tag = ("first", "second")[n]
            look.prefer(folder, tag, "근거", first_again=("03", "04")[n])
            info, _, saved = look.progress(folder)
            self.assertEqual(tag, saved)
            self.assertEqual(info["matched"], n == 0)
        self.assertIn("우세 미확인", look.compare(*self.readers))

    def test_repeated_frames_checked_at_comparison(self):
        look.prepare(self.pair, *self.readers, self.views[:1], revisit="same")
        for folder in self.readers:
            look.note(folder, 1, "하나")
            look.note(folder, 2, "둘")
            look.prefer(folder, "tie", "둘의 다른 장점", first_again="unknown")
        self.assertIn("우세 미확인", look.compare(*self.readers))
        frame = self.readers[0]/"04.png"
        frame.unlink()
        frame.write_bytes((frame.parent/"03.png").read_bytes())
        with self.assertRaises(ValueError):
            look.compare(*self.readers)

    def test_revisit_cannot_expose_tasks_or_add_unassigned_observations(self):
        for views, mode, goal in ((self.views, "same", None), (self.views[:1], "both", None),
                                 (self.views[:1], "reverse", "목표")):
            with self.assertRaises(ValueError):
                look.prepare(self.pair, *self.readers, views, revisit=mode, goal=goal)
        self.deal(self.views[:1])
        first = self.readers[0]
        look.note(first, 1, "하나")
        look.note(first, 2, "둘")
        with self.assertRaises(ValueError):
            look.prefer(first, "tie", "근거", first_again="03")
        self.assertFalse((first/"03.png").exists())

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

    def trial(self, order, tags, replay=None, mistake=False):
        names = []
        self.round += 1
        for suffix in ("i", "j"):
            folder = look.LOCAL / (self.work.name + str(self.round) + suffix)
            names.append(folder)
            self.addCleanup(self.discard, folder)
        with patch.object(look.secrets, "choice", return_value=order):
            look.prepare(self.pair, *names, self.views[:1], revisit=replay)
        for i, (folder, tag) in enumerate(zip(names, tags)):
            look.note(folder, 1, "첫 관찰")
            look.note(folder, 2, "다음 관찰")
            match = {None: None, "same": "03", "reverse": "04"}[replay]
            look.prefer(folder, tag, "근거", first_again="unknown" if mistake and not i else match)
        return names

    def test_fixed_repetitions_require_independent_groups_and_same_material(self):
        one = self.trial("BA", ("second", "first"))
        with self.assertRaises(ValueError):
            positions.inspect(*one, *one)
        two = self.trial("AB", ("first", "second"))
        self.assertEqual(positions.inspect(*one, *two), ("AAAA", "제품 A와 일치"))
        Image.new("RGB", (3, 4), "magenta").save(self.pair / "B" / self.views[0])
        other = self.trial("AB", ("first", "second"))
        with self.assertRaises(ValueError):
            positions.inspect(*one, *other)

    def test_same_then_reverse_replay_with_uncertain_attribution(self):
        one = self.trial("BA", ("second", "second"), "same")
        two = self.trial("AB", ("first", "first"), "reverse")
        self.assertEqual(positions.inspect(*one, *two), ("BABA", "재제시 뒤 위치와 일치"))
        with self.assertRaises(ValueError):
            positions.inspect(*two, *one)
        wrong = self.trial("AB", ("first", "tie"), "reverse", mistake=True)
        self.assertEqual(positions.inspect(*one, *wrong)[0], "B?=A")

    def test_identical_material_cannot_give_a_position_result(self):
        with Image.open(self.pair / "A" / self.views[0]) as image:
            image.save(self.pair / "B" / self.views[0], dpi=(144, 144))
        trials = [self.trial(order, ("second", "second")) for order in ("AB", "BA")]
        with self.assertRaises(ValueError):
            positions.inspect(*trials[0], *trials[1])

    def test_all_position_patterns(self):
        orders = list(product(("AB", "BA"), repeat=2))
        for replay in (False, True):
            matches = {"AAAA", "BBBB"}
            for i in range(1 + int(replay)):
                for j in range(2):
                    matches.add("".join(case[i][j] for case in orders))
            found = set()
            for cell in product("AB=?", repeat=4):
                code = "".join(cell)
                label = positions.pattern(code, replay=replay)
                if label.endswith("와 일치"):
                    found.add(code)
                if "?" in code or "=" in code:
                    self.assertIn("미확인", label)
                elif not replay and code not in matches:
                    self.assertTrue(code[0] != code[1] or code[2] != code[3])
            self.assertEqual(found, matches)
