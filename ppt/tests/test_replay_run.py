"""Check reconstruction from a checkout without the disposable pair and PNGs."""
from contextlib import redirect_stdout
import argparse
import io
from pathlib import Path
import shutil
import tempfile
from unittest import TestCase
from unittest.mock import patch

import lab
from tools import replay_run


class ReplayTests(TestCase):
    def setUp(self):
        base = Path.cwd() / ".work"
        base.mkdir(exist_ok=True)
        tmp = tempfile.TemporaryDirectory(dir=base)
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        project = patch.multiple(lab, ROOT=self.root, RUNS=self.root / "runs")
        project.start()
        self.addCleanup(project.stop)
        self.run = lab.RUNS / "0001"
        self.out = self.root / "repro"
        with redirect_stdout(io.StringIO()), patch.object(lab.secrets, "randbelow", return_value=1):
            for name in lab.PARTS:
                (self.root / name).mkdir()
                (self.root / name / "data").write_text(name)
            lab.begin([])
            for side in ("before", "after"):
                src = self.run / side / "out/deck.pptx"
                src.write_bytes(side.encode())
                self.frame(src, src.parents[1])
            lab.pair(self.run, lab.read(self.run))
            (self.run / "review.md").write_text("Independent review")
            lab.main(argparse.Namespace(command="reveal"))
            lab.main(argparse.Namespace(command="decide", verdict="hold", reason="r", next="n"))
        for part in ("before/views", "after/views", "pair"):
            shutil.rmtree(self.run / part)
        (self.run / "compare.html").unlink()

    def frame(self, src, folder, *, include_hidden=True):
        self.assertTrue(include_hidden)
        (folder / "views").mkdir(exist_ok=True, parents=True)
        (folder / "views/0001.png").write_bytes(b"\x89PNG\r\n\x1a\n" + src.read_bytes())
        return dict(width=1280, sha256="mock", renderer="mock", rasterizer="mock", fonts=[])

    def test_original_order_and_no_archive_writes(self):
        old = {f: f.read_bytes() for f in self.run.rglob("*") if f.is_file()}
        with patch.object(replay_run, "render", self.frame):
            result = replay_run.replay("0001", self.out)
            self.assertEqual(result, {"before/views": True, "after/views": True, "compare.html": True})
            self.assertTrue((self.out / "0001/compare.html").is_file())
            self.assertEqual(old, {f: f.read_bytes() for f in self.run.rglob("*") if f.is_file()})
            with self.assertRaises(FileExistsError):
                replay_run.replay("0001", self.out)

    def test_mismatch_does_not_pass(self):
        def different(src, folder, **kw):
            result = self.frame(src, folder, **kw)
            if folder.name == "after":
                (folder / "views/0001.png").write_bytes(b"\x89PNG\r\n\x1a\ndifferent")
            return result
        with patch.object(replay_run, "render", different):
            result = replay_run.replay("0001", self.out)
        self.assertEqual(result, {"before/views": True, "after/views": False, "compare.html": False})
        self.assertTrue((self.out / "replay.json").is_file())

    def test_denies_an_output_in_the_tracked_tree(self):
        with self.assertRaisesRegex(ValueError, ".work"):
            replay_run.replay("0001", Path("runs/0001"))

    def test_builder_render_stays_separate_from_independent_render(self):
        def builder(args, **kwargs):
            _, _, build, *_ = args
            deck = build / "out/deck.pptx"
            deck.parent.mkdir(parents=True)
            side = build.name.split("-")[0]
            deck.write_bytes(side.encode())
            if side == "before":
                self.frame(deck, build / "actual")
                (build / "actual/views/0001.png").write_bytes(b"producer-only difference")

        with patch.dict(replay_run.os.environ, RUNTIME_NODE="node"), \
                patch.object(replay_run.subprocess, "run", builder), \
                patch.object(replay_run, "render", self.frame), \
                patch.object(replay_run, "validate") as validate:
            result = replay_run.replay("0001", self.out, rebuild=True)
        self.assertEqual(validate.call_count, 2)
        self.assertFalse(result["before/producer-views"])
        self.assertTrue(result["before/rebuilt-views"])
        self.assertTrue(result["after/rebuilt-views"])
        self.assertNotIn("after/producer-views", result)

    def test_producer_gets_only_its_own_skill(self):
        with patch.dict(replay_run.os.environ, RUNTIME_NODE="node"):
            def invocation(side):
                args = replay_run.build_argv(self.run, side, self.out)
                self.assertEqual(args[:4], ["node", self.run / side / "out/build.mjs",
                                             self.out, self.run / "frozen/brief"])
                return args[4:]
            self.assertEqual(invocation("before"), [])
            self.assertEqual(invocation("after"), [self.run / "frozen/draft"])
            baseline = self.run / "frozen/baseline"
            baseline.mkdir()
            self.assertEqual(invocation("before"), [baseline])
            with self.assertRaises(ValueError):
                replay_run.build_argv(self.run, "unknown", self.out)
