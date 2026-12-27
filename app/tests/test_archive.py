"""Exercise the supplied lab tool in a disposable app-local directory."""
import base64
import io
import shutil
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import lab
from research.archive import verify


class ArchiveTests(unittest.TestCase):
    def setUp(self):
        local = lab.ROOT / ".local"
        local.mkdir(exist_ok=True)
        tmp = tempfile.TemporaryDirectory(dir=local)
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        root = patch.multiple(lab, ROOT=self.home, RUNS=self.home / "runs")
        root.start()
        self.addCleanup(root.stop)
        for name in lab.PARTS:
            folder = lab.ROOT / name
            folder.mkdir()
            (folder / "text").write_text(name)

    def step(self, command, **kwargs):
        with redirect_stdout(io.StringIO()):
            lab.main(SimpleNamespace(command=command, **kwargs))

    def make(self, with_views=True, verdict="hold"):
        self.step("begin")
        run = lab.paths()[-1]
        for side in ("before", "after"):
            (run / side / "out/app").write_text(side)
            if with_views:
                (run / side / "views/01.png").write_bytes(base64.b64decode(
                    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk"
                    "+A8AAQUBAScY42YAAAAASUVORK5CYII="))
        self.step("pair")
        (run / "review.md").write_text("확인 내용")
        self.step("reveal")
        self.step("decide", verdict=verdict, reason="기록", next="다음")
        return run

    def test_reconstructs_exact_pair_and_preview_without_private_plan(self):
        run = self.make()
        preview = (run / "compare.html").read_bytes()
        pair = lab.signature(run / "pair")
        shutil.rmtree(run / "pair")
        (run / "compare.html").unlink()
        shutil.rmtree(run / "frozen/bench")
        (lab.ROOT / "brief/text").write_text("다음 과제")
        self.assertIn("미검증", verify(run))
        self.assertFalse((run / "pair").exists())
        verify(run, True)
        self.assertEqual(lab.signature(run / "pair"), pair)
        self.assertEqual((run / "compare.html").read_bytes(), preview)
        verify(run, True)

    def test_no_views_and_adopted_baseline(self):
        first = self.make(False, "adopt")
        self.step("export")
        self.assertEqual(lab.signature(lab.ROOT / "exports/0001"), lab.signature(first / "frozen/draft"))
        second = self.make(False)
        self.assertEqual(lab.read(second)["baseline"], "runs/0001/frozen/draft")
        for side in ("before", "after"):
            (second / side / "views").rmdir()
        shutil.rmtree(second / "pair")
        self.assertEqual(verify(second, True), "확인")
        self.assertTrue((second / "pair/A/views").is_dir())
        self.assertFalse((second / "compare.html").exists())

    def test_refuses_drift_and_does_not_overwrite(self):
        run = self.make()
        for name in ["frozen/draft/text", "frozen/bench/text", "before/out/app", "review.md",
                     "pair/A/out/app", "compare.html"]:
            path = run / name
            original = path.read_bytes()
            path.write_bytes(b"changed")
            with self.subTest(name=name), self.assertRaises(ValueError):
                verify(run, True)
            self.assertEqual(path.read_bytes(), b"changed")
            path.write_bytes(original)
        shutil.rmtree(run / "after/views")
        with self.assertRaises(ValueError):
            verify(run)

    def test_rejects_open_invalid_and_ambiguous_order(self):
        run = self.make()
        state = lab.read(run)
        for change in [dict(stage="reviewing"), dict(decision="invalid"), dict(order=["after"] * 2)]:
            lab.save(run / "state.json", state | change)
            with self.assertRaises(ValueError):
                verify(run, True)
