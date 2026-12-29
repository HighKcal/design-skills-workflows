"""Read names and descriptions separately. Never infer a description from a name."""
from copy import deepcopy
import io
import json
from pathlib import Path
import sys
import tempfile
from unittest import TestCase
from unittest.mock import patch
from zipfile import ZipFile

from tools.inspection.inspect_deck import inspect_deck
from tools.inspection.picture_text import descriptions, inventory, main
from tests.test_inspect_deck import archive, fixture as base_fixture, slide


def fixture():
    parts = base_fixture()
    parts["[Content_Types].xml"] = (
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Override PartName="/ppt/presentation.xml" ContentType="application/'
        'vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/></Types>')
    return parts


def pic(ident, flags="", desc=""):
    return (f'<p:pic><p:nvPicPr><p:cNvPr id="{ident}" name="원본 이름" descr="{desc}">'
            f'{flags}</p:cNvPr></p:nvPicPr></p:pic>')


def specimen():
    parts = fixture()
    decoration = '<a:extLst><a:ext><d:decorative xmlns:d="urn:test" val="1"/></a:ext></a:extLst>'
    parts["ppt/slides/slide2.xml"] = slide(pic(2) + pic(3, decoration))
    parts["ppt/slides/slide10.xml"] = slide(pic(2, desc="구름과 산"))
    parts["ppt/embeddings/source.xlsx"] = b"untouched-data"
    return archive(parts).getvalue()


class PictureTextTests(TestCase):
    def setUp(self):
        self.data = specimen()
        self.edits = inventory(self.data)
        self.wording = '왼쪽 <물결> & 오른쪽 "봉우리".'
        self.edits["pictures"][0]["description"] = self.wording

    def test_match_source_and_preserve_all_other_parts(self):
        slides = inspect_deck(io.BytesIO(self.data))["slides"]
        self.assertIn("descr", " ".join(slides[0]["warnings"]))
        self.assertEqual(slides[0]["objects"][0]["name"], "원본 이름")
        self.assertTrue(slides[0]["objects"][1]["decorative"])
        new = descriptions(self.data, self.edits)
        self.assertEqual(inventory(new)["pictures"], self.edits["pictures"])
        self.assertEqual(inspect_deck(io.BytesIO(new))["slides"][0]["warnings"], [])
        with ZipFile(io.BytesIO(self.data)) as a, ZipFile(io.BytesIO(new)) as b:
            self.assertEqual(a.namelist(), b.namelist())
            self.assertEqual([f for f in a.namelist() if a.read(f) != b.read(f)],
                             ["ppt/slides/slide2.xml"])

    def test_stale_or_incomplete_changes(self):
        for op in [lambda d: d.update(sha256="other"),
                   lambda d: d["pictures"].reverse(),
                   lambda d: d["pictures"].pop(),
                   lambda d: d["pictures"][0].update(name="another"),
                   lambda d: d["pictures"][0].update(description=" "),
                   lambda d: d["pictures"][1].update(description="decorative"),
                   lambda d: d["pictures"][2].update(description="")]:
            change = deepcopy(self.edits)
            op(change)
            with self.assertRaises(ValueError):
                descriptions(self.data, change)
        with self.assertRaisesRegex(ValueError, "No changed"):
            descriptions(self.data, inventory(self.data))

    def test_rejects_ambiguous_or_signed(self):
        parts = fixture()
        parts["ppt/slides/slide2.xml"] = slide(pic(2) * 2)
        with self.assertRaisesRegex(ValueError, "duplicate"):
            inventory(archive(parts).getvalue())
        parts["ppt/slides/slide2.xml"] = slide(pic(2))
        parts["_xmlsignatures/sig1.xml"] = "signature"
        original = archive(parts).getvalue()
        edit = inventory(original)
        edit["pictures"][0]["description"] = self.wording
        with self.assertRaisesRegex(ValueError, "서명"):
            descriptions(original, edit)

    def test_refuse_a_macro_enabled_package(self):
        parts = fixture()
        parts["ppt/slides/slide2.xml"] = slide(pic(2))
        parts["[Content_Types].xml"] = parts["[Content_Types].xml"].replace(
            "openxmlformats-officedocument.presentationml.presentation", "ms-powerpoint.presentation.macroEnabled")
        data = archive(parts).getvalue()
        edit = inventory(data)
        edit["pictures"][0]["description"] = self.wording
        with self.assertRaisesRegex(ValueError, "일반 PPTX"):
            descriptions(data, edit)

    def test_no_clobber(self):
        base = Path(".work")
        base.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=base) as tmp:
            src, form = Path(tmp) / "original.pptx", Path(tmp) / "words.json"
            src.write_bytes(self.data)
            form.write_text(json.dumps(self.edits))
            with patch.object(sys, "argv", ["picture_text", str(src), "--descriptions",
                                            str(form), "--save-as", str(src)]):
                with self.assertRaises(FileExistsError):
                    main()
            self.assertEqual(src.read_bytes(), self.data)
