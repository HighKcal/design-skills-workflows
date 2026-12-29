from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import lab
from research.checkpoint import match


class TestCheckpoint(unittest.TestCase):
    def test_current_candidate_in_handoff_and_research_record(self):
        # An old stamp in historical notes cannot substitute for the current one.
        note = lab.ROOT / "NEXT.md"
        stamp = match(lab.ROOT / "draft", [note, lab.ROOT / "research/iterations.md"])
        opening = note.read_text().partition("\n## ")[0]
        self.assertIn(f"`{stamp}`", opening)

    def test_bad_handoff_fails_even_with_a_correct_suffix(self):
        with TemporaryDirectory(dir=lab.ROOT) as work:
            here = Path(work)
            candidate = here / "draft"
            candidate.mkdir()
            (candidate / "SKILL.md").write_text("one")
            stamp = lab.signature(candidate)
            note, other = here / "next", here / "record"
            note.write_text(f"`{stamp}`")
            for error in ["0" + stamp, stamp[:-1], "f" * 64, ""]:
                other.write_text(f"`{error}`")
                with self.assertRaises(ValueError):
                    match(candidate, [note, other])
            other.write_text(f"기록 `{stamp}` 그대로")
            self.assertEqual(match(candidate, [note, other]), stamp)

    def test_does_not_need_state_or_unrelated_inputs(self):
        with TemporaryDirectory(dir=lab.ROOT) as work:
            here = Path(work)
            current, frozen = here / "draft", here / "frozen/draft"
            for path in [current, frozen]:
                path.mkdir(parents=True)
                (path / "file").write_text("two")
            note = here / "note"
            stamp = lab.signature(current)
            note.write_text(f"`{stamp}`")
            self.assertEqual(match(current, [note], frozen=frozen), stamp)
            (frozen / "extra").write_text("three")
            with self.assertRaisesRegex(ValueError, "동결본"):
                match(current, [note], frozen=frozen)
