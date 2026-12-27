"""Compact OOXML counterexamples. These are parser fixtures, not deliverable decks."""
import io
import os
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile
from unittest.mock import patch

from tools.render import local, order, render

P = "http://schemas.openxmlformats.org/presentationml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG = "http://schemas.openxmlformats.org/package/2006/relationships"


def fixture(ids=("second", "first")):
    stream = io.BytesIO()
    with ZipFile(stream, "w") as out:
        out.writestr("ppt/presentation.xml", f'<p:presentation xmlns:p="{P}" xmlns:r="{R}">'
                     + '<p:sldIdLst>' + ''.join(f'<p:sldId r:id="{rid}"/>' for rid in ids)
                     + '</p:sldIdLst></p:presentation>')
        out.writestr("ppt/_rels/presentation.xml.rels", f'<Relationships xmlns="{PKG}">'
                     f'<Relationship Id="first" Target="slides/slide1.xml" Type="{R}/slide"/>'
                     f'<Relationship Id="second" Target="/ppt/slides/slide100.xml" Type="{R}/slide"/>'
                     f'<Relationship Id="img" Target="media/photo.png" Type="{R}/image"/>'
                     '</Relationships>')
        out.writestr("ppt/slides/slide1.xml", f'<p:sld xmlns:p="{P}" show="false"/>')
        out.writestr("ppt/slides/slide2.xml", f'<p:sld xmlns:p="{P}"/>')
        out.writestr("ppt/slides/slide100.xml", f'<p:sld xmlns:p="{P}"><p:timing/></p:sld>')
    stream.seek(0)
    return stream


class OrderTests(unittest.TestCase):
    def test_reordered_hidden_and_unreferenced_slides(self):
        self.assertEqual(order(fixture()), [
            dict(slide=1, part="ppt/slides/slide100.xml", hidden=False, timing=True),
            dict(slide=2, part="ppt/slides/slide1.xml", hidden=True, timing=False),
        ])

    def test_missing_relationship_is_not_a_success(self):
        for rid in ("missing", "img"):
            with self.subTest(rid=rid), self.assertRaises(KeyError):
                order(fixture((rid,)))

    def test_duplicate_or_empty_list(self):
        for ids in (("first", "first"), ()):
            with self.subTest(ids=ids), self.assertRaises(ValueError):
                order(fixture(ids))

    def test_refuse_traversal_or_outside_workspace(self):
        for path in ("../outside", "/tmp/slide", "."):
            with self.subTest(path=path), self.assertRaises(ValueError):
                local(path)

    def test_preserve_existing_outputs(self):
        with self.assertRaises(FileExistsError):
            render("absent.pptx", "tests")

    @patch("tools.render.shutil.which", return_value="soffice")
    @patch("tools.render.execute")
    def test_incomplete_export_does_not_look_finished(self, execute, _which):
        def bad_pdf(*args, **kw):
            if args[0] == "soffice":
                (args[args.index("--outdir") + 1] / "test.pdf").touch()
                return "pretend the conversion worked"
            return "Pages: 2"
        execute.side_effect = bad_pdf
        with tempfile.TemporaryDirectory(dir=os.getcwd()) as name:
            folder = Path(name)
            (folder / "test.pptx").write_bytes(fixture().getvalue())
            with self.assertRaisesRegex(ValueError, "page count"):
                render(folder / "test.pptx", folder / "result")
            self.assertFalse((folder / "result").exists())


if __name__ == "__main__":
    unittest.main()
