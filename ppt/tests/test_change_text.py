"""Offline, generated examples for the narrow PPTX copy editor."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

from tools.inspection.change_text import change_text
from tools.inspection.inspect_deck import NS, inspect_deck


XMLNS = " ".join(f'xmlns:{k}="{v}"' for k, v in NS.items())
RUN = "<a:r><a:t>상반기</a:t></a:r>"
PART = "ppt/slides/slide8.xml"
SHAPE = "<p:sp><p:txBody><a:p>{}</a:p></p:txBody></p:sp>"
CELL = ("<p:graphicFrame><a:graphic><a:graphicData><a:tbl><a:tr><a:tc>"
        "<a:txBody><a:p>{}</a:p></a:txBody></a:tc></a:tr></a:tbl>"
        "</a:graphicData></a:graphic></p:graphicFrame>")


def links(*links):
    rows = "".join(f'<Relationship Id="r{i}" Type="{NS["r"]}/{kind}" Target="{target}"/>'
                   for i, (kind, target) in enumerate(links, 1))
    return ('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            f'{rows}</Relationships>')


def slide(objects):
    return (f'<p:sld {XMLNS} show="0"><p:cSld><p:spTree>{objects}</p:spTree>'
            '</p:cSld></p:sld>')


def example(path, objects, *, signed=False):
    with ZipFile(path, "w") as deck:
        deck.writestr("[Content_Types].xml", (
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Override PartName="/ppt/presentation.xml" ContentType="application/'
            'vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/></Types>'))
        deck.writestr("_rels/.rels", links(("officeDocument", "ppt/presentation.xml")))
        deck.writestr("ppt/presentation.xml", (
            f'<p:presentation {XMLNS}><p:sldIdLst><p:sldId r:id="r2"/><p:sldId r:id="r1"/>'
            '</p:sldIdLst></p:presentation>'))
        deck.writestr("ppt/_rels/presentation.xml.rels", links(
            ("slide", "slides/slide1.xml"), ("slide", "slides/slide8.xml")))
        deck.writestr("ppt/slides/slide1.xml", slide(SHAPE.format(RUN)))
        deck.writestr(PART, slide(objects))
        deck.writestr("ppt/notesSlides/notesSlide8.xml", "상반기")
        deck.writestr("ppt/embeddings/chart.xlsx", b"embedded-data")
        if signed:
            deck.writestr("_xmlsignatures/sig1.xml", b"<Signature/>")


class ChangeTextTests(unittest.TestCase):
    def setUp(self):
        Path(".work").mkdir(exist_ok=True)
        folder = TemporaryDirectory(dir=".work")
        self.addCleanup(folder.cleanup)
        self.src = Path(folder.name) / "in.pptx"
        self.dest = self.src.with_name("out.pptx")

    def test_only_target_span_in_presentation_order(self):
        # The same value in an attribute, another slide and a note must be left alone.
        example(self.src, SHAPE.format(RUN).replace("<p:sp>", '<p:sp name="상반기">'))
        original = self.src.read_bytes()
        part = change_text(self.src, self.dest, slide=1, old="상반기", new="A & B <3>")
        self.assertEqual(part, PART)
        self.assertEqual(self.src.read_bytes(), original)
        self.assertEqual(inspect_deck(self.dest)["slides"][0]["text"], ["A & B <3>"])
        with ZipFile(self.src) as before, ZipFile(self.dest) as after:
            self.assertEqual(before.namelist(), after.namelist())
            for name in before.namelist():
                expected = before.read(name)
                if name == PART:
                    expected = expected.replace(">상반기<".encode(), b">A &amp; B &lt;3&gt;<")
                self.assertEqual(after.read(name), expected, name)

    def test_table_entity_and_existing_new_text(self):
        example(self.src, CELL.format(RUN.replace("상반기", "A&#38;B")) + SHAPE.format(RUN))
        change_text(self.src, self.dest, slide=1, old="A&B", new="상반기")
        self.assertEqual(inspect_deck(self.dest)["slides"][0]["tables"], [[["상반기"]]])

    def test_ambiguous_or_complex(self):
        direct = SHAPE.format(RUN)
        split = SHAPE.format("<a:r><a:t>상</a:t></a:r><a:r><a:t>반기</a:t></a:r>")
        field = SHAPE.format("<a:fld><a:t>상반기</a:t></a:fld>")
        for case in (split, field, direct + CELL.format(RUN), direct + split,
                     SHAPE.format(RUN + "<a:br/>"), SHAPE.format(RUN + "</a:p><a:p>"),
                     CELL.format(RUN).replace("<a:tc>", '<a:tc gridSpan="2">'),
                     SHAPE.format(RUN.replace("상반기", "상반기 합계"))):
            with self.subTest(case=case):
                example(self.src, case)
                with self.assertRaises(ValueError):
                    change_text(self.src, self.dest, slide=1, old="상반기", new="하반기")
                self.assertFalse(self.dest.exists())

    def test_refuse_invalid_inputs(self):
        example(self.src, SHAPE.format(RUN))
        for number, value in [(0, "다른 값"), (3, "다른 값"), (1, "상반기"), (1, " "),
                              (1, "두\n줄"), (1, "마지막\r"), (1, "앞\t뒤"), (1, "앞\0뒤")]:
            with self.subTest(number=number, value=value), self.assertRaises(ValueError):
                change_text(self.src, self.dest, slide=number, old="상반기", new=value)
        self.assertFalse(self.dest.exists())

    def test_refuse_signed_and_existing_outputs(self):
        example(self.src, SHAPE.format(RUN), signed=True)
        with self.assertRaises(ValueError):
            change_text(self.src, self.dest, slide=1, old="상반기", new="하반기")
        self.assertFalse(self.dest.exists())
        example(self.src, SHAPE.format(RUN))
        self.dest.write_bytes(b"keep")
        for path in (self.src, self.dest):
            original = path.read_bytes()
            with self.assertRaises(FileExistsError):
                change_text(self.src, path, slide=1, old="상반기", new="하반기")
            self.assertEqual(path.read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
