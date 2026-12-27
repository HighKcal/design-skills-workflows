"""Run the provided lifecycle against an isolated miniature experiment."""

from contextlib import ExitStack, redirect_stdout
from io import StringIO
from pathlib import Path
from shutil import rmtree
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch
import unittest

import lab
from research.history import verify_closed


class HistoryTest(unittest.TestCase):
    def setUp(self):
        scratch = lab.ROOT / ".local/tmp"
        scratch.mkdir(exist_ok=True, parents=True)
        temp = TemporaryDirectory(dir=scratch)
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        stack = ExitStack()
        self.addCleanup(stack.close)
        stack.enter_context(patch.multiple(lab, ROOT=self.root, RUNS=self.root / "runs"))
        stack.enter_context(redirect_stdout(StringIO()))
        for part in lab.PARTS:
            (self.root / part).mkdir()
            (self.root / part / "test.md").write_text(part)

    def close(self, decision):
        def execute(command):
            lab.main(SimpleNamespace(command=command, verdict=decision, reason="검산", next="다음 주제"))
        execute("begin")
        run = lab.paths()[-1]
        if decision != "invalid":
            for side in ("before", "after"):
                (run / side / "out/index.html").write_text(f"<p>{side}</p>")
            execute("pair")
            (run / "review.md").write_text("선택한 값이 상세 화면에 유지됨")
            execute("reveal")
        execute("decide")
        if decision == "adopt":
            execute("export")
        return run

    def test_publish_without_screens_and_keep_last_adoption(self):
        run = self.close("adopt")
        for local in ("pair", "before/views", "after/views"):
            rmtree(run / local)
        accepted = verify_closed(run, None)
        self.assertEqual(accepted, run / "frozen/draft")
        for decision in ("invalid", "hold", "keep"):
            (self.root / "draft/test.md").write_text(decision)
            other = self.close(decision)
            self.assertEqual(verify_closed(other, accepted), accepted)
        with self.assertRaisesRegex(ValueError, "기준 불일치"):
            verify_closed(other, other / "frozen/draft")

    def test_detect_changes_to_each_portable_artifact(self):
        run = self.close("adopt")
        for file in (run / "frozen/bench/test.md", run / "before/out/index.html",
                     run / "after/out/index.html", run / "review.md", self.root / "exports/0001/test.md"):
            original = file.read_bytes()
            file.write_bytes(b"changed")
            with self.subTest(location=file), self.assertRaises(ValueError):
                verify_closed(run, None)
            file.write_bytes(original)
        verify_closed(run, None)
