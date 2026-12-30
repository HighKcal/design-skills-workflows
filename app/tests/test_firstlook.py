from itertools import product
import json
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

    def test_first_answer_cannot_change_after_the_second_screen_opens(self):
        self.deal(self.views[:1])
        folder, other = self.readers
        look.note(folder, 1, "처음에는 모르겠다")
        first = folder / "01.md"
        first.unlink()
        first.write_text("이제는 첫 답을 안다")
        with self.assertRaises(ValueError):
            look.note(folder, 2, "나중 장면")
        self.assertFalse((folder / "02.md").exists())
        look.note(other, 1, "첫 판단")
        (other / "01.md").unlink()
        with self.assertRaises(ValueError):
            look.progress(other)

    def test_normal_notes_and_choice_are_checked_even_after_completion(self):
        self.deal()
        self.complete("first", "second")
        a, b = self.readers
        for p in (a / "01.md", b / "04.md", a / "preference.md"):
            with self.subTest(name=p.name):
                data = p.read_bytes()
                p.unlink()
                p.write_bytes(data + b"changed")
                with self.assertRaises(ValueError):
                    look.compare(a, b)
                p.unlink()
                p.write_bytes(data)
        self.assertIn("B 선호 일치", look.compare(a, b))

    def test_cannot_inject_an_answer_or_remove_its_record(self):
        self.deal()
        a, b = self.readers
        (a / "01.md").write_text("도구를 거치지 않은 대답")
        (a / "02.png").write_bytes((look.private(a) / "02.png").read_bytes())
        with self.assertRaises(ValueError):
            look.progress(a)
        look.note(b, 1, "관찰")
        (look.private(b) / "records/01.md").unlink()
        with self.assertRaises(ValueError):
            look.progress(b)

    def test_earlier_folders_are_readable_but_not_retroactively_verified(self):
        self.deal()
        for folder in self.readers:
            key = look.private(folder) / "key.json"
            data = json.loads(key.read_bytes())
            data.pop("records")
            key.unlink()
            key.write_text(json.dumps(data))
            (look.private(folder) / "records").rmdir()
        self.assertIn("제출 시점 미검증", self.complete("first", "second"))

    def test_delayed_third_answer_is_checked_before_accepting_the_fourth(self):
        self.prepare_early()
        a, _ = self.readers
        look.note(a, 1, "처음")
        look.note(a, 2, "다음")
        look.prefer(a, "first", "근거")
        look.note(a, 3, "처음 짚을 곳")
        (a / "03.md").unlink()
        (a / "03.md").write_text("다음 그림을 본 뒤 수정")
        with self.assertRaises(ValueError):
            look.note(a, 4, "이후 관찰")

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

    def prepare_early(self, readers=None):
        with patch.object(look.secrets, "choice", return_value="BA"):
            look.prepare(self.pair, *(readers or self.readers), self.views,
                         goal="어디를 누를까?", choose_before_goal=True)

    def finish_early(self, readers=None):
        for folder, choice in zip(readers or self.readers, ("second", "first")):
            look.note(folder, 1, "하나")
            look.note(folder, 2, "둘")
            look.prefer(folder, choice, "첫인상")
            look.note(folder, 3, "단서")
            look.note(folder, 4, "예측")

    def test_task_after_preference_releases_two_openings_before_any_question(self):
        self.prepare_early()
        for folder, order in zip(self.readers, ("BA", "AB")):
            answers = ["02.png", "두 첫 화면을 비교해 선택하고 근거를 기록하세요.",
                       "04.png\n어디를 누를까?", "후속 관찰이 끝났습니다."]
            for i, side in enumerate(order * 2, 1):
                source = self.pair / side / self.views[(i-1) // 2]
                self.assertEqual((folder / f"{i:02}.png").read_bytes(), source.read_bytes())
                self.assertEqual(look.note(folder, i, "단서"), answers[i - 1])
                if i == 2:
                    self.assertFalse((folder / "03.png").exists())
                    with self.assertRaises(ValueError):
                        look.note(folder, 3, "선택 전에 과제 수행")
                    self.assertEqual(look.prefer(folder, "second", "관찰"), "03.png\n어디를 누를까?")
                    self.assertFalse((folder / "04.png").exists())
                    with self.assertRaises(ValueError):
                        look.prefer(folder, "first", "새 질문 뒤 변경")
                if i == 3:
                    with self.assertRaises(ValueError):
                        look.compare(*self.readers)
        self.assertIn("우세 미확인", look.compare(*self.readers))

    def test_preference_requires_assigned_goal_and_no_revisit(self):
        for opts in ({}, {"goal": ""}, {"goal": "과제", "revisit": "reverse"}):
            with self.assertRaises(ValueError):
                look.prepare(self.pair, *self.readers, self.views, choose_before_goal=True, **opts)
        self.prepare_early()
        a, b = self.readers
        for folder in self.readers:
            look.note(folder, 1, "하나")
            with self.assertRaises(ValueError):
                look.prefer(folder, "first", "시기상조")
            look.note(folder, 2, "둘")
        (a / "03.png").write_bytes((look.private(a) / "03.png").read_bytes())
        (b / "03.md").write_text("먼저 기록")
        for folder in self.readers:
            with self.assertRaises(ValueError):
                look.prefer(folder, "first", "미리 본 경우")

    def test_interrupted_release_preserves_choice_and_recovers_only_the_unanswered_task(self):
        self.prepare_early()
        for folder, gap in zip(self.readers, (3, 4)):
            look.note(folder, 1, "앞")
            look.note(folder, 2, "뒤")
            with self.assertRaises(ValueError):
                look.resume(folder)
            if gap == 4:
                look.prefer(folder, "tie", "두 인상")
            with patch.object(look, "expose", side_effect=OSError("interrupted")):
                with self.assertRaises(OSError):
                    if gap == 3:
                        look.prefer(folder, "tie", "두 인상")
                    else:
                        look.note(folder, 3, "한 번 누르면")
            with self.assertRaises(ValueError):
                look.note(folder, gap, "아직 열리지 않음")
            with self.assertRaises(ValueError):
                look.compare(*self.readers)
            with self.assertRaises(ValueError):
                look.prefer(folder, "second", "다시 선택")
            expected = f"{gap:02}.png\n어디를 누를까?"
            self.assertEqual(look.resume(folder), expected)
            with patch.object(look, "keep", side_effect=AssertionError("would overwrite")):
                self.assertEqual(look.resume(folder), expected)
            self.assertEqual((folder / "preference.md").read_text(), "tie\n두 인상\n")
            for n in range(gap, 5):
                look.note(folder, n, "예측")
            with self.assertRaises(ValueError):
                look.resume(folder)
        self.assertIn("동률", look.compare(*self.readers))

    def test_resume_does_not_rebuild_changed_or_answered_material(self):
        self.prepare_early()
        a, b = self.readers
        for folder in self.readers:
            look.note(folder, 1, "하나")
            look.note(folder, 2, "둘")
            look.prefer(folder, "first", "선택")
        (a / "03.png").unlink()
        (a / "03.png").write_bytes(b"wrong")
        look.note(b, 3, "답함")
        (b / "03.png").unlink()
        for folder in self.readers:
            with self.assertRaises(ValueError):
                look.resume(folder)
        self.assertFalse((b / "03.png").exists())

    def test_only_preference_material_can_break_pixel_equality(self):
        with Image.open(self.pair / "A" / self.views[0]) as image:
            image.save(self.pair / "B" / self.views[0], dpi=(240, 240))
        later = self.fresh_readers()
        self.prepare_early(later)
        self.finish_early(later)
        self.assertIn("두 자료 동일 • 우세 미확인", look.compare(*later))
        with patch.object(look.secrets, "choice", return_value="BA"):
            look.prepare(self.pair, *self.readers, self.views, goal="어디를 누를까?")
        self.assertIn("A 선호 일치", self.complete("second", "first"))

    def test_opening_notes_preference_and_task_must_still_match(self):
        self.prepare_early()
        self.finish_early()
        self.assertIn("A 선호 일치", look.compare(*self.readers))
        a, b = self.readers
        for path in [a / "01.md", a / "02.md", b / "preference.md", b / "04.png",
                     look.private(a) / "key.json"]:
            original = path.read_bytes()
            path.unlink()
            path.write_bytes(original + b" ")
            with self.assertRaises(ValueError):
                look.compare(*self.readers)
            path.unlink()
            path.write_bytes(original)

    def test_different_followups_cannot_be_used_in_one_pair_or_two_repeats(self):
        self.prepare_early()
        one, two = self.fresh_readers(), self.fresh_readers()
        self.prepare_early(one)
        Image.new("RGB", (3, 4), "red").save(self.pair / "A" / self.views[1])
        self.prepare_early(two)
        for readers in (self.readers, one, two):
            self.finish_early(readers)
        self.assertEqual(positions.inspect(*self.readers, *one)[0], "AAAA")
        with self.assertRaises(ValueError):
            positions.inspect(*self.readers, *two)
        a, b = self.readers
        # Keep the same group and valid submissions, but misassign the last two views.
        key = look.private(b) / "key.json"
        info, _, _ = look.progress(b)
        info["later"].reverse()
        key.unlink()
        key.write_text(json.dumps(info))
        for i in (3, 4):
            path = b / f"{i:02}.png"
            path.unlink()
            path.write_bytes((a / path.name).read_bytes())
        saved = look.private(b) / "decision.json"
        saved.unlink()
        saved.write_bytes(look.decision(b))
        self.assertEqual(look.progress(b)[1], 4)
        with self.assertRaises(ValueError):
            look.compare(a, b)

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

    def fresh_readers(self):
        names = []
        self.round += 1
        for suffix in ("i", "j"):
            folder = look.LOCAL / (self.work.name + str(self.round) + suffix)
            names.append(folder)
            self.addCleanup(self.discard, folder)
        return names

    def trial(self, order, tags, replay=None, mistake=False):
        names = self.fresh_readers()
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
