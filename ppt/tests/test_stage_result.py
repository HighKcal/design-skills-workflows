"""Producer-to-blind-pair handoff tests, without touching an active run."""
import json
from pathlib import Path
import tempfile
from unittest import TestCase
from unittest.mock import patch
from zipfile import ZipFile

from tools import stage_result as staging


class StageTests(TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(dir=Path.cwd())
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for path in ("actual/views", "private", "out", "preview"):
            (self.root / path).mkdir(parents=True)
        self.src = self.root / "build.mjs"
        self.src.write_text("const copy = '솔숲책방';")
        self.deck = self.root / "out/deck.pptx"
        with ZipFile(self.deck, "w") as z:
            z.writestr("docProps/core.xml", "<author>anonymous</author>")
        self.img = self.root / "actual/views/0001.png"
        self.img.write_bytes(b"\x89PNG\r\n\x1a\nfixture")
        (self.root / "preview/0001.png").write_bytes(self.img.read_bytes())
        self.receipt = self.root / "private/checks.json"
        self.receipt.write_text(json.dumps({
            "finalSha256": staging.digest(self.deck),
            "firstPartyImport": {"slideCount": 1, "passed": True},
            "packageIntegrity": {"status": "pass"},
        }))
        slide = {"slide": 1, "part": "ppt/slides/slide1.xml", "hidden": False, "timing": False}
        report = {"sha256": staging.digest(self.deck),
                  "slides": [{**slide, "image": self.img.name, "sha256": staging.digest(self.img)}]}
        (self.root / "actual/render.json").write_text(json.dumps(report))
        mock = patch.object(staging, "order", return_value=[slide])
        mock.start()
        self.addCleanup(mock.stop)

    def test_intact(self):
        self.assertEqual(staging.validate(self.root, self.src), (self.deck, self.src, [self.img]))

    def test_nonblind_delivery_has_same_receipt_requirements(self):
        self.assertEqual(staging.validate_delivery(self.root), (self.deck, [self.img]))
        self.receipt.write_text(self.receipt.read_text().replace('"pass"', '"fail"'))
        with self.assertRaisesRegex(ValueError, "파일 검사"):
            staging.validate_delivery(self.root)

    def test_detects_stale_or_missing_files(self):
        for file in (self.img, self.deck, self.root / "preview/0001.png"):
            with self.subTest(file=file):
                original = file.read_bytes()
                if file.parent.name == "preview":
                    file.unlink()
                else:
                    file.write_bytes(original + b"stale")
                with self.assertRaises(ValueError):
                    staging.validate(self.root, self.src)
                file.write_bytes(original)

    def test_clues_in_source(self):
        for clue in ("SKILL.md", "frozen/draft", "maker-alias"):
            with self.subTest(clue=clue), self.assertRaisesRegex(ValueError, "식별 단서"):
                self.src.write_text(clue)
                staging.validate(self.root, self.src, ["maker-alias"])
