"""Link each editable poster title, literal repertoire check and exported PDF observation."""
from argparse import ArgumentParser
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from zipfile import ZipFile

import pdfplumber

from audition import inspect_title

FILES = {
    "Instrument Serif": "sole/InstrumentSerif-Regular.ttf",
    "Gowun Batang": "cyano/GowunBatang-Regular.ttf",
}


def observe(directory, fonts):
    with ZipFile(directory / "out/deck.pptx") as archive:
        xml = ET.fromstring(archive.read("ppt/slides/slide1.xml"))
    shape, = (s for s in xml.findall(".//{*}sp")
              if s.find(".//{*}cNvPr").get("name") == "Performance")
    run, = shape.findall(".//{*}p/{*}r")
    title = run.findtext("{*}t")
    name = run.find("{*}rPr/{*}latin").get("typeface")
    size = int(run.find("{*}rPr").get("sz")) / 100
    check = inspect_title(fonts / FILES[name], title)
    assert name == check["family"] and size == 132
    with pdfplumber.open(directory / "actual/deck.pdf") as pdf:
        letters = sorted((item for item in pdf.pages[0].chars
                          if abs(item["size"] - size) < 0.1 and not item["text"].isspace()),
                         key=lambda item: item["x0"])
        assert "".join(item["text"] for item in letters) == title.replace(" ", "")
        actual = [item["fontname"].split("+")[-1] for item in letters]
    return {**check, "points": size, "printed": actual}


def report(root):
    items = {name: observe(root / name, root / "font") for name in ("first", "ready", "typo")}
    first, ready, typo = items.values()
    assert ready["title"] == first["title"] == "HÀ NỘI"
    assert first["missing"] == [{"letter": "Ộ", "code": "U+1ED8"}]
    assert typo["title"] == "HÀ NÔI" and ready["missing"] == typo["missing"] == []
    assert ready["printed"] == typo["printed"] == ["GowunBatang-Regular"] * 5
    assert first["printed"] == ["InstrumentSerif-Regular"] * 3 + ["NotoSans-Regular", "InstrumentSerif-Regular"], (
        "This machine rendered a different proof. Recheck the actual typefaces and adapt the slide text."
    )
    return items


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("root", type=Path)
    print(json.dumps(report(parser.parse_args().root), ensure_ascii=False, indent=2))
