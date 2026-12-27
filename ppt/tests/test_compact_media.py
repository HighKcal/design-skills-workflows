"""Resolve images by actual parts and bytes. All fixtures stay under .work/."""
from pathlib import Path
import tempfile
from unittest import TestCase
from zipfile import ZipFile

from tools.compact_media import compact, duplicates, inventory
from tests.test_inspect_deck import archive, fixture, rels, slide


def data():
    parts = fixture()
    parts["[Content_Types].xml"] = (
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="jpeg" ContentType="image/jpeg"/>'
        '<Override PartName="/ppt/media/custom.jpeg" ContentType="image/jpeg"/></Types>')
    parts["ppt/slides/_rels/slide2.xml.rels"] = rels(
        ("a", "image", "/ppt/media/x.jpeg"), ("b", "image", "../media/y.jpeg"),
        ("c", "image", "../media/custom.jpeg"), ("d", "image", "https://example.org/sample.jpeg"))
    parts["ppt/slides/_rels/slide10.xml.rels"] = rels(
        ("a", "image", "../media/y.jpeg"), ("b", "image", "../media/different.jpeg"))
    parts["ppt/slides/slide2.xml"] = slide('<p:pic><p:nvPicPr><p:cNvPr id="3" descr="꽃"/>'
                                         '</p:nvPicPr><p:blipFill><a:blip r:embed="b"/>'
                                         '<a:srcRect l="2000"/></p:blipFill></p:pic>')
    for name in ("x", "y", "custom", "unused", "different"):
        parts[f"ppt/media/{name}.jpeg"] = b"img" if name != "different" else b"other"
    return parts


class CompactMediaTests(TestCase):
    def setUp(self):
        folder = Path(".work")
        folder.mkdir(exist_ok=True)
        tmp = tempfile.TemporaryDirectory(dir=folder)
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.src, self.dest = self.root / "src.pptx", self.root / "dst.pptx"
        self.src.write_bytes(archive(data()).getvalue())

    def test_intact_drawings_and_per_instance_relationships(self):
        self.assertEqual(compact(self.src, self.dest), 1)
        with ZipFile(self.src) as a, ZipFile(self.dest) as b:
            self.assertEqual(set(a.namelist()) - set(b.namelist()), {"ppt/media/y.jpeg"})
            self.assertEqual(inventory(a), inventory(b))
            self.assertEqual(a.read("ppt/slides/slide2.xml"), b.read("ppt/slides/slide2.xml"))
            self.assertIn(b"https://example.org/sample.jpeg", b.read("ppt/slides/_rels/slide2.xml.rels"))
            self.assertFalse(duplicates(b)[0])
        with self.assertRaises(FileExistsError):
            compact(self.src, self.dest)
        with self.assertRaisesRegex(ValueError, "No supported"):
            compact(self.dest, self.root / "third.pptx")

    def test_never_remove_a_part_also_used_by_another_kind(self):
        parts = data()
        parts["ppt/_rels/notes.xml.rels"] = rels(("a", "other", "media/y.jpeg"))
        with ZipFile(archive(parts)) as f:
            self.assertEqual(duplicates(f), ({}, {}))

    def test_no_signed_or_nonlocal_outputs(self):
        parts = data()
        parts["_xmlsignatures/sig1.xml"] = b"signature"
        with ZipFile(archive(parts)) as f, self.assertRaisesRegex(ValueError, "Signed"):
            duplicates(f)
        with self.assertRaises(ValueError):
            compact(self.src, "tracked.pptx")
        self.assertFalse(self.dest.exists())
