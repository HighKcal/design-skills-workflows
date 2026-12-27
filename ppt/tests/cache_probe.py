"""Reproduce chart and embedded-cell disagreements on a disposable copy of 0003."""
import argparse
from copy import copy
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import lab
from tools.audit_run import audit
from tools.check_chart_data import verify
from tools.render import local, render

ORIGINAL = Path("runs/0003/after/out/deck.pptx")
CHART = "ppt/slides/charts/chart1.xml"
BOOK = "ppt/embeddings/chart-data-snapshot-001.xlsx"
SHEET = "xl/worksheets/sheet1.xml"
CACHE = b'<c:pt idx="0"><c:v>38</c:v></c:pt>'
VALUE = b'<c r="B2" s="3"><v>38</v></c>'


def rewrite(raw, actions):
    result = BytesIO()
    with ZipFile(BytesIO(raw)) as source, ZipFile(result, "w") as dest:
        lab.check(set(actions) <= set(source.namelist()), "시험 부품 누락")
        for item in source.infolist():
            data = source.read(item)
            if item.filename in actions:
                data = actions[item.filename](data)
            dest.writestr(copy(item), data)
    return result.getvalue()


def change(field):
    def apply(data):
        lab.check(data.count(field) == 1, "예상한 필드 한 곳이 필요합니다")
        return data.replace(field, field.replace(b">38<", b">63<"))
    return apply


def variant(source, *, cell, cache):
    actions = {}
    if cell:
        actions[BOOK] = lambda raw: rewrite(raw, {SHEET: change(VALUE)})
    if cache:
        actions[CHART] = change(CACHE)
    return rewrite(source, actions)


def experiment(destination):
    audit("0003", lab.ROOT)
    dest = local(destination)
    lab.check(dest.is_relative_to(local(".work")) and dest != local(".work"),
              "새 .work/ 하위 폴더를 선택하세요")
    dest.mkdir(parents=True)
    original = local(ORIGINAL).read_bytes()
    report, screens = {}, {}
    for mode, cell, cache in (("original", False, False), ("sheet", True, False),
                              ("cache", False, True), ("both", True, True)):
        path = dest / (mode + ".pptx")
        path.write_bytes(variant(original, cell=cell, cache=cache) if cell or cache else original)
        check = verify(path)
        presentation = render(path, dest / mode, include_hidden=True)
        screens[mode] = [s["sha256"] for s in presentation["slides"]]
        report[mode] = {"B2": 63 if cell else 38, "first_point": 63 if cache else 38,
                        "changed": [i for i, (a, b) in enumerate(
                            zip(screens["original"], screens[mode], strict=True), 1) if a != b],
                        "stored": check}
    (dest / "results.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    for mode, row in report.items():
        result = row["stored"]
        mismatch = mode in ("cache", "sheet")
        lab.check(result["status"] == ("different" if mismatch else "compared"),
                  f"저장값 판정 오류 • {mode}")
        chart, = result["charts"]
        lab.check(chart["matched_cells"] == 10 - mismatch and not chart["unchecked"],
                  f"비교하지 않은 셀 • {mode}")
        if mismatch:
            diff, = chart["differences"]
            lab.check(diff["cell"] == "B2" and int(diff["cell_value"]) == row["B2"]
                      and int(diff["cache"]) == row["first_point"], f"잘못 찾은 차이 • {mode}")
        print(mode, result["status"], "화면 차이", row["changed"])
    lab.check(screens["original"] == screens["sheet"] and screens["cache"] == screens["both"]
              and report["cache"]["changed"] == [3], "렌더러의 표시 동작이 달라짐. 3장을 확인하세요.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    experiment(parser.parse_args().destination)
