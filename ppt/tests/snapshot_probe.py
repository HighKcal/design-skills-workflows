"""Reproduce a worksheet display issue without touching the 0001 evidence."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import lab
from tools.audit_run import audit
from tools.render import local, render

BOOK = "ppt/embeddings/chart-data-snapshot-001.xlsx"
RUN = Path("runs/0001")
SIDES = {"before": ("Noto Serif CJK KR", "2"), "after": ("Noto Sans CJK KR", "4")}
EXPECTED = {"original": "###", "roundtrip": "###", "wide": "89.9441340782123%",
            "short": "89.94%", "both": "89.94%"}


def call(*args):
    return subprocess.run(args, check=True, capture_output=True, timeout=150,
                          text=True).stdout


def fixture(path):
    target = local(path)
    lab.check(target.is_relative_to(local(".work")) and target != local(".work"),
              "Supply a new .work/ subdirectory")
    return target


def calc(folder, modes, profile):
    call("soffice", "-env:UserInstallation=" + (folder / profile).as_uri(), "--headless",
         "--convert-to", "pdf", "--outdir", folder, *(folder / (name + ".xlsx") for name in modes))
    observations = {}
    for name in modes:
        pdf = folder / (name + ".pdf")
        lines = call("pdftotext", "-layout", pdf, "-").splitlines()
        cell = next(s.split()[-1] for s in lines if "느티광장" in s)
        call("pdftoppm", "-r", "144", "-f", "1", "-l", "1", "-singlefile",
             "-x", "70", "-y", "60", "-W", "750", "-H", "440", "-png",
             pdf, folder / (name + "-calc"))
        observations[name] = cell
    return observations


def prepare(dest):
    dest.mkdir(parents=True)
    for side in SIDES:
        folder = dest / side
        folder.mkdir()
        with ZipFile(RUN / side / "out/deck.pptx") as src:
            (folder / "original.xlsx").write_bytes(src.read(BOOK))
        call(os.environ["RUNTIME_NODE"], "tests/snapshot_view.mjs", folder, "original")
        print(side, calc(folder, ["original"], "first-calc"))
    print("Check original.png and original-calc.png in each side before continuing.")


def compare(dest, spreadsheet_tools):
    for side, (family, slide) in SIDES.items():
        folder = local(dest / side)
        src = RUN / side / "out/deck.pptx"
        with ZipFile(src) as source:
            lab.check(source.read(BOOK) == local(folder / "original.xlsx").read_bytes(),
                      "The starting workbook changed")
        modes = [key for key in EXPECTED if key != "original"]
        for mode in modes:
            call(os.environ["RUNTIME_NODE"], "tests/snapshot_view.mjs", folder, mode)
            output = folder / (mode + ".xlsx")
            py = os.environ["RUNTIME_PYTHON"]
            call(py, spreadsheet_tools / "set_default_font.py", output, "--calculation-only")
            call(py, spreadsheet_tools / "check_formulas.py", output, "--scope", "Chart Data!B1:B4")
            call(py, spreadsheet_tools / "check_worksheet_order.py", output)
        # Freshly render the starting sheet again for this comparison.
        original = folder / "control.xlsx"
        with original.open("xb") as f:
            f.write((folder / "original.xlsx").read_bytes())
        cells = calc(folder, ["control", *modes], "second-calc")
        cells["original"] = cells.pop("control")
        print(side, cells)
        lab.check(cells == EXPECTED, "Renderer results changed. Inspect the saved sheets and PDFs.")
        book = (folder / "both.xlsx").read_bytes()
        with ZipFile(src) as source, ZipFile(folder / "candidate.pptx", "x") as edited:
            for item in source.infolist():
                data = book if item.filename == BOOK else source.read(item)
                edited.writestr(item.filename, data, compress_type=item.compress_type)
        call(os.environ["RUNTIME_NODE"], "tools/refinalize.mjs", folder, src,
             family, "12192000,6858000", "4", slide, "3")
        result = folder / "out/deck.pptx"
        receipt = json.loads((folder / "checks.json").read_text())
        lab.check(sha256(result.read_bytes()).hexdigest() == receipt["finalSha256"]
                  and receipt["firstPartyImport"]["passed"], "Reopen evidence differs")
        with ZipFile(src) as source, ZipFile(result) as final:
            lab.check(set(source.namelist()) == set(final.namelist())
                      and final.read(BOOK) == book and all(
                          source.read(n) == final.read(n) for n in final.namelist() if n != BOOK),
                      "Changed a part outside the embedded workbook")
        render(result, folder / "recheck", include_hidden=True)
        lab.check(lab.signature(folder / "recheck/views") ==
                  lab.read(RUN)["outputs"][side + "/views"], "Slide display changed")
        print(side, "reopened, only the embedded workbook changed, all four views match")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("prepare", "compare"))
    parser.add_argument("dest", type=Path)
    args = parser.parse_args()
    try:
        audit("0001")
        if args.action == "prepare":
            prepare(fixture(args.dest))
        else:
            if not os.environ.get("SPREADSHEETS_SKILL_DIR"):
                parser.error("Set SPREADSHEETS_SKILL_DIR to the installed Spreadsheets skill directory")
            compare(fixture(args.dest), Path(os.environ["SPREADSHEETS_SKILL_DIR"]) / "container_tools")
    except subprocess.CalledProcessError as exc:
        sys.exit(f"{exc}\n{exc.stderr[-1600:]}\n{exc.stdout[-500:]}")
