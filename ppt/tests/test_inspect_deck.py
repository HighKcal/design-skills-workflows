"""Small in-memory OOXML parts exercise the inventory without third-party fixtures."""

import io
import unittest
from zipfile import ZipFile

from tools.inspection.inspect_deck import inspect_deck

NS = (
    'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" '
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
    'xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" '
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
)
REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"


def rels(*links):
    body = ""
    for rid, kind, target in links:
        mode = ' TargetMode="External"' if target.startswith("https:") else ""
        body += f'<Relationship Id="{rid}" Type="{REL}/{kind}" Target="{target}"{mode}/>'
    return f'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">{body}</Relationships>'


def archive(parts):
    output = io.BytesIO()
    with ZipFile(output, "w") as deck:
        for path, contents in parts.items():
            deck.writestr(path, contents)
    output.seek(0)
    return output


def slide(body="", attrs="", after=""):
    return (f'<p:sld {NS} {attrs}><p:cSld><p:spTree>{body}</p:spTree></p:cSld>'
            f'{after}</p:sld>')


def fixture():
    return {
        "_rels/.rels": rels(("doc", "officeDocument", "/ppt/presentation.xml")),
        "ppt/presentation.xml": (
            f'<p:presentation {NS}><p:sldIdLst><p:sldId id="334" r:id="b"/>'
            '<p:sldId id="302" r:id="a"/></p:sldIdLst></p:presentation>'
        ),
        "ppt/_rels/presentation.xml.rels": rels(
            ("a", "slide", "slides/slide10.xml"), ("b", "slide", "slides/slide2.xml")),
        "ppt/slides/slide10.xml": slide(),
        "ppt/slides/slide2.xml": slide(attrs='show="false"', after="<p:timing/>"),
        "ppt/slides/slide1.xml": slide(),  # Not referenced by the presentation.
    }


class InspectDeckTests(unittest.TestCase):
    def test_presentation_order_ignores_filenames_and_unlisted_parts(self):
        slides = inspect_deck(archive(fixture()))["slides"]
        self.assertEqual([(s["number"], s["part"], s["hidden"], s["timing"]) for s in slides], [
            (1, "ppt/slides/slide2.xml", True, True),
            (2, "ppt/slides/slide10.xml", False, False),
        ])

    def test_notes_only_and_picture_description_are_not_slide_text(self):
        parts = fixture()
        parts["ppt/slides/slide2.xml"] = slide(
            '<p:pic><p:nvPicPr><p:cNvPr title="이미지" descr="설명"/></p:nvPicPr>'
            '<p:blipFill><a:blip r:embed="img"/></p:blipFill></p:pic>')
        parts["ppt/slides/_rels/slide2.xml.rels"] = rels(
            ("n", "notesSlide", "../notesSlides/n.xml"), ("img", "image", "../media/pic.png"))
        parts["ppt/media/pic.png"] = b"unused"
        shapes = "".join(
            f'<p:sp><p:nvSpPr><p:nvPr><p:ph type="{kind}"/></p:nvPr></p:nvSpPr>'
            f'<p:txBody><a:p><a:r><a:t>{value}</a:t></a:r></a:p></p:txBody></p:sp>'
            for kind, value in [("body", "노트 전용"), ("sldNum", "42"), ("ftr", "바닥글")])
        parts["ppt/notesSlides/n.xml"] = (
            f'<p:notes {NS}><p:cSld><p:spTree>{shapes}</p:spTree></p:cSld></p:notes>')
        first = inspect_deck(archive(parts))["slides"][0]
        self.assertEqual(first["text"], [])
        self.assertEqual(first["pictures"], [{"title": "이미지", "descr": "설명"}])
        self.assertEqual(first["notes"], ["노트 전용"])
        del parts["ppt/media/pic.png"]
        with self.assertRaisesRegex(ValueError, "pic.png"):
            inspect_deck(archive(parts))

    def test_grouped_text_breaks_and_table_grid(self):
        parts = fixture()
        parts["ppt/slides/slide2.xml"] = slide(
            '<p:grpSp><p:sp><p:txBody><a:p><a:r><a:t>ab</a:t></a:r><a:r><a:t>cd</a:t></a:r>'
            '<a:br/><a:fld><a:t>1</a:t></a:fld></a:p><a:p><a:r><a:t>new</a:t></a:r></a:p>'
            '</p:txBody></p:sp></p:grpSp><p:graphicFrame><a:graphic><a:graphicData><a:tbl>'
            '<a:tr><a:tc><a:txBody><a:p><a:r><a:t>표</a:t></a:r></a:p></a:txBody></a:tc><a:tc/>'
            '</a:tr></a:tbl></a:graphicData></a:graphic></p:graphicFrame>')
        first = inspect_deck(archive(parts))["slides"][0]
        self.assertEqual(first["text"], ["abcd\n1\nnew"])
        self.assertEqual(first["tables"], [[["표", ""]]])

    def test_sparse_cache_embedded_external_and_unused_files(self):
        parts = fixture()
        parts["ppt/slides/slide2.xml"] = slide(
            '<p:graphicFrame><a:graphic><a:graphicData><c:chart r:id="ch"/>'
            '</a:graphicData></a:graphic></p:graphicFrame>')
        parts["ppt/slides/_rels/slide2.xml.rels"] = rels(("ch", "chart", "../charts/c.xml"))
        chart = (
            f'<c:chartSpace {NS}><c:chart><c:plotArea><c:barChart><c:ser>'
            '<c:tx><c:v>Series A</c:v></c:tx><c:cat><c:strRef/></c:cat><c:val><c:numRef>'
            '<c:numCache><c:pt idx="0"><c:v>40</c:v></c:pt><c:pt idx="2"><c:v>0</c:v></c:pt>'
            '</c:numCache></c:numRef></c:val></c:ser></c:barChart></c:plotArea></c:chart>')
        parts["ppt/charts/c.xml"] = chart + '<c:externalData r:id="book"/></c:chartSpace>'
        parts["ppt/embeddings/data.xlsx"] = b"unused"

        def read_chart():
            return inspect_deck(archive(parts))["slides"][0]["charts"][0]

        with self.assertRaisesRegex(ValueError, "book"):
            read_chart()
        parts["ppt/charts/_rels/c.xml.rels"] = rels(("book", "package", "../embeddings/data.xlsx"))
        linked = read_chart()
        self.assertEqual(linked["embedded"], "ppt/embeddings/data.xlsx")
        self.assertFalse(linked["external"])
        self.assertEqual(linked["series"], [
            {"tx": "Series A", "cat": None, "val": [["0", "40"], ["2", "0"]]}])
        parts["ppt/charts/_rels/c.xml.rels"] = rels(("book", "package", "https://example.invalid/a"))
        self.assertIsNone(read_chart()["embedded"])
        self.assertTrue(read_chart()["external"])
        parts["ppt/charts/c.xml"] = chart + '</c:chartSpace>'
        self.assertFalse(read_chart()["external"])
        self.assertIsNone(read_chart()["embedded"])

    def test_wrong_and_duplicate_relationship_types(self):
        for links in [
            rels(("b", "image", "slides/slide2.xml")),
            rels(("b", "slide", "slides/slide2.xml"), ("b", "slide", "slides/slide10.xml")),
        ]:
            with self.subTest(links=links), self.assertRaisesRegex(ValueError, "관계"):
                parts = fixture()
                parts["ppt/_rels/presentation.xml.rels"] = links
                inspect_deck(archive(parts))

    def test_broken_package_and_relationships_stop_without_guessing(self):
        with self.assertRaisesRegex(ValueError, "ZIP"):
            inspect_deck(io.BytesIO(b"not a ZIP"))
        for path, reason in [("_rels/.rels", "officeDocument"),
                             ("ppt/_rels/presentation.xml.rels", "slide.*b"),
                             ("ppt/slides/slide2.xml", "slide2.xml")]:
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, reason):
                parts = fixture()
                del parts[path]
                inspect_deck(archive(parts))
        parts = fixture()
        parts["ppt/slides/slide2.xml"] = "<oops>"
        with self.assertRaisesRegex(ValueError, "slide2.xml.*XML"):
            inspect_deck(archive(parts))


if __name__ == "__main__":
    unittest.main()
