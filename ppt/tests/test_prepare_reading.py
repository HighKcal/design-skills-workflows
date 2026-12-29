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
