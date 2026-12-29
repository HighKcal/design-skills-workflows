"""Replay picture replacement and alt text evidence on two unmodified 0002 originals."""
import argparse
from copy import deepcopy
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
from tools.inspection.picture_text import descriptions, inventory
from tools.audit_run import audit
from tools.compact_media import compact
from tools.render import local, render


def words(path):
    return [p["description"] for p in inventory(path.read_bytes())["pictures"]]


def call(*args):
    result = subprocess.run([os.environ["RUNTIME_NODE"], *args], capture_output=True,
                            timeout=150, text=True)
    lab.check(result.returncode == 0, (result.stderr or result.stdout)[-2000:])


def check_gallery(side, folder, lines, expected):
    root = local(Path("runs/0002") / side)
    original, reduced = root / "out/deck.pptx", folder / "compact.pptx"
    removed = compact(original, reduced)
    before = inventory(reduced.read_bytes())
    lab.check(len(lines) == len(before["pictures"]) and all(lines), "Review all crops")
    lab.check(not any(words(original)), "Original has unexpected descriptions")
    edited = deepcopy(before)
    for item, line in zip(edited["pictures"], lines, strict=True):
        item["description"] = line
    candidate = folder / "candidate.pptx"
    candidate.write_bytes(descriptions(reduced.read_bytes(), edited))
    call("tools/refinalize.mjs", folder, original, "Noto Serif CJK KR", "12192000,6858000", "5", "-", "-")
    final = folder / "out/deck.pptx"
    lab.check(words(final) == lines, "Description loss on delivery")
    with ZipFile(final) as deck:
        media = [p for p in deck.namelist() if p.startswith("ppt/media/")]
        lab.check(len(media) == 3, "Expected the three original prints")
    render(final, folder / "actual")
    lab.check(lab.signature(folder / "actual/views") == expected, "Screen changed")
    call("tests/picture_probe.mjs", original, folder / "setter", "describe")
    readback = json.loads((folder / "setter/diagnostics.json").read_text())
    lab.check(bool(readback["updated"][0][0].get("alt")), "No in-memory change")
    setter = words(folder / "setter/trial.pptx")
    call("tests/picture_probe.mjs", final, folder / "change", "replace",
         "runs/0002/frozen/brief/DP141054.jpg")
    trial = folder / "change/trial.pptx"
    replacement = words(trial)
    lab.check(len(replacement) == len(setter) == len(lines), "Picture count changed")
    render(trial, folder / "replaced")
    changed = [p.name for p in sorted((folder / "actual/views").glob("*.png"))
               if (folder / "replaced/views" / p.name).read_bytes() != p.read_bytes()]
    return dict(original_bytes=original.stat().st_size, removed=removed,
                compact_bytes=reduced.stat().st_size, delivered_bytes=final.stat().st_size,
                descriptions=len(lines), alt_set_in_memory=True, setter_persisted=bool(setter[0]),
                changed=changed, replacement_nonempty=sum(bool(t) for t in replacement),
                other_descriptions_preserved=sum(a == b for a, b in zip(lines[1:], replacement[1:])))


def main(dest):
    audit("0002", lab.ROOT)
    expected = lab.read(lab.RUNS / "0002")["outputs"]
    root = local(dest)
    lab.check(root.is_relative_to(local(".work")) and root != local(".work"),
              "Choose a new .work/ subdirectory")
    root.mkdir(parents=True)
    lines = json.loads(local("tests/fixtures/gallery_words.json").read_text())
    report = {side: check_gallery(side, root / side, lines[side], expected[side + "/views"])
              for side in ("before", "after")}
    summary = json.dumps(report, indent=2)
    (root / "trial.json").write_text(summary + "\n")
    print(summary)
    for item in report.values():
        lab.check(item["changed"] == ["0001.png"], "Rendering impact differs on replacement")
        lab.check(not item["setter_persisted"] and item["replacement_nonempty"] == 0,
                  "Exporter behavior changed. Inspect descriptions and update findings.")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("dest", type=Path)
    main(cli.parse_args().dest)
