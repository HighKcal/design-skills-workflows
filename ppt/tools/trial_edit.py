"""Exercise a single editable PowerPoint field, with and without a full re-export.

A research test for ordinary local, unsigned PPTX files. Writes only into a fresh folder.
Run with the bundled Python from ppt/. Never use an edited test copy as a deliverable.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile

from lxml import etree as xml

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.render import local, order, render

N = {"p": "http://schemas.openxmlformats.org/presentationml/2006/main",
     "a": "http://schemas.openxmlformats.org/drawingml/2006/main"}


def field(root, value):
    found = []
    for shape in root.xpath(".//p:sp/p:txBody | .//a:tc/a:txBody", namespaces=N):
        runs = shape.xpath(".//a:t", namespaces=N)
        if len(runs) == 1 and runs[0].text == value:
            found.append(runs[0])
    if len(found) != 1:
        raise ValueError(f"Expected one single-run field, found {len(found)}")
    return found[0]


def digest(data):
    return hashlib.sha256(data).hexdigest()


def native(method, src, number, old, new="", target=""):
    command = [os.environ["RUNTIME_NODE"], "tools/trial_edit.mjs", method, src, str(number),
               old, new, target]
    subprocess.run(command, check=True, timeout=90)


def probe(src, folder, number, old, new):
    src, folder = local(src), local(folder)
    slides = order(src)
    if number < 1 or number > len(slides) or old == new or not old.strip() or not new.strip():
        raise ValueError("Expected an existing slide and two different nonempty strings")
    if any("\n" in s or "\r" in s for s in [old, new]):
        raise ValueError("Probe supports a single line")
    part = slides[number - 1]["part"]
    original = digest(src.read_bytes())
    folder.mkdir(parents=True)
    raw, scoped = folder / "roundtrip.pptx", folder / "scoped.pptx"
    native("change", src, number, old, new, raw)
    raw_part = order(raw)[number - 1]["part"]
    with ZipFile(src) as before, ZipFile(raw) as after:
        # Identify collateral losses in the native importer/exporter independently.
        dropped = sorted(set(before.namelist()) - set(after.namelist()))
        edited = field(xml.fromstring(after.read(raw_part)), new)
        # Repackage just the verified text value, leaving unrelated parts byte-identical.
        tree = xml.fromstring(before.read(part))
        node = field(tree, old)
        node.text = edited.text
        with ZipFile(scoped, "x") as out:
            for item in before.infolist():
                data = before.read(item.filename)
                if item.filename == part:
                    data = xml.tostring(tree, xml_declaration=True, encoding="utf-8")
                out.writestr(item.filename, data, compress_type=item.compress_type)
    native("read", scoped, number, new)
    with ZipFile(src) as before, ZipFile(scoped) as after:
        if before.namelist() != after.namelist() or any(
            before.read(k) != after.read(k) for k in before.namelist() if k != part
        ):
            raise ValueError("Collateral package change")
        result = xml.fromstring(after.read(part))
        field(result, new).text = old
        if xml.tostring(result, method="c14n") != xml.tostring(xml.fromstring(before.read(part)), method="c14n"):
            raise ValueError("Unexpected change on the target slide")
    renders = {name: render(path, folder / name, include_hidden=True)
               for name, path in (("original", src), ("roundtrip", raw), ("scoped", scoped))}
    if digest(src.read_bytes()) != original:
        raise ValueError("Original changed during test")
    def differences(key):
        a, b = renders["original"]["slides"], renders[key]["slides"]
        return [x["slide"] for x, y in zip(a, b, strict=True) if x["sha256"] != y["sha256"]]
    summary = {
        "original_sha256": original, "slide": number, "old": old, "new": new,
        "roundtrip_dropped_parts": dropped, "roundtrip_changed_images": differences("roundtrip"),
        "scoped_changed_images": differences("scoped"),
        "scoped_only_changed_part": part, "scoped_reopened": True,
        "unverified": ["PowerPoint UI", "edit comprehension", "visual quality", "automatic refresh"],
    }
    (folder / "trial.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n")
    if summary["scoped_changed_images"] != [number]:
        raise ValueError("The scoped edit did not change only the target image")
    return summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("src", type=Path)
    parser.add_argument("folder", type=Path)
    parser.add_argument("number", type=int)
    parser.add_argument("old")
    parser.add_argument("new")
    print(json.dumps(probe(**vars(parser.parse_args())), indent=2, ensure_ascii=False))
