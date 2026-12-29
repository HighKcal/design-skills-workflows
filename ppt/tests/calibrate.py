"""End-to-end calibration on deliberately flawed, locally generated decks."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import io
import json
import os
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile

from openpyxl import load_workbook

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.inspection.inspect_deck import inspect_deck
from tools.render import local, render
from tools.trial_edit import probe


def require(ok, message):
    if not ok:
        raise ValueError(message)


def make(root, variant):
    dest = root / variant
    subprocess.run([os.environ["RUNTIME_NODE"], "tests/fixture.mjs", dest, variant],
                   check=True, timeout=120)
    deck = dest / "out/deck.pptx"
    report = render(deck, dest / "actual")
    receipt = json.loads((dest / "private/checks.json").read_text())
    require(receipt["finalSha256"] == report["sha256"], "Rendered the wrong file")
    slides = inspect_deck(deck)["slides"]
    require(len(slides) == 4 and all(s["notes"] for s in slides), "Missing slide or notes")
    chart = slides[1]["charts"][0]
    require(chart["series"][0]["val"] == [["0", "36"], ["1", "24"]], "Chart value")
    with ZipFile(deck) as pptx:
        wb = load_workbook(io.BytesIO(pptx.read(chart["embedded"])), read_only=True)
        sheet = wb["Chart Data"]
        require(list(sheet.iter_rows(min_row=2, max_row=3, values_only=True)) ==
                [("오전", 36), ("오후", 24)], "Backing cells")
        require("솔숲책방" in sheet["A5"].value, "Missing sheet source")
        wb.close()
    require(slides[2]["tables"][0][2] == ["오후", "3시", "24명"], "Table row changed")
    pdf = "".join((dest / "actual/pages.txt").read_text().split())
    return {"notes": "금요일 18시" in "\n".join(slides[3]["notes"]),
            "shapes": "금요일 18시" in slides[3]["text"], "pdf": "금요일18시" in pdf,
            "renders": [s["sha256"] for s in report["slides"]]}


def run(root):
    root = local(root)
    root.mkdir(parents=True)
    variants = ["intact", "wrong", "notes", "behind", "obscured"]
    with ThreadPoolExecutor(max_workers=2) as pool:
        data = dict(zip(variants, pool.map(lambda v: make(root, v), variants), strict=True))
    for name, row in data.items():
        require(row["notes"], f"{name} notes were not preserved")
        require(row["shapes"] == (name in ("intact", "behind", "obscured")), f"{name} text")
        require(row["renders"][:3] == data["intact"]["renders"][:3], "Other slides moved")
    require(data["intact"]["renders"] == data["behind"]["renders"], "Background changed text")
    require(data["notes"]["renders"] == data["obscured"]["renders"], "Mask didn't hide text")
    require(len({data[k]["renders"][3] for k in variants}) == 3, "Wrongly merged screen states")
    edit = probe(root / "intact/out/deck.pptx", root / "edit", 3, "3시", "3시 30분")
    result = {"variants": data, "edit": edit}
    (root / "calibration.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    for name, row in data.items():
        print(name, {k: v for k, v in row.items() if k != "renders"}, row["renders"][3][:12])
    print("Observed native export losses:", edit["roundtrip_dropped_parts"])
    print("Scoped change:", edit["scoped_only_changed_part"], edit["scoped_changed_images"])
    print("Inspect previews and the actual 4th slide in each folder. No automatic aesthetic verdict.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, help="New local folder, e.g. .work/cal-01")
    run(parser.parse_args().folder)
