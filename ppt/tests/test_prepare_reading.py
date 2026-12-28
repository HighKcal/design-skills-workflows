from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from tools.prepare_reading import RECALL, RECOMMEND, ROLES, steps, view_range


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
            self.assertIn(f"View {last}", pair[3])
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
