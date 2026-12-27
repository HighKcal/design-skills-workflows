import hashlib
import tempfile
import unittest
from pathlib import Path

from research.submit import ROOT, submit


class SubmissionTests(unittest.TestCase):
    def setUp(self):
        private = ROOT / ".local"
        private.mkdir(exist_ok=True)
        work = tempfile.TemporaryDirectory(dir=private)
        self.addCleanup(work.cleanup)
        self.file = Path(work.name) / "main.py"
        self.file.write_bytes(b"# first")

    def test_submissions_remain_unchanged_after_later_edits(self):
        self.assertEqual(submit(self.file, "first"), hashlib.sha256(b"# first").hexdigest())
        self.file.write_bytes(b"# corrected")
        submit(self.file, "delivery")
        self.file.write_bytes(b"# further edits")
        for stage, expected in [("first", b"# first"), ("delivery", b"# corrected")]:
            with self.assertRaises(FileExistsError):
                submit(self.file, stage)
            path = self.file.parent / "submissions" / stage / self.file.name
            self.assertEqual(path.read_bytes(), expected)

    def test_rejects_mismatched_or_missing_first(self):
        with self.assertRaises(ValueError):
            submit(self.file, "delivery")
        submit(self.file, "first")
        other = self.file.with_name("other.py")
        other.write_bytes(b"# different")
        with self.assertRaises(ValueError):
            submit(other, "delivery")

    def test_rejects_out_of_scope_or_empty(self):
        with self.assertRaises(ValueError):
            submit(ROOT / "lab.py", "first")
        self.file.write_bytes(b"")
        with self.assertRaises(ValueError):
            submit(self.file, "first")
