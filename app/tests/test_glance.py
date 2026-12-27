import tempfile
import unittest
from pathlib import Path

from research.glance import ROOT, compare, record, records


class GlanceTests(unittest.TestCase):
    def setUp(self):
        private = ROOT / ".local"
        private.mkdir(exist_ok=True)
        self.folders = []
        for _ in range(3):
            folder = tempfile.TemporaryDirectory(dir=private)
            self.addCleanup(folder.cleanup)
            self.folders.append(Path(folder.name))

    @staticmethod
    def complete(folder, order, preferred):
        for label in order:
            record(folder, label, "처음 읽힌 것 " + label)
        record(folder, preferred, "차이와 대가", verdict=True)

    def test_duplicate_observation_partial_review_or_replacement_is_rejected(self):
        first, second, _ = self.folders
        with self.assertRaises(ValueError):
            record(first, "A", "먼저 선택", verdict=True)
        record(first, "A", "제일 먼저 읽은 값")
        with self.assertRaises(ValueError):
            record(first, "A", "생각이 바뀜")
        with self.assertRaises(ValueError):
            compare(first, second)
        record(first, "B", "설명")
        record(first, "tie", "근거", verdict=True)
        with self.assertRaises(ValueError):
            record(first, "B", "다시 선택", verdict=True)
        self.assertEqual(records(first)[0], ("A", "제일 먼저 읽은 값"))

    def test_preference_for_last_is_not_consistent_across_orders(self):
        first, second, third = self.folders
        self.complete(first, "AB", "B")
        self.complete(second, "BA", "A")
        self.complete(third, "AB", "A")
        self.assertIn("미확인", compare(first, second))
        self.assertIn("A 선호 일치", compare(second, third))
        with self.assertRaises(ValueError):
            compare(first, third)

    def test_no_winner_from_missing_judgment_or_equal_results(self):
        first, second, third = self.folders
        self.complete(first, "AB", "unknown")
        self.complete(second, "BA", "tie")
        self.complete(third, "AB", "tie")
        self.assertIn("미확인", compare(first, second))
        self.assertIn("동률", compare(second, third))

    def test_rejects_other_files_empty_notes_and_unsafe_paths(self):
        first, second, _ = self.folders
        with self.assertRaises(ValueError):
            record(ROOT / "draft", "A", "메모")
        with self.assertRaises(ValueError):
            record(first, "A", " ")
        (first / "00-other.md").write_text("기존 파일")
        with self.assertRaises(ValueError):
            record(first, "A", "메모")
        (second / "01-A.md").symlink_to(first / "00-other.md")
        with self.assertRaises(ValueError):
            records(second)
