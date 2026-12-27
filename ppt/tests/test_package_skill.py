"""Rebuild the portable release using only closed lab records from a disposable tree."""
import argparse
from contextlib import redirect_stdout
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from zipfile import ZipFile

import lab
from tools.package_skill import package


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        workspace = lab.ROOT / ".work" / "release-tests"
        workspace.mkdir(parents=True, exist_ok=True)
        area = tempfile.TemporaryDirectory(dir=workspace)
        self.addCleanup(area.cleanup)
        self.root = Path(area.name)
        project = patch.multiple(lab, ROOT=self.root, RUNS=self.root / "runs")
        project.start()
        self.addCleanup(project.stop)
        for name in lab.PARTS:
            directory = self.root / name
            directory.mkdir()
            if name == "draft":
                (directory / "scripts").mkdir()
                (directory / "scripts/review.py").write_text("print('가')\n")
                self.instructions = directory / "SKILL.md"
                self.instructions.write_text("---\nname: audience-pptx\ndescription: 제작\n---\n제작")
            else:
                (directory / "file").write_text(name)

    def close(self, decision="adopt"):
        with redirect_stdout(io.StringIO()):
            lab.begin(lab.paths())
            run = lab.paths()[-1]
            for side in ("before", "after"):
                (run / side / "out/presentation").write_text(side)
            lab.pair(run, lab.read(run))
            (run / "review.md").write_text("evidence")
            lab.main(argparse.Namespace(command="reveal"))
            lab.main(argparse.Namespace(command="decide", verdict=decision, reason="r", next="n"))
            if decision == "adopt":
                lab.main(argparse.Namespace(command="export"))

    def test_no_release_from_hold(self):
        self.close("hold")
        with self.assertRaisesRegex(ValueError, "채택"):
            package(self.root)
        with self.assertRaisesRegex(ValueError, "채택"):
            package(self.root, "0001")
        self.assertFalse((self.root / "releases").exists())

    def test_export_selected_across_later_experiments(self):
        self.close()
        kept = self.instructions.read_bytes()
        self.instructions.write_text("NOT FOR RELEASE")
        self.close("hold")
        with redirect_stdout(io.StringIO()):
            lab.begin(lab.paths())
        path, digest, _ = package(self.root)
        self.assertEqual(path.name, "audience-pptx-0001.zip")
        with ZipFile(path) as archive:
            self.assertEqual(archive.namelist(), ["audience-pptx/SKILL.md", "audience-pptx/scripts/review.py"])
            self.assertEqual(archive.read("audience-pptx/SKILL.md"), kept)
        stamp = path.stat().st_mtime_ns
        self.assertEqual(package(self.root, check=True)[1], digest)
        self.assertEqual(package(self.root, "0001")[1], digest)
        self.assertEqual(path.stat().st_mtime_ns, stamp)

    def test_selected_release_reproduces_with_different_mtime(self):
        self.close()
        first, digest, _ = package(self.root)
        (self.root / "exports/0001/SKILL.md").touch()
        first.unlink()
        self.assertEqual(package(self.root, "0001")[1], digest)

    def test_modified_archive_or_export_never_overwritten(self):
        self.close()
        with self.assertRaisesRegex(ValueError, "누락"):
            package(self.root, check=True)
        path, _, _ = package(self.root)
        path.write_bytes(b"different")
        with self.assertRaisesRegex(ValueError, "불일치"):
            package(self.root)
        self.assertEqual(path.read_bytes(), b"different")
        (self.root / "exports/0001/SKILL.md").write_text("altered")
        with self.assertRaisesRegex(ValueError, "해시"):
            package(self.root)

    def test_corrupt_frozen_source_and_invalid_path_rejected(self):
        self.close()
        (self.root / "runs/0001/frozen/draft/SKILL.md").write_text("changed")
        with self.assertRaisesRegex(ValueError, "해시"):
            package(self.root)
        for name in ("00001", "../0001", "0000"):
            with self.assertRaises(ValueError):
                package(self.root, name)
