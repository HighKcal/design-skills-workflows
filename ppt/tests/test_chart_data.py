"""Exercise a complete embedded file as well as sparse caches and unsupported inputs."""
from io import BytesIO
from unittest import TestCase
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from tests.cache_probe import BOOK, CHART, ORIGINAL, SHEET, VALUE, rewrite, variant
from tests.test_inspect_deck import archive, fixture, rels
from tools.check_chart_data import C, X, Workbook, addresses, points, same_value, verify


def replace(raw, old, new):
    assert raw.count(old.encode()) == 1, old
    return raw.replace(old.encode(), new.encode())


def title(label):
    xml = ("<c:title><c:tx><c:strRef><c:f>'Chart Data'!$B$1</c:f>"
           '<c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>'
           + label + '</c:v></c:pt></c:strCache></c:strRef></c:tx>'
           '<c:overlay val="0"/></c:title>')
    return rewrite(ORIGINAL.read_bytes(), {CHART: lambda b: replace(b, "<c:plotArea>", xml + "<c:plotArea>")})


def errors(first):
    def worksheet(raw):
        raw = replace(raw, 'ref="A1:B8"', 'ref="A1:C8"')
        for row in range(2, 7):
            old = f'</c></row><row r="{row}"'
            # C1 is the column heading. C2:C6 contain uncertainty values.
            cell = ('<c r="C1" t="inlineStr"><is><t>오차</t></is></c>' if row == 2 else
                    f'<c r="C{row-1}"><v>{row-1}</v></c>')
            raw = replace(raw, old, f'</c>{cell}</row><row r="{row}"')
        return replace(raw, '</c></row><row r="8"', '</c><c r="C6"><v>6</v></c></row><row r="8"')

    pts = "".join(f'<c:pt idx="{i}"><c:v>{v}</c:v></c:pt>'
                  for i, v in enumerate((first, 3, 4, 5, 6)))
    xml = ('<c:errBars><c:errDir val="y"/><c:errBarType val="plus"/>'
           '<c:errValType val="cust"/><c:plus><c:numRef>'
           "<c:f>'Chart Data'!$C$2:$C$6</c:f>"
           '<c:numCache><c:formatCode>0</c:formatCode><c:ptCount val="5"/>'
           + pts + '</c:numCache></c:numRef></c:plus></c:errBars>')
    return rewrite(ORIGINAL.read_bytes(), {CHART: lambda b: replace(b, "<c:cat>", xml + "<c:cat>"),
                          BOOK: lambda b: rewrite(b, {SHEET: worksheet})})


def unpaired():
    def chart(raw):
        raw = replace(raw, "$A$2:$A$6", "$A$2:$A$5")
        raw = replace(raw, '<c:strCache><c:ptCount val="5"/>', '<c:strCache><c:ptCount val="4"/>')
        return replace(raw, '<c:pt idx="4"><c:v>22~23시</c:v></c:pt>', '')
    return rewrite(ORIGINAL.read_bytes(), {CHART: chart})


class ChartDataTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw = ORIGINAL.read_bytes()

    def test_first_reference_and_sheet_values_independently(self):
        for in_book, in_chart in [(True, False), (False, True), (True, True), (False, False)]:
            sample = variant(self.raw, cell=in_book, cache=in_chart)
            report = verify(BytesIO(sample))
            series, = report["charts"]
            self.assertEqual(series["direct_labels"], ["첫 입장객 수(명)"])
            self.assertEqual(series["unchecked"], [])
            if in_book != in_chart:
                self.assertEqual(report["status"], "different")
                self.assertEqual(series["matched_cells"], 9)
                self.assertEqual(series["differences"], [
                    dict(cell="B2", series=1, point=0, role="val", formula="'Chart Data'!$B$2:$B$6",
                         cell_value="63" if in_book else "38", cache="63" if in_chart else "38")])
            else:
                self.assertEqual(report["status"], "compared")
                self.assertEqual(series["matched_cells"], 10)

    def test_percent_and_category(self):
        self.assertTrue(same_value("num", "0.90", "9E-1"))
        self.assertFalse(same_value("num", "0.899441340782123", "0.90"))
        self.assertFalse(same_value("str", "01", "1"))
        for invalid in ("", None, "nan", "inf", "100%"):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                same_value("num", "0.5", invalid)
        case = rewrite(self.raw, {CHART: lambda raw: raw.replace("18~19시".encode(), "19~20시".encode())})
        report = verify(BytesIO(case))
        self.assertEqual(report["charts"][0]["differences"][0]["cell"], "A2")

    def test_quoted_sheets_rows_and_columns(self):
        self.assertEqual(addresses("='A''s'!$Y$14:$AA$14"), ("A's", ["Y14", "Z14", "AA14"]))
        self.assertEqual(addresses("자료!b2:b3"), ("자료", ["B2", "B3"]))
        self.assertEqual(addresses("총계!XFD1048576"), ("총계", ["XFD1048576"]))
        for bad in ("A1", "Book!A0", "S!A1:B2", "S!B2:A2", "[X]S!A1", "'[X]S'!A1",
                    "자료!A2,A3", "SUM(자료!A2)", "S!XFE1", "S!A1048577", "S!A1:A100001"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                addresses(bad)

    def test_sparse_and_reordered_cache(self):
        def ref(indices, count=2):
            raw = '<numRef xmlns="' + C[1:-1] + '"><numCache><ptCount val="' + str(count) + '"/>'
            raw += "".join(f'<pt idx="{i}"><v>{i}</v></pt>' for i in indices)
            return ET.fromstring(raw + "</numCache></numRef>")
        self.assertEqual(points(ref([1, 0]), "num", 2), {0: "0", 1: "1"})
        for indices, count in [([0], 2), ([0, 0], 2), ([1, 2], 2), ([1, 0], 3)]:
            with self.subTest(indices=indices), self.assertRaises(ValueError):
                points(ref(indices, count), "num", 2)

    def test_shared_strings_and_multiple_sheets(self):
        ns = X[1:-1]
        r = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
        parts = {
            "_rels/.rels": rels(("doc", "officeDocument", "/sheets/root.xml")),
            "sheets/root.xml": (f'<workbook xmlns="{ns}" xmlns:r="{r}"><sheets>'
                                '<sheet name="첫째" r:id="s1"/><sheet name="자료" r:id="s2"/>'
                                '</sheets></workbook>'),
            "sheets/_rels/root.xml.rels": rels(("s2", "worksheet", "table.xml"),
                                               ("s1", "worksheet", "unused.xml"),
                                               ("shared", "sharedStrings", "words.xml")),
            "sheets/words.xml": (f'<sst xmlns="{ns}"><si><r><t>서울</t></r><r><t> 3</t></r>'
                                 '<rPh><t>발음</t></rPh></si></sst>'),
            "sheets/table.xml": (f'<worksheet xmlns="{ns}"><sheetData><row r="3">'
                                 '<c r="C3" t="s"><v>0</v></c><c r="D3" t="s"><v>1</v></c>'
                                 '<c r="E3" t="b"><v>1</v></c></row></sheetData></worksheet>'),
        }
        with ZipFile(archive(parts)) as package:
            book = Workbook(package)
            self.assertEqual(book.cell("자료", "C3"), ("str", "서울 3"))
            for name in ["D3", "E3", "F3"]:
                with self.assertRaises(ValueError):
                    book.cell("자료", name)

    def test_missing_workbook_formulas_literals_and_no_chart_are_not_a_pass(self):
        def replace_cell(new):
            return {BOOK: lambda book: rewrite(book, {SHEET: lambda raw: raw.replace(VALUE, new)})}
        for actions in [
            replace_cell(b'<c r="B2"><f>19*2</f><v>38</v></c>'),
            replace_cell(b'<c r="B2" t="str"><v>38</v></c>'),
            replace_cell(b'<c r="B2"/>'),
            {CHART: lambda raw: raw.replace(b"'Chart Data'!$A$2:$A$6", b"NamedRange")},
            {CHART: lambda raw: raw.replace(b"numRef", b"numLit")},
            {BOOK: lambda _: b"invalid"},
        ]:
            report = verify(BytesIO(rewrite(self.raw, actions)))
            self.assertEqual(report["status"], "unchecked")
            self.assertTrue(report["charts"][0]["unchecked"])
        self.assertEqual(verify(archive(fixture()))["status"], "unchecked")

    def test_report_has_both_differences_and_unknowns(self):
        changed = variant(self.raw, cell=True, cache=False)
        unknown = rewrite(changed, {CHART: lambda raw: raw.replace(b"'Chart Data'!$A$2:$A$6", b"Other")})
        report = verify(BytesIO(unknown))
        self.assertEqual(report["status"], "different")
        self.assertEqual(len(report["charts"][0]["unchecked"]), 1)
        self.assertEqual(len(report["charts"][0]["differences"]), 1)

    def test_external_book_not_fetched(self):
        path = "ppt/slides/charts/_rels/chart1.xml.rels"
        rel = rels(("rIdChartSnapshot1", "package", "https://example.org/out.xlsx"))
        raw = rewrite(self.raw, {path: lambda _: rel.encode()})
        report = verify(BytesIO(raw))
        self.assertEqual(report["status"], "unchecked")
        self.assertIn("외부", report["charts"][0]["unchecked"][0]["reason"])

    def test_referenced_titles_and_custom_error_bars(self):
        for pair, expected, address in [
            ((title("첫 입장객 수(명)"), title("재입장객 수(명)")), 11, "B1"),
            ((errors(2), errors(8)), 15, "C2"),
        ]:
            with self.subTest(address=address):
                ok = verify(BytesIO(pair[0]))
                self.assertEqual(ok["status"], "compared")
                self.assertEqual(ok["charts"][0]["matched_cells"], expected)
                changed = verify(BytesIO(pair[1]))
                self.assertEqual(changed["status"], "different")
                self.assertEqual(changed["charts"][0]["differences"][0]["cell"], address)

    def test_valid_individual_cells_but_different_series_lengths(self):
        result = verify(BytesIO(unpaired()))
        self.assertEqual(result["status"], "unchecked")
        chart, = result["charts"]
        self.assertEqual(chart["matched_cells"], 9)
        self.assertEqual(chart["unchecked"][0]["lengths"], {"cat": 4, "val": 5})

    def test_do_not_skip_an_unhandled_reference(self):
        def add_extra(raw):
            return replace(raw, "</c:chart>", '<c:extLst><c:ext uri="urn:test">'
                           '<t:f xmlns:t="urn:test">자료!A1:A3</t:f></c:ext></c:extLst></c:chart>')
        result = verify(BytesIO(rewrite(self.raw, {CHART: add_extra})))
        self.assertEqual(result["status"], "unchecked")
        self.assertEqual(result["charts"][0]["unchecked"][0]["formula"], "자료!A1:A3")
