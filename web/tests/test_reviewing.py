"""Exercise interruptions using only disposable copies under web/.local/tmp."""

from base64 import b64decode
import json
from pathlib import Path
from shutil import copy2, copytree, rmtree
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

import lab
from research.history import verify_closed


PIXEL = b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwC"
                  "AAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=")


class ReviewTest(unittest.TestCase):
    def setUp(self):
        scratch = lab.ROOT / ".local/tmp"
        scratch.mkdir(exist_ok=True, parents=True)
        tmp = TemporaryDirectory(dir=scratch)
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for file in ("lab.py", "review_page.py"):
            copy2(lab.ROOT / file, self.root / file)
        for area in lab.PARTS:
            (self.root / area).mkdir()
            (self.root / area / "data").write_text(area)
        self.cli("begin")
        self.run_dir = self.root / "runs/0001"
        self.private = self.run_dir / lab.LOCAL / "assignment.json"
        self.file = self.run_dir / "state.json"
        self.original = lab.read(self.run_dir)
        for side in ("before", "after"):
            (self.run_dir / side / "out/sample").write_text(side)

    def cli(self, *args, failure=None):
        result = subprocess.run([sys.executable, "-B", self.root / "lab.py", *args],
                                capture_output=True, text=True, timeout=10)
        if failure:
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(failure, result.stderr)
            self.assertEqual(result.stdout, "")
            self.assertNotIn("Traceback", result.stderr)
        else:
            self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout

    def assert_pending(self):
        state = lab.read(self.run_dir)
        self.assertEqual(state, {**self.original, "stage": "reviewing",
                                 "receipt": state["receipt"]})
        return state["receipt"]

    def review(self):
        (self.run_dir / "review.md").write_text("Compared both displays")

    def test_pending_record_and_after_reveal(self):
        for side in ("before", "after"):
            (self.run_dir / side / "views/one.png").write_bytes(PIXEL)
        self.cli("pair")
        mark = self.assert_pending()
        data = json.loads(self.private.read_text())
        self.assertIn("preview", data)
        self.assertEqual(mark, lab.receipt(data))
        message = self.cli("status")
        self.assertIn("reviewing", message)
        self.assertNotIn("A =", message)
        self.cli("reveal", failure="review.md")
        self.assertEqual(self.assert_pending(), mark)
        self.review()
        self.assertIn("A = " + data["order"][0], self.cli("reveal"))
        public = lab.read(self.run_dir)
        self.assertEqual(public["receipt"], mark)
        self.assertEqual(lab.receipt(public), mark)
        self.assertEqual(public["stage"], "revealed")
        rmtree(self.private.parent)
        self.assertIn("A = " + data["order"][0], self.cli("status"))
        self.cli("decide", "hold", "--reason", "observed", "--next", "follow-up")
        for name in ("before/views", "after/views", "pair"):
            rmtree(self.run_dir / name)
        (self.run_dir / "compare.html").unlink()
        self.assertIsNone(verify_closed(self.run_dir, None))
        changed = lab.read(self.run_dir)
        changed["order"].reverse()
        lab.save(self.file, changed)
        with self.assertRaisesRegex(ValueError, "배정 또는 자료"):
            verify_closed(self.run_dir, None)

    def test_public_files_cannot_issue_a_second_order_even_after_restoring_inputs(self):
        self.cli("pair")
        mark = self.assert_pending()
        for name in (lab.LOCAL, "pair", "before/views", "after/views"):
            rmtree(self.run_dir / name)
        rmtree(self.root / "draft")
        self.cli("status", failure="처음 배부한 작업 트리")
        copytree(self.run_dir / "frozen/draft", self.root / "draft")
        for side in ("before", "after"):
            (self.run_dir / side / "views").mkdir()
        self.cli("status", failure="pair를 반복하지")
        self.cli("pair", failure="제작 단계")
        self.cli("begin", failure="진행 중")
        self.review()
        self.cli("reveal", failure="처음 배부한 작업 트리")
        self.assertEqual(self.assert_pending(), mark)
        self.assertFalse((self.run_dir / "pair").exists())
        self.cli("decide", "invalid", "--reason", "unavailable", "--next", "redo")
        self.assertIsNone(verify_closed(self.run_dir, None))

    def test_no_success_banner_on_missing_input(self):
        self.assertIn("making", self.cli("status"))
        rmtree(self.root / "draft")
        self.cli("status", failure="폴더 필요")
        self.cli("pair", failure="폴더 필요")

    def test_interrupted_pair_keeps_the_draw(self):
        self.cli("pair")
        original = self.private.read_bytes()
        lab.save(self.file, self.original)  # interrupted immediately before publishing the stage
        self.cli("status", failure="이전 검토 자료")
        self.cli("pair", failure="이전 검토 자료")
        rmtree(self.run_dir / "pair")
        self.cli("pair", failure="이전 검토 자료")
        self.assertEqual(self.private.read_bytes(), original)

    def test_reject_other_receipts_and_impossible_draws(self):
        for side in ("before", "after"):
            (self.run_dir / side / "out/sample").write_text("same")
        self.cli("pair")
        mark = self.assert_pending()
        data = json.loads(self.private.read_text())
        self.review()
        for key, value, message in [
            ("id", "0002", "배정 기록 확인"),
            ("order", ["before", "before"], "짝 배정"),
            ("order", data["order"][::-1], "배정 또는 자료"),
            ("draw", "another-draw", "배정 또는 자료"),
            ("outputs", {"pair": data["outputs"]["pair"]}, "짝 배정"),
            ("stage", "revealed", "배정 기록 확인"),
        ]:
            with self.subTest(key=key, value=value):
                lab.save(self.private, {**data, key: value})
                self.cli("reveal", failure=message)
                self.assertEqual(self.assert_pending(), mark)
        lab.save(self.private, data)
        self.cli("reveal")

    def test_pending_checks_originals_pair_and_preview(self):
        for side in ("before", "after"):
            (self.run_dir / side / "views/x.png").write_bytes(PIXEL)
        self.cli("pair")
        self.review()
        for relative in ("before/out/sample", "after/views/x.png", "pair/B/out/sample", "compare.html"):
            with self.subTest(relative=relative):
                path = self.run_dir / relative
                original = path.read_bytes()
                path.write_bytes(b"altered")
                self.cli("reveal", failure="화면이 달라" if relative == "compare.html" else "결과 변경")
                path.write_bytes(original)
        self.cli("reveal")

    def test_legacy_review_can_finish(self):
        self.cli("pair")
        data = json.loads(self.private.read_text())
        for field in ("draw", "id"):
            del data[field]
        lab.save(self.file, {**self.original, "stage": "reviewing", **data})
        rmtree(self.private.parent)
        self.assertIn("reviewing", self.cli("status"))
        self.review()
        self.cli("reveal")
        self.cli("decide", "keep", "--reason", "observed", "--next", "continue")
        self.assertIsNone(verify_closed(self.run_dir, None))
