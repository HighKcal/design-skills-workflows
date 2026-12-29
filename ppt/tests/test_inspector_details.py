"""Structural inventory checks on in-memory OOXML fragments, without rendering."""

import io
import json
import sys
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

from tools.inspection.inspect_deck import inspect_deck, main
from tests.test_inspect_deck import NS, archive, fixture, rels, slide


def report(body, series=""):
    parts = fixture()
    parts["ppt/slides/slide2.xml"] = slide(body)
    if series:
        parts["ppt/slides/_rels/slide2.xml.rels"] = rels(("ch", "chart", "../charts/c.xml"))
        parts["ppt/charts/c.xml"] = (
            f'<c:chartSpace {NS}><c:chart><c:plotArea><c:barChart>{series}'
            '</c:barChart></c:plotArea></c:chart></c:chartSpace>')
    return inspect_deck(archive(parts))


def frame(data, hidden="0"):
    return (
        f'<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="9" name="Frame" hidden="{hidden}"/>'
        '</p:nvGraphicFramePr><a:graphic><a:graphicData>'
        f'{data}</a:graphicData></a:graphic></p:graphicFrame>')


def shape(ident, kind, label, hidden="0"):
    return (
        f'<p:sp><p:nvSpPr><p:cNvPr id="{ident}" name="Title" hidden="{hidden}"/>'
        f'<p:nvPr><p:ph type="{kind}"/></p:nvPr></p:nvSpPr>'
        f'<p:txBody><a:p><a:r><a:t>{label}</a:t></a:r></a:p></p:txBody></p:sp>')


def point(idx, value):
    return f'<c:pt idx="{idx}"><c:v>{value}</c:v></c:pt>'


class InspectorDetailsTests(unittest.TestCase):
    def test_placeholder_type_and_nested_hiding_sources(self):
        inner = (
            '<p:grpSp><p:nvGrpSpPr><p:cNvPr id="4" hidden="true"/></p:nvGrpSpPr>'
            '<p:grpSp><p:nvGrpSpPr><p:cNvPr id="5" hidden="0"/></p:nvGrpSpPr>'
            + shape(6, "ctrTitle", "단위는 만 원", "1")
            + '<p:pic><p:nvPicPr><p:cNvPr id="7" descr="그림"/></p:nvPicPr></p:pic>'
            + '<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="8"/></p:nvCxnSpPr></p:cxnSp>'
            + frame("<a:tbl/>", "true") + '</p:grpSp></p:grpSp>')
        first = report(shape(2, "body", "도입") + shape(3, "title", "") + inner)["slides"][0]
        self.assertFalse(first["hidden"])
        self.assertEqual(first["text"], ["도입", "단위는 만 원"])
        by_id = {obj["id"]: obj for obj in first["objects"]}
        self.assertEqual(by_id["2"]["placeholder"], "body")  # Object name alone is not a title.
        self.assertEqual(by_id["3"]["placeholder"], "title")
        self.assertNotIn("text", by_id["3"])
        self.assertEqual(by_id["4"]["kind"], "group")
        self.assertEqual(by_id["5"]["hiddenBy"], ["4"])
        self.assertEqual(by_id["6"]["placeholder"], "ctrTitle")
        self.assertEqual(by_id["6"]["text"], 2)
        self.assertEqual(by_id["6"]["groups"], ["4", "5"])
        self.assertEqual(by_id["6"]["hiddenBy"], ["4", "6"])
        self.assertEqual(by_id["7"]["pictures"], 1)
        self.assertEqual(by_id["7"]["hiddenBy"], ["4"])
        self.assertEqual(by_id["8"]["kind"], "connector")
        self.assertEqual(by_id["8"]["hiddenBy"], ["4"])
        self.assertEqual(by_id["9"]["tables"], 1)
        self.assertEqual(by_id["9"]["hiddenBy"], ["4", "9"])

    def test_merged_cells_do_not_change_text_or_fill_blanks(self):
        plain = '<a:tbl><a:tr><a:tc gridSpan="1"/><a:tc hMerge="false"/></a:tr></a:tbl>'
        merged = (
            '<a:tbl><a:tr><a:tc gridSpan="2" rowSpan="2"><a:txBody>'
            '<a:p><a:r><a:t>지역</a:t></a:r></a:p></a:txBody></a:tc>'
            '<a:tc hMerge="1" rowSpan="2"/></a:tr>'
            '<a:tr><a:tc vMerge="true" gridSpan="2"/><a:tc vMerge="1" hMerge="true"/>'
            '</a:tr></a:tbl>')
        first = report(frame(plain).replace('id="9"', 'id="8"') + frame(merged))["slides"][0]
        self.assertEqual(first["tables"], [[["", ""]], [["지역", ""], ["", ""]]])
        self.assertEqual(first["merges"], [
            {"table": 2, "row": 1, "column": 1, "gridSpan": "2", "rowSpan": "2"},
            {"table": 2, "row": 1, "column": 2, "hMerge": True, "rowSpan": "2"},
            {"table": 2, "row": 2, "column": 1, "vMerge": True, "gridSpan": "2"},
            {"table": 2, "row": 2, "column": 2, "vMerge": True, "hMerge": True},
        ])
        self.assertIn("병합", " ".join(first["warnings"]))

    def test_levels_sparse_points_and_formulas_remain_aligned(self):
        series = (
            '<c:ser><c:tx><c:v>직접</c:v></c:tx></c:ser>'
            '<c:ser><c:cat><c:multiLvlStrRef><c:f>Sheet1!$A$2:$B$4</c:f>'
            '<c:multiLvlStrCache><c:ptCount val="3"/>'
            f'<c:lvl>{point(0, "1분기")}{point(2, "3분기")}</c:lvl>'
            f'<c:lvl>{point(0, "2026")}</c:lvl></c:multiLvlStrCache></c:multiLvlStrRef></c:cat>'
            '<c:val><c:numRef><c:f>Sheet1!$C$2:$C$4</c:f><c:numCache>'
            f'{point(0, 4)}{point(2, 0)}</c:numCache></c:numRef></c:val></c:ser>'
            '<c:ser><c:val><c:numRef><c:f>Sheet1!$D$2:$D$4</c:f></c:numRef></c:val></c:ser>')
        first = report(frame('<c:chart r:id="ch"/>', "1"), series)["slides"][0]
        self.assertEqual(first["objects"][0]["charts"], 1)
        self.assertEqual(first["objects"][0]["hiddenBy"], ["9"])
        chart = first["charts"][0]
        self.assertEqual(chart["series"], [
            {"tx": "직접"},
            {"cat": {"levels": [[["0", "1분기"], ["2", "3분기"]], [["0", "2026"]]]},
             "val": [["0", "4"], ["2", "0"]]},
            {"val": None}])
        self.assertEqual(chart["formulas"], [
            {}, {"cat": "Sheet1!$A$2:$B$4", "val": "Sheet1!$C$2:$C$4"},
            {"val": "Sheet1!$D$2:$D$4"}])
        self.assertIn("다단계", " ".join(first["warnings"]))
        self.assertIn("저장값", " ".join(first["warnings"]))

    def test_uncached_multilevel_reference_and_empty_levels(self):
        for cache, expected in (
                ("", None),
                ("<c:multiLvlStrCache/>", {"levels": []}),
                ("<c:multiLvlStrCache><c:lvl/></c:multiLvlStrCache>", {"levels": [[]]})):
            with self.subTest(cache=cache):
                series = (
                    '<c:ser><c:cat><c:multiLvlStrRef><c:f>Sheet1!$A$2:$B$4</c:f>'
                    f'{cache}</c:multiLvlStrRef></c:cat></c:ser>')
                first = report(frame('<c:chart r:id="ch"/>'), series)["slides"][0]
                chart = first["charts"][0]
                self.assertEqual(chart["series"][0]["cat"], expected)
                self.assertEqual(chart["formulas"][0]["cat"], "Sheet1!$A$2:$B$4")
                self.assertIn("저장값", " ".join(first["warnings"]))

    def test_cli_distinguishes_stored_strings_from_display(self):
        result = report(shape(2, "title", "숨긴 문구", "1"))
        for args in ([], ["--json"]):
            output = io.StringIO()
            with patch.object(sys, "argv", ["inspect_deck.py", "sample.pptx", *args]), \
                    patch("tools.inspection.inspect_deck.inspect_deck", return_value=result), \
                    redirect_stdout(output):
                main()
            if args:
                self.assertEqual(json.loads(output.getvalue()), result)
            else:
                self.assertIn("실제 표시", output.getvalue())
                self.assertIn("선택 창", output.getvalue())
                self.assertIn("hiddenBy", output.getvalue())


if __name__ == "__main__":
    unittest.main()
