"""Keep the published example and its conditional recommendation tied to the brief."""
from io import BytesIO
from pathlib import Path
from unittest import TestCase
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from tests.cache_probe import rewrite, SHEET
from tests.repair_probe import chart_state, ROWS, sheet_values
from tools.render import order
from tools.check_chart_data import X


class ExampleTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.deck = Path("examples/이동-수선소.pptx")
        cls.chart, cls.values = chart_state(cls.deck, ROWS)
        with ZipFile(cls.deck) as z:
            cls.book = z.read(cls.chart["book"])

    def test_display_and_property_counts(self):
        self.assertEqual(len(order(self.deck)), 4)
        with ZipFile(self.deck) as z:
            props = ET.fromstring(z.read("docProps/app.xml"))
            self.assertEqual([props.findtext("{*}"+key) for key in ("Slides", "Notes")], ["4", "4"])
            self.assertIn(b"xmlns:dcterms=", z.read("docProps/core.xml"))
            for i in range(1, 5):
                s = ET.fromstring(z.read(f"ppt/slides/slide{i}.xml"))
                text = "".join(n.text or "" for n in s.iter() if n.tag.endswith("}t"))
                self.assertIn("교육용 가상 사례", text)
                self.assertFalse(s.findall(".//{*}pic"))
                if i == 2:
                    for field in ("달빛시장", "4월 25일", "솔밭공원", "운영 날짜가 없습니다"):
                        self.assertIn(field, text)
                if i == 4:
                    self.assertIn("89.94%", text)
                    self.assertIn("162건", text)

    def test_table_order_and_threshold(self):
        with ZipFile(self.deck) as z:
            table, = ET.fromstring(z.read("ppt/slides/slide3.xml")).findall(".//{*}tbl")
            rows = [["".join(node.text for node in cell.findall(".//{*}t"))
                     for cell in tr.findall("{*}tc")] for tr in table.findall("{*}tr")]
            self.assertEqual(rows[1:], [[name, str(a), str(b), str(c),
                                         "충족" if c * 100 >= b * 90 else "미달"]
                                        for name, a, b, c in reversed(ROWS)])

    def test_rate_and_inputs(self):
        self.assertEqual([f"{float(n):.2%}" for n in self.values], ["89.94%", "90.00%", "96.00%"])
        with ZipFile(BytesIO(self.book)) as z:
            cells = ET.fromstring(z.read(SHEET))
            self.assertEqual(len(cells.findall(f".//{X}f")), 3)

    def test_keep_actual_formula_and_recomputed_value_distinct(self):
        for before, after in ((b"E2/D2", b"E2/C2"), (self.values[0].encode(), b"0.9")):
            wrong = rewrite(self.book, {SHEET: lambda xml: xml.replace(before, after, 1)})
            with self.assertRaises(ValueError):
                sheet_values(wrong, ROWS)

    def test_stale_cell_after_driver_change(self):
        wrong = rewrite(self.book, {SHEET: lambda xml: xml.replace(b">161<", b">162<", 1)})
        with self.assertRaisesRegex(ValueError, "저장값"):
            sheet_values(wrong, [(*ROWS[0][:3], 162), *ROWS[1:]])
