"""Exercise the real lab lifecycle entirely inside disposable local projects."""
import argparse
from contextlib import redirect_stdout
import io
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch

import lab
from tools import audit_run


class AuditTests(unittest.TestCase):
    def setUp(self):
        base = audit_run.local(lab.ROOT, ".work/run-audit")
        base.mkdir(parents=True, exist_ok=True)
        tmp = tempfile.TemporaryDirectory(dir=base)
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.run = self.root / "runs/0001"
        project = patch.multiple(lab, ROOT=self.root, RUNS=self.run.parent)
        project.start()
        self.addCleanup(project.stop)

    def close(self, decision="adopt", stage="revealed", seed=True, views=True):
        root, run = self.root, self.run
        with redirect_stdout(io.StringIO()):
            for part in (*lab.PARTS, "seed") if seed else lab.PARTS:
                (root / part).mkdir()
                (root / part / "text").write_text(part, encoding="utf-8")
            lab.begin([])
            if stage != "making":
                for side in ("before", "after"):
                    (run / side / "out/deck").write_bytes(side.encode())
                    if views:
                        (run / side / "views/1.png").write_bytes(b"\x89PNG\r\n\x1a\n" + side.encode())
                lab.pair(run, lab.read(run))
            if stage == "revealed":
                (run / "review.md").write_text("review", encoding="utf-8")
                lab.main(argparse.Namespace(command="reveal"))
            lab.main(argparse.Namespace(command="decide", verdict=decision, reason="r", next="n"))
            if decision == "adopt":
                lab.main(argparse.Namespace(command="export"))

    def audit(self):
        return audit_run.audit("0001", self.root)

    def test_only_public_files_and_no_live_inputs(self):
        self.close()
        for name in ("before/views", "after/views", "pair"):
            shutil.rmtree(self.run / name)
        (self.run / "compare.html").unlink()
        for part in (*lab.PARTS, "seed"):
            shutil.rmtree(self.root / part)
        checked, skipped = self.audit()
        self.assertEqual(len(checked), 8)
        self.assertEqual({gap.split()[0] for gap in skipped},
                         {"before/views", "after/views", "pair", "compare.html"})

    def test_full_record_read_only_and_damage_detected(self):
        self.close()

        def snapshot():
            return {p: (p.stat().st_mtime_ns, p.read_bytes() if p.is_file() else None)
                    for p in self.root.rglob("*")}

        before = snapshot()
        checked, skipped = self.audit()
        self.assertEqual(len(checked), 12)
        self.assertEqual(skipped, [])
        self.assertEqual(snapshot(), before)
        for item in ("frozen/brief/text", "frozen/draft/text", "frozen/baseline/text",
                     "before/out/deck", "after/out/deck", "review.md", "before/views/1.png",
                     "pair/B/out/deck", "compare.html", self.root / "exports/0001/text"):
            with self.subTest(item=item):
                path = self.run / item
                original = path.read_bytes()
                path.write_bytes(original + b"!")
                with self.assertRaises(ValueError):
                    self.audit()
                path.write_bytes(original)

    def test_missing_required_evidence(self):
        self.close()
        for path in (self.run / "review.md", self.run / "after/out/deck",
                     self.run / "frozen/bench/text", self.root / "exports/0001/text"):
            with self.subTest(item=path):
                original = path.read_bytes()
                path.unlink()
                with self.assertRaises(ValueError):
                    self.audit()
                path.write_bytes(original)

    def test_absent_views_still_require_valid_recorded_digests(self):
        self.close("keep")
        shutil.rmtree(self.run / "before/views")
        state = lab.read(self.run)
        state["outputs"]["before/views"] = "missing"
        lab.save(self.run / "state.json", state)
        with self.assertRaises(ValueError):
            self.audit()

    def test_invalid_before_pair(self):
        self.close("invalid", "making", seed=False)
        checked, skipped = self.audit()
        self.assertEqual(len(checked), 3)
        self.assertEqual(len(skipped), 7)
        (self.run / "frozen/draft/text").write_bytes(b"damage")
        with self.assertRaises(ValueError):
            self.audit()

    def test_invalid_before_reveal(self):
        self.close("invalid", "reviewing", views=False)
        checked, skipped = self.audit()
        self.assertIn("pair", checked)
        self.assertEqual({gap.split()[0] for gap in skipped}, {"review.md", "compare.html"})
        (self.run / "before/out/deck").unlink()
        with self.assertRaises(ValueError):
            self.audit()

    def test_bad_state_or_number(self):
        self.close("hold", seed=False)
        self.audit()
        for ident in ("../0001", "/0001", "1", "00001", "0000", "０００１"):
            with self.subTest(ident=ident), self.assertRaises(ValueError):
                audit_run.audit(ident, self.root)
        state = lab.read(self.run)
        for change in (dict(id="0002"), dict(stage="reviewing"), dict(decision="unknown"),
                       dict(order=state["order"][::-1]), dict(inputs={}), dict(outputs={}),
                       dict(review=None), dict(preview="bad"), dict(baseline="../other")):
            lab.save(self.run / "state.json", {**state, **change})
            with self.subTest(change=change), self.assertRaises(ValueError):
                self.audit()
