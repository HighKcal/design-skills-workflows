from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from tools.prepare_reading import DELIVERY, RECALL, RECOMMEND, ROLES, steps, view_range


class ReadingTests(TestCase):
    def script(self, sides, talk=True):
        return steps(Path("runs/0001"), "Situation", "Transfer question",
                     dict(A="View A", B="View B"), sides,
                     dict(A="Voice A", B="Voice B") if talk else None)

    def test_shared_first_impression_precedes_recommendation_and_recall(self):
        self.assertEqual(set(ROLES.values()), {"A", "B", "AB", "BA"})
        for first, last in ("AB", "BA"):
            solo = self.script(first)
            pair = self.script(first + last)
            self.assertEqual(solo[:3], pair[:3])
            self.assertIn(f"View {first}", solo[0])
            self.assertNotIn(RECOMMEND, solo[0])
            self.assertIn(RECOMMEND, solo[1])
            self.assertNotIn(RECALL, solo[1])
            self.assertIn(RECALL, solo[2])
            self.assertNotIn(f"View {last}", "".join(pair[:3]))
            self.assertEqual(DELIVERY, solo[3])
            self.assertEqual(DELIVERY, pair[3])
            self.assertEqual(1, pair.count(DELIVERY))
            self.assertIn(f"View {last}", pair[4])
            self.assertNotIn(f"Voice {last}", "".join(solo))
            self.assertNotIn("request.md", "".join(solo))
            self.assertNotIn("Transfer question", "".join(pair))
            self.assertNotIn("Transfer question", "".join(solo[:-1]))
            self.assertIn("Transfer question", solo[-1])

    def test_no_voice_before_all_silent_choices_or_in_an_unattended_deck(self):
        for sides in ROLES.values():
            live = self.script(sides)
            silent = self.script(sides, talk=False)
            self.assertNotIn("Voice", "".join(live[:-2] + silent))
            shared = [p.replace("실제 상영할", "실제 전달할") for p in live[:-2] + live[-1:]]
            self.assertEqual(silent, shared)
            for side in sides:
                self.assertIn(f"Voice {side}", live[-2])
            if len(sides) == 2:
                self.assertIn("실제 상영할", live[-3])
                self.assertNotIn("request.md", "".join(live[:-1]))
                self.assertIn("request.md", live[-1])

    def test_solo_pause_before_answer_and_pair_focus_after_free_choice(self):
        def script(sides):
            return steps(Path("runs/0001"), "Opening", "Question one", dict(A="AllA", B="AllB"),
                         sides, dict(A="Speech A", B="Speech B"), turn=3,
                         parts=dict(A=("StartA", "EndA"), B=("StartB", "EndB")), later="New fact")
        for one, two in ("AB", "BA"):
            solo = script(one)
            self.assertIn("Start" + one, solo[0])
            self.assertNotIn("End", solo[0])
            self.assertNotIn("All", solo[0])
            self.assertIn("End" + one, solo[1])
            self.assertIn(RECOMMEND, solo[2])
            self.assertEqual(DELIVERY, solo[4])
            self.assertIn("2장에서 3장", solo[5])
            self.assertNotIn("Speech", "".join(solo[:6]))
            self.assertIn("Question one", solo[-2])
            self.assertNotIn("New fact", "".join(solo[:-1]))
            self.assertIn("New fact", solo[-1])
            pair = script(one + two)
            self.assertIn("All" + one, pair[0])
            self.assertIn("All" + two, pair[4])
            self.assertNotIn("2장에서 3장", "".join(pair[:-3]))
            self.assertIn("가장 독창적인", pair[-4])
            self.assertIn("2장에서 3장", pair[-3])
            self.assertIn("Speech", pair[-2])
            self.assertNotIn("New fact", "".join(pair))

    def test_original_appears_only_after_pair_choices_and_before_request(self):
        from tools.prepare_reading import EARLY

        for talk in (False, True):
            voices = dict(A="Speak A", B="Speak B") if talk else None
            for sides in ROLES.values():
                with self.subTest(talk=talk, sides=sides):
                    route = steps(Path("runs/0001"), "Introduction", "Real task",
                                  dict(A="Show A", B="Show B"), sides, voices, later="Correction",
                                  original=("Show original", "Speak original" if talk else None))
                    self.assertIn(EARLY, route[0])
                    self.assertIn(RECOMMEND, route[1])
                    self.assertNotIn(DELIVERY, route)
                    if len(sides) == 1:
                        self.assertNotIn("original", "".join(route))
                        self.assertIn("Real task", route[-2])
                        self.assertIn("Correction", route[-1])
                        self.assertNotIn("request.md", "".join(route))
                        continue
                    self.assertIn("Show " + sides[1], route[3])
                    self.assertNotIn("original", "".join(route[:-4]))
                    self.assertIn("가장 독창적인", route[-6 if talk else -5])
                    self.assertIn("Show original", route[-4])
                    self.assertNotIn("Speak original", route[-4])
                    if talk:
                        self.assertIn("Speak " + sides[0], route[-5])
                        self.assertIn("Speak original", route[-3])
                    self.assertIn("원본, A, B", route[-3])
                    self.assertIn("원래도 있던", route[-2])
                    self.assertIn("request.md", route[-1])
                    self.assertNotIn("Real task", "".join(route))

    def test_no_midpoint_probe_in_edit_comparison(self):
        with self.assertRaisesRegex(ValueError, "중단"):
            steps(Path("runs/0001"), "Intro", "Ask", dict(A="All A"), "A",
                  original=("Show old", None), turn=2)

    def test_edit_rejects_wrong_original_and_missing_original_voice(self):
        from tools.prepare_reading import prepare
        import os

        with TemporaryDirectory(dir=Path.cwd()) as folder:
            os.chdir(folder)
            try:
                Path("PPT_Design_Workflow.txt").touch()
                base = Path(".work/test")
                d = base / "source/out"
                d.mkdir(parents=True)
                old = Path("runs/0001/frozen/brief")
                old.mkdir(parents=True)
                (old / "base.pptx").write_bytes(b"expected")
                (d / "deck.pptx").write_bytes(b"different")
                for name in ("context", "ask", "A", "B"):
                    (base / f"{name}.txt").write_text(name)
                with patch("tools.prepare_reading.view_range", return_value="one slide"):
                    with self.assertRaisesRegex(ValueError, "동결"):
                        prepare("0001", base, talk=True, edit=True)
                    (d / "deck.pptx").write_bytes(b"expected")
                    with self.assertRaises(FileNotFoundError):
                        prepare("0001", base, talk=True, edit=True)
                    self.assertFalse((base / "steps").exists())
            finally:
                os.chdir(Path(folder).parent)

    def test_split_requires_both_adjacent_slides(self):
        with TemporaryDirectory(dir=Path.cwd()) as folder, patch("tools.prepare_reading.order") as seq:
            root = Path(folder)
            (root / "views").mkdir()
            seq.return_value = [dict(slide=i, hidden=False) for i in range(1, 5)]
            for i in range(1, 5):
                (root / f"views/{i:04d}.png").write_bytes(b"fixture")
            start, end = view_range(root, turn=3)
            self.assertTrue(start.endswith("0001.png~0003.png"))
            self.assertEqual(end, str(root / "views/0004.png"))
            for bad in (0, 1, 4, 5):
                with self.assertRaisesRegex(ValueError, "앞뒤"):
                    view_range(root, turn=bad)

    def test_missing_frame_or_hidden_slide_needs_attention(self):
        with TemporaryDirectory(dir=Path.cwd()) as folder, patch("tools.prepare_reading.order") as seq:
            root = Path(folder)
            (root / "views").mkdir()
            (root / "views/0001.png").write_bytes(b"fixture")
            seq.return_value = [dict(slide=1, hidden=False), dict(slide=2, hidden=False)]
            with self.assertRaisesRegex(ValueError, "누락"):
                view_range(root)
            (root / "views/0002.png").write_bytes(b"fixture")
            self.assertTrue(view_range(root).endswith("0001.png~0002.png"))
            seq.return_value[0]["hidden"] = True
            with self.assertRaisesRegex(ValueError, "숨김"):
                view_range(root)

    def test_action_stops_before_guess_and_observation_only_for_solo(self):
        from tools.prepare_reading import EARLY, OBSERVE, PREDICT

        def run(sides, **extra):
            return steps(Path("runs/0001"), "Visit", "Job", dict(A="All-A", B="All-B"), sides,
                         later="Then", action=(2, 4),
                         parts={k: [k + t for t in ("a", "b", "c")] for k in "AB"}, **extra)

        for side, other in ("AB", "BA"):
            for lines in (None, {"A": "Voice A", "B": "Voice B"}):
                solo = run(side, lines=lines)
                for i, marker in enumerate((PREDICT, OBSERVE, EARLY)):
                    self.assertIn(marker, solo[i])
                    self.assertNotIn(marker, "".join(solo[:i]))
                    self.assertIn(side + "abc"[i], solo[i])
                    self.assertNotIn(side + "abc"[i], "".join(solo[:i]))
                self.assertNotIn("All-", "".join(solo))
                self.assertNotIn("Voice", "".join(solo[:-3]))
                self.assertIn("Job", solo[-2])
                self.assertIn("Then", solo[-1])
                self.assertNotIn("Then", "".join(solo[:-1]))
                self.assertNotIn("Voice " + other, "".join(solo))
                pair = run(side + other, lines=lines)
                self.assertIn("All-" + side, pair[0])
                self.assertIn("All-" + other, pair[3])
                self.assertIn("가장 독창적인", pair[6])
                self.assertIn("직접 확인", pair[7])
                self.assertNotIn("Voice", "".join(pair[:8]))
                self.assertNotIn(PREDICT, "".join(pair))
                self.assertNotIn(OBSERVE, "".join(pair))
                self.assertIn("request.md", pair[-1])
                if lines:
                    self.assertIn("Voice " + side, solo[-3])
                    self.assertIn("Voice " + other, pair[-2])
        for conflict in ({"turn": 3}, {"original": ("Old", None)}):
            with self.assertRaisesRegex(ValueError, "함께"):
                run("A", **conflict)

    def test_action_regions_are_contiguous_and_nonempty(self):
        with TemporaryDirectory(dir=Path.cwd()) as folder, patch("tools.prepare_reading.order") as seq:
            root = Path(folder)
            (root / "views").mkdir()
            seq.return_value = [dict(slide=i, hidden=False) for i in range(1, 7)]
            for i in range(1, 7):
                (root / f"views/{i:04d}.png").write_bytes(b"fixture")
            for cuts in ((0, 4), (2, 2), (3, 2), (3, 6), (1,)):
                with self.assertRaisesRegex(ValueError, "세 구간"):
                    view_range(root, action=cuts)
            parts = view_range(root, action=(2, 4))
            self.assertEqual([Path(p).name for p in parts],
                             ["0001.png~0002.png", "0003.png~0004.png", "0005.png~0006.png"])
            self.assertTrue(view_range(root, action=(1, 2))[1].endswith("/0002.png"))

    def test_action_prepares_two_solo_readers_per_side_without_revealing_answers(self):
        from tools.prepare_reading import PREDICT, prepare

        from contextlib import chdir

        with TemporaryDirectory(dir=Path.cwd()) as folder, chdir(folder), \
                patch("tools.prepare_reading.view_range") as show:
            Path("PPT_Design_Workflow.txt").touch()
            root = Path(".work/record")
            root.mkdir(parents=True)
            for name in ("context", "ask", "later", "A", "B"):
                (root / f"{name}.txt").write_text(name + " kept apart")
            show.side_effect = lambda path, **kw: ("first", "second", "last") if kw else "all"
            with patch("builtins.print"):
                prepare("0001", root, talk=True, action=(2, 4))
            first = {p.stem: p.read_text() for p in (root / "steps").glob("*.1")}
            self.assertEqual({k for k, v in first.items() if PREDICT in v}, {"elm", "ash", "yew", "fir"})
            self.assertEqual({k for k, v in first.items() if "all만" in v}, {"oak", "lime"})
            for role, prompt in first.items():
                self.assertIn("context kept apart", prompt)
                for skip in ("ask", "later", "A", "B"):
                    self.assertNotIn(skip + " kept apart", prompt)
                for marker in ("second만", "last만", "request.md"):
                    self.assertNotIn(marker, prompt)
            with self.assertRaisesRegex(ValueError, "함께"):
                prepare("0001", root, edit=True, action=(2, 4))

    def test_no_midway_answer_on_either_full_viewing_or_edit_original(self):
        from tools.prepare_reading import CONTINUOUS, EARLY

        for uses in ({}, {"turn": 3}, {"original": ("Source", "")},
                     {"action": (2, 4)}, {"action": (2, 4), "point": "Revisit"}):
            for sides in ("AB", "BA"):
                with self.subTest(sides=sides, uses=uses):
                    route = steps(Path("runs/0001"), "Intro", "Task", dict(A="FilmA", B="FilmB"),
                                  sides, parts={s: ["first", "second", "third", "fourth"]
                                                for s in "AB"}, **uses)
                    watched = [q for q in route if CONTINUOUS in q]
                    self.assertEqual(len(watched), 3 if "original" in uses else 2)
                    for question, side in zip(watched, sides):
                        self.assertIn("Film" + side, question)
                        self.assertNotIn("여기에서 멈춥니다", question)
                    if "original" in uses:
                        self.assertIn("Source", watched[2])
                        self.assertIn(EARLY, watched[2])

    def test_point_visits_single_screens_then_revisits_after_commitment(self):
        from tools.prepare_reading import CONTINUOUS, EARLY, PREDICT

        def script(sides, voice):
            return steps(Path("runs/0039"), "Intro", "task!", dict(A="FilmA", B="FilmB"), sides,
                         lines={"A": "voiceA", "B": "voiceB"} if voice else None,
                         later="new task!", action=(2, 4), point="point!",
                         parts={s: [s + str(n) for n in (12, 34, 5, 6)] for s in "AB"})

        for first, second in ("AB", "BA"):
            for voice in (False, True):
                solo = script(first, voice)
                self.assertIn(PREDICT, solo[0])
                self.assertNotIn(CONTINUOUS, "".join(solo))
                self.assertIn(first + "5", solo[2])
                self.assertNotIn(first + "6", "".join(solo[:3]))
                self.assertIn(EARLY, solo[3])
                self.assertIn(first + "6", solo[3])
                self.assertIn("new task!", solo[-2])
                self.assertNotIn("point!", "".join(solo[:-1]))
                self.assertIn("point!", solo[-1])
                self.assertNotIn(second + "6", "".join(solo))
                pair = script(first + second, voice)
                self.assertIn("Film" + first, pair[0])
                self.assertIn("Film" + second, pair[3])
                self.assertIn("가장 독창적인", pair[6])
                self.assertNotIn("point!", "".join(pair[:-3]))
                self.assertIn("request.md", pair[-1])
                if voice:
                    self.assertIn("voice" + first, pair[-4])
                    self.assertIn("voice" + second, pair[-4])
                for phase, side in zip(pair[-3:-1], (first, second)):
                    for part in ("point!", side + "5", side + "6"):
                        self.assertIn(part, phase)

    def test_point_needs_two_final_pages_and_an_action(self):
        from tools.prepare_reading import prepare

        with self.assertRaisesRegex(ValueError, "동작"):
            prepare("0010", None, point=True)
        with TemporaryDirectory(dir=Path.cwd()) as directory, patch("tools.prepare_reading.order") as seq:
            root = Path(directory)
            (root / "views").mkdir()
            seq.return_value = [dict(slide=i, hidden=False) for i in range(1, 7)]
            for i in range(1, 7):
                (root / f"views/{i:04d}.png").write_bytes(b"fixture")
            for cuts in ((2, 3), (2, 5)):
                with self.assertRaisesRegex(ValueError, "두 장"):
                    view_range(root, action=cuts, point=True)
            pages = view_range(root, action=(2, 4), point=True)
            self.assertEqual([Path(x).name for x in pages],
                             ["0001.png~0002.png", "0003.png~0004.png", "0005.png", "0006.png"])
