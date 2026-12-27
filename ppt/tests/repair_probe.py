"""End-to-end driver test for the fictional repair-site example only.

Read the recalculated workbook created by the JS exporter. Refresh one chart
cache on a marked research copy. No application-level refresh is assumed.
"""
import argparse
from decimal import Decimal
from io import BytesIO
from pathlib import Path
import re
import subprocess
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import lab
from tools.check_chart_data import C, X, Workbook, verify
from tools.render import local, render
from tools.stage_result import validate_delivery

BRIEF = Path("runs/0001/frozen/brief/request.md")
ROWS = [("느티광장", 216, 179, 161), ("달빛시장", 154, 130, 117), ("솔밭공원", 108, 75, 72)]


def sheet_values(data, rows):
    rates = []
    with ZipFile(BytesIO(data)) as z:
        source = Workbook(z)
        root = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
        for row, (place, requested, received, done) in enumerate(rows, 2):
            lab.check(source.cell("Chart Data", f"A{row}") == ("str", place), "방문지 대조")
            for col, expected in zip("CDE", (requested, received, done)):
                kind, value = source.cell("Chart Data", f"{col}{row}")
                lab.check(kind == "num" and Decimal(value) == expected, f"집계 확인 • {col}{row}")
            cell, = root.findall(f".//{X}c[@r='B{row}']")
            expected = f'IF(COUNT(D{row}:E{row})<2,"n.a.",IFERROR(E{row}/D{row},"n.a."))'
            lab.check(cell.findtext(X + "f") == expected, f"완료율 수식 확인 • B{row}")
            rate = cell.findtext(X + "v")
            lab.check(abs(Decimal(rate) - Decimal(done) / received) < Decimal("1e-15"),
                      f"완료율 저장값 확인 • B{row}")
            rates.append(rate)
    return rates


def chart_state(deck, rows):
    result = verify(deck)
    chart, = result["charts"]
    lab.check(result["status"] == "unchecked" and chart["matched_cells"] == 3
              and not chart["differences"] and chart["slide"] == 3
              and [u.get("cell") for u in chart["unchecked"]] == ["B2", "B3", "B4"],
              "직접 참조 검사에서 수식 세 셀이 별도 확인 대상으로 남아야 합니다")
    with ZipFile(deck) as z:
        values = sheet_values(z.read(chart["book"]), rows)
        series, = ET.fromstring(z.read(chart["chart"])).findall(f".//{C}ser")
        points = series.findall(f"{C}val/{C}numRef/{C}numCache/{C}pt")
        lab.check([(pt.get("idx"), pt.findtext(C + "v")) for pt in points] ==
                  [(str(i), value) for i, value in enumerate(values)], "차트 캐시 대조")
        return chart, values


def call(*args):
    return subprocess.run(args, check=True, capture_output=True, text=True, timeout=120).stdout


def experiment(work, dest):
    work, dest = local(work), local(dest)
    lab.check(all(p.is_relative_to(local(".work")) and p != local(".work") for p in (work, dest)),
              ".work/ 안의 제작 폴더와 새 시험 폴더를 지정하세요")
    deck, views = validate_delivery(work)
    lab.check(len(views) == 4, "4장 모두 확인 필요")
    brief = BRIEF.read_text()
    for place, req, received, done in ROWS:
        lab.check(f"| {place} | {req} | {received} | {done} |" in brief, "입력 변경")
    chart, rates = chart_state(deck, ROWS)
    dest.mkdir(parents=True)
    revised = [(*ROWS[0][:3], 162), *ROWS[1:]]
    driver = local(work / "driver.xlsx").read_bytes()
    new_rates = sheet_values(driver, revised)
    lab.check(new_rates[1:] == rates[1:] and Decimal(rates[0]) < Decimal(".9") < Decimal(new_rates[0]),
              "한 곳만 기준을 넘어야 합니다")
    with ZipFile(deck) as src:
        (dest / "saved.xlsx").write_bytes(src.read(chart["book"]))
        (dest / "driver.xlsx").write_bytes(driver)
        # Only the chart and its linked workbook change. The stale narrative is intentional.
        test = dest / "trial-only.pptx"
        with ZipFile(test, "x") as dst:
            for name in src.namelist():
                data = src.read(name)
                if name == chart["book"]:
                    data = driver
                if name == chart["chart"]:
                    old = f"<c:v>{rates[0]}</c:v>".encode()
                    lab.check(data.count(old) == 1, "차트에서 정확한 원본 값 확인 필요")
                    data = data.replace(old, f"<c:v>{new_rates[0]}</c:v>".encode())
                dst.writestr(name, data, compress_type=src.getinfo(name).compress_type)
    chart_state(test, revised)
    call("soffice", "-env:UserInstallation=" + (dest / "profile").as_uri(), "--headless",
         "--convert-to", "pdf", "--outdir", dest, dest / "saved.xlsx", dest / "driver.xlsx")
    for label, rows in [("saved", ROWS), ("driver", revised)]:
        pdf = dest / (label + ".pdf")
        lab.check(re.search(r"^Pages:\s+1\s*$", call("pdfinfo", pdf), re.M), "시트는 한 면")
        text = call("pdftotext", "-layout", pdf, "-")
        lab.check("###" not in text, "시트 표시 폭 부족")
        for place, req, received, done in rows:
            line, = [s.split() for s in text.splitlines() if s.strip().startswith(place)]
            lab.check(line == [place, f"{done / received:.2%}", str(req), str(received), str(done)],
                      f"Calc 출력 확인 • {place}")
        call("pdftoppm", "-singlefile", "-scale-to", "1280", "-png", pdf, dest / label)
    render(test, dest / "after")
    changed = [v.name for v in views if v.read_bytes() != (dest / "after/views" / v.name).read_bytes()]
    lab.check(changed == ["0003.png"], "3장 밖의 화면이 바뀜")
    for folder, rate in [(work / "actual", "89.94%"), (dest / "after", "90.50%")]:
        pages = (folder / "pages.txt").read_text().split("\f")
        row, = [s.split() for s in pages[2].splitlines() if s.strip().startswith("느티광장")]
        lab.check(row == ["느티광장", "216", "179", "161", "미달", rate], "느티광장 행 대조")
        lab.check("89.94%" in pages[3], "예상한 기존 설명의 위치 확인")
    print("내장 원본과 사본 비교 완료 • Calc 각 1면, Impress 각 4장")
    print("완료 161→162, 막대 89.94%→90.50%. 시험 사본의 표와 결론은 이전 값이므로 배포 금지.")


def check_recounts(folder):
    """Verify the eight rendered combinations in the companion JS experiment."""
    folder = local(folder)
    tests = [(161, 117, 72), (162, 117, 72), (161, 116, 72), (161, 117, 67),
             (162, 116, 72), (162, 117, 67), (179, 0, 0), (0, 0, 0)]
    for i, counts in enumerate(tests):
        rows = [(*row[:3], count) for row, count in zip(ROWS, counts, strict=True)]
        folder_i = local(folder / f"render{i}")
        deck, views = validate_delivery(folder_i)
        lab.check(len(views) == 4, "4장 모두 확인 필요")
        chart_state(deck, rows)
        pages = local(folder_i / "actual/pages.txt").read_text().split("\f")
        eligible = [r for r in rows if r[3] * 100 >= r[2] * 90]
        first = max(eligible, key=lambda r: r[3])[0] if eligible else "보류"
        lab.check("가상 재집계" in pages[0] and first in pages[1].splitlines()[0],
                  f"재집계 표시와 추천 확인 • {i}")
        found = [s.split() for s in pages[2].splitlines()
                 if s.split() and s.split()[0] in [r[0] for r in rows]]
        expect = [[place, str(req), str(received), str(done),
                   "충족" if done * 100 >= received * 90 else "미달", f"{done / received:.2%}"]
                  for place, req, received, done in reversed(rows)]
        lab.check(found == expect, f"표 행과 차트 수치의 같은 줄 표시 확인 • {i} • {found}")
        print(i, counts, first, "저장본과 표·막대·추천 대조 완료")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    parser.add_argument("dest", type=Path, nargs="?")
    parser.add_argument("--matrix", action="store_true")
    args = parser.parse_args()
    if args.matrix == (args.dest is not None):
        parser.error("Use WORK DEST for a driver test or --matrix FOLDER for eight recounts")
    if args.matrix:
        check_recounts(args.work)
    else:
        experiment(args.work, args.dest)
