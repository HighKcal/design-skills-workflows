"""Compare stored OOXML chart references with cells in embedded XLSX workbooks.

Python 3.10+, trusted local files. Reads only. No network, recalculation or rendering.
Checks explicit one-dimensional ranges with complete caches. Other cases are reported.
"""
import argparse
from decimal import Decimal, InvalidOperation
import io
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
from zipfile import BadZipFile, ZipFile

if __name__ == "__main__":
    sys.dont_write_bytecode = True

if __package__:
    from .inspect_deck import R, C, _Links, _xml, inspect_deck
else:
    from inspect_deck import R, C, _Links, _xml, inspect_deck

X = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
A1 = r"\$?([A-Za-z]{1,3})\$?([1-9][0-9]{0,6})"
SHEET = r"(?:'((?:[^']|'')+)'|([^\s!'\[\],:]+))"
REF = re.compile(r"=?" + SHEET + "!" + A1 + "(?::" + A1 + ")?")
SCOPE = ("검사한 차트의 직접 참조 범위와 XLSX의 저장값만 대조합니다. "
         "수식 재계산, 표시 서식, 슬라이드의 요약 문구, 외부 파일과 실제 앱에서의 갱신은 미확인입니다.")


def column(label):
    result = 0
    for ch in label.upper():
        result = result * 26 + ord(ch) - 64
    return result


def letters(number):
    result = ""
    while number:
        number, remainder = divmod(number - 1, 26)
        result = chr(65 + remainder) + result
    return result


def addresses(formula):
    match = REF.fullmatch(formula.strip())
    if not match:
        raise ValueError("단일 시트의 A1 범위만 대조 가능")
    quoted, plain, left, top, right, bottom = match.groups()
    sheet = (quoted or plain).replace("''", "'")
    if any(ch in sheet for ch in "[]:*?/\\"):
        raise ValueError("외부 또는 복수 시트 범위")
    x0, x1 = column(left), column(right or left)
    y0, y1 = int(top), int(bottom or top)
    if not (x0 <= x1 <= 16384 and y0 <= y1 <= 1048576) or (x0 != x1 and y0 != y1):
        raise ValueError("단일 행 또는 열 범위 확인 필요")
    if y1 - y0 > 99999:
        raise ValueError("대규모 범위는 원본 편집기에서 대조")
    return sheet, [letters(x) + str(y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]


def rich_text(node):
    """Ignore phonetic guides, retain leading/trailing spaces in displayed strings."""
    if node is None:
        raise ValueError("텍스트 원본 없음")
    runs = node.findall(X + "r")
    if runs:
        return "".join(r.findtext(X + "t", default="") for r in runs)
    return node.findtext(X + "t", default="")


class Workbook:
    def __init__(self, archive):
        self.archive = archive
        if len(set(archive.namelist())) != len(archive.namelist()):
            raise ValueError("통합 문서 부품 중복")
        root = _Links(archive, "")
        office = root.ids("officeDocument")
        if len(office) != 1:
            raise ValueError("XLSX 통합 문서 관계 확인 필요")
        path = root.target(office[0], "officeDocument")
        self.links = _Links(archive, path)
        self.sheets, self.loaded = {}, {}
        for sheet in _xml(archive, path, X + "workbook").findall(X + "sheets/" + X + "sheet"):
            key = sheet.attrib["name"]
            if key in self.sheets:
                raise ValueError("시트 이름 중복")
            self.sheets[key] = sheet.attrib[R + "id"]
        self.strings = []
        strings = self.links.ids("sharedStrings")
        if len(strings) > 1:
            raise ValueError("공유 문자열 표 중복")
        if strings:
            part = self.links.target(strings[0], "sharedStrings")
            self.strings = [rich_text(si) for si in _xml(archive, part, X + "sst").findall(X + "si")]

    def cell(self, sheet, address):
        if sheet not in self.loaded:
            if sheet not in self.sheets:
                raise ValueError("참조하는 시트 없음")
            part = self.links.target(self.sheets[sheet], "worksheet")
            root = _xml(self.archive, part, X + "worksheet")
            cells = {}
            for c in root.findall(X + "sheetData/" + X + "row/" + X + "c"):
                coord = c.get("r", "").upper()
                if not coord or coord in cells:
                    raise ValueError("셀 주소 누락 또는 중복")
                cells[coord] = c
            self.loaded[sheet] = cells
        target = self.loaded[sheet].get(address)
        if target is None:
            raise ValueError("원본 셀 누락")
        if target.find(X + "f") is not None:
            raise ValueError("수식 셀은 재계산 후 직접 확인")
        t = target.get("t", "n")
        value = target.findtext(X + "v")
        if t == "inlineStr":
            return "str", rich_text(target.find(X + "is"))
        if value is None or not value.strip():
            raise ValueError("원본 값 누락")
        if t == "s":
            if not value.isascii() or not value.isdigit() or int(value) >= len(self.strings):
                raise ValueError("공유 문자열 참조 확인 필요")
            return "str", self.strings[int(value)]
        if t in ("n", "str"):
            return ("num" if t == "n" else "str"), value
        raise ValueError("날짜·오류·논리값 등은 직접 확인")


def same_value(kind, a, b):
    if a is None or b is None or a == "" or b == "":
        raise ValueError("빈 값은 직접 확인")
    if kind == "str":
        return a == b
    try:
        left, right = Decimal(a), Decimal(b)
        if not (left.is_finite() and right.is_finite()):
            raise ValueError("유한한 수만 대조 가능")
    except InvalidOperation as exc:
        raise ValueError("숫자 표현 확인 필요") from exc
    return left == right


def points(ref, kind, count):
    cache = ref.find(C + kind + "Cache")
    if cache is None:
        raise ValueError("저장된 차트 값 없음")
    total = cache.find(C + "ptCount")
    if total is None or int(total.get("val", "-1")) != count:
        raise ValueError("범위와 점 개수 불일치")
    values = {}
    for item in cache.findall(C + "pt"):
        index = int(item.get("idx", "-1"))
        if not 0 <= index < count or index in values:
            raise ValueError("점 번호 범위 오류 또는 중복")
        values[index] = item.findtext(C + "v")
    if len(values) != count:
        raise ValueError("일부 점 누락, 빈칸과 0을 구분해 수동 확인")
    return values


def compare_ref(book, ref, result, subject, checked):
    context = dict(subject)
    try:
        formulas = ref.findall(C + "f")
        if len(formulas) != 1:
            raise ValueError("참조 수식 개수 확인 필요")
        checked.add(formulas[0])
        formula = formulas[0].text or ""
        context["formula"] = formula
        sheet, cells = addresses(formula)
        kind = "str" if ref.tag == C + "strRef" else "num"
        cache = points(ref, kind, len(cells))
        for i, name in enumerate(cells):
            row = {**context, "point": i, "cell": name}
            try:
                cell_kind, stored = book.cell(sheet, name)
                if kind != cell_kind:
                    raise ValueError("차트와 셀 자료형이 달라 표시 형식 확인 필요")
                if same_value(kind, cache[i], stored):
                    result["matched_cells"] += 1
                else:
                    result["differences"].append({**row, "cache": cache[i], "cell_value": stored})
            except ValueError as exc:
                result["unchecked"].append({**row, "reason": str(exc)})
        return len(cells)
    except ValueError as exc:
        result["unchecked"].append({**context, "reason": str(exc)})
    return None


def compare_chart(book, root, series, result):
    """Track formula coverage separately from the values at the referenced cells."""
    roles = {"tx", "cat", "val", "xVal", "yVal", "bubbleSize"}
    refs = {C + "strRef", C + "numRef"}
    checked = set()
    for number, item in enumerate(series, 1):
        seen, counts = set(), {}
        for field in item:
            key = field.tag.removeprefix(C)
            if key not in roles:
                continue
            context = {"series": number, "role": key}
            if key in seen:
                result["unchecked"].append({**context, "reason": "계열 항목 중복"})
                continue
            seen.add(key)
            if key == "tx" and field.find(C + "v") is not None and len(field) == 1:
                result["direct_labels"].append(field.findtext(C + "v"))
                continue
            if len(field) != 1 or field[0].tag not in refs:
                result["unchecked"].append({**context, "reason": "직접 참조가 없는 값 또는 다단계 범주"})
                continue
            size = compare_ref(book, field[0], result, context, checked)
            if key != "tx" and size is not None:
                counts[key] = size
        for bar in item.findall(C + "errBars"):
            for sign in ("plus", "minus"):
                field = bar.find(C + sign)
                if field is None:
                    continue
                key = "errBars." + sign
                context = {"series": number, "role": key}
                if len(field) != 1 or field[0].tag != C + "numRef":
                    result["unchecked"].append({**context, "reason": "오차 값의 원본 확인 필요"})
                    continue
                size = compare_ref(book, field[0], result, context, checked)
                if size is not None:
                    counts[key + "." + str(len(counts))] = size
        if len(set(counts.values())) > 1:
            result["unchecked"].append({"series": number, "lengths": counts,
                                        "reason": "같은 계열에서 짝지을 범위의 길이가 다름"})
        if not seen.intersection({"val", "yVal"}) or ("yVal" in seen and "xVal" not in seen):
            result["unchecked"].append({"series": number, "reason": "계열의 값 참조 확인 필요"})
    for title in root.iter(C + "title"):
        for ref in title.findall(C + "tx/" + C + "strRef"):
            compare_ref(book, ref, result, {"role": "title"}, checked)
    for node in root.iter():
        if node.tag.rsplit("}", 1)[-1] == "f" and node not in checked:
            result["unchecked"].append({"formula": node.text, "reason": "기타 수식 참조 별도 확인 필요"})


def verify(path):
    deck_info = inspect_deck(path)
    results = []
    with ZipFile(path) as archive:
        for slide in deck_info["slides"]:
            for info in slide["charts"]:
                record = {"slide": slide["number"], "chart": info["part"], "book": info["embedded"],
                          "direct_labels": [], "matched_cells": 0, "differences": [], "unchecked": []}
                results.append(record)
                try:
                    if not info["embedded"]:
                        raise ValueError("외부 연결 미확인" if info["external"] else "연결된 내장 문서 없음")
                    root = _xml(archive, info["part"], C + "chartSpace")
                    series = root.findall(C + "chart/" + C + "plotArea/*/" + C + "ser")
                    if not series:
                        raise ValueError("지원하는 일반 계열 없음")
                    with ZipFile(io.BytesIO(archive.read(info["embedded"]))) as workbook:
                        compare_chart(Workbook(workbook), root, series, record)
                except (KeyError, ET.ParseError, ValueError, BadZipFile, RuntimeError) as error:
                    record["unchecked"].append({"reason": str(error)})
    if any(r["differences"] for r in results):
        status = "different"
    elif not results or any(r["unchecked"] or not r["matched_cells"] for r in results):
        status = "unchecked"
    else:
        status = "compared"
    return {"scope": SCOPE, "status": status, "charts": results}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    args = parser.parse_args()
    result = verify(args.file)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return {"compared": 0, "different": 1, "unchecked": 2}[result["status"]]


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (BadZipFile, KeyError, OSError, ValueError, ET.ParseError, RuntimeError) as exc:
        print(f"수동 대조 필요 • {exc}", file=sys.stderr)
        sys.exit(2)
